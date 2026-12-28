package com.studyontv.parent.runtime

import android.app.Activity
import android.app.Dialog
import android.content.Context
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.ColorDrawable
import android.graphics.drawable.Drawable
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.os.Build
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.Window
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import com.studyontv.parent.host.ParentHostBridge
import org.json.JSONObject

/**
 * 家长端首页在线设备行内快捷操作：
 * 支持局域网直连与远程加密隧道双通道，1 次点击即可完成「+15分 / 解锁30分 / 锁屏 / 提醒」，
 * 无需启动完整 WebView 面板，单次远程指令仅约 300 字节。
 */
object ParentQuickActions {
    private val REMINDER_PRESETS = listOf("Đến giờ nghỉ rồi", "Chuẩn bị ăn cơm", "Làm xong bài rồi xem tiếp nhé")

    sealed class QuickTarget {
        data class Lan(val dev: ParentHomeRuntimeView.SavedDev) : QuickTarget()
        data class Remote(val dev: ParentRemoteTunnel.RemoteDevice) : QuickTarget()
    }

    data class QuickResult(
        val ok: Boolean,
        val message: String,
        val needsLogin: Boolean = false
    )

    fun buildRemotePayload(action: String, minutes: Int = 0, untilShutdown: Boolean = false): String =
        JSONObject()
            .put("action", action)
            .put("minutes", minutes)
            .put("untilShutdown", untilShutdown)
            .toString()

    fun buildReminderPayload(rawMessage: String, durationSeconds: Int = 10, speak: Boolean = true): String? {
        val clean = rawMessage.trim().take(120)
        if (clean.isEmpty()) return null
        return JSONObject()
            .put("message", clean)
            .put("durationSeconds", durationSeconds.coerceIn(3, 60))
            .put("speak", speak)
            .toString()
    }

    fun executeRemoteAction(
        bridge: ParentHostBridge,
        target: QuickTarget,
        action: String,
        minutes: Int = 0,
        untilShutdown: Boolean = false,
        successLabel: String = "Đã thực hiện",
        context: Context? = null
    ): QuickResult {
        val body = buildRemotePayload(action, minutes, untilShutdown)
        val raw = sendPost(bridge, target, "/api/remote", body, context)
        if (!raw.ok) return raw
        if (action == "credit" && minutes > 0) {
            val reason = try {
                JSONObject(raw.message).optJSONObject("learning")?.optString("reason").orEmpty()
            } catch (_: Exception) { "" }
            if (reason == "schedule") {
                return QuickResult(true, "Đã cộng ${minutes} phút (hiện ngoài khung giờ được xem)")
            }
        }
        return QuickResult(true, successLabel)
    }

    fun executeReminder(
        bridge: ParentHostBridge,
        target: QuickTarget,
        rawMessage: String,
        durationSeconds: Int = 10,
        speak: Boolean = true,
        context: Context? = null
    ): QuickResult {
        val body = buildReminderPayload(rawMessage, durationSeconds, speak)
            ?: return QuickResult(false, "Vui lòng nhập nội dung nhắc nhở")
        val raw = sendPost(bridge, target, "/api/reminder", body, context)
        return if (raw.ok) QuickResult(true, "Đã gửi nhắc nhở") else raw
    }

    private fun sendPost(
        bridge: ParentHostBridge,
        target: QuickTarget,
        path: String,
        bodyJson: String,
        context: Context?
    ): QuickResult = when (target) {
        is QuickTarget.Remote -> {
            if (bridge.env.localOnly) {
                QuickResult(false, "Bản riêng tư Local-Only không hỗ trợ kết nối từ xa")
            } else {
                val res = ParentRemoteTunnel.invokeSingleApi(
                    bridge = bridge,
                    rawPairCode = target.dev.pairCode,
                    method = "POST",
                    path = path,
                    bodyJson = bodyJson,
                    timeoutMs = 8_000L,
                    existing = target.dev,
                    context = context
                )
                if (res.ok) {
                    QuickResult(true, res.body)
                } else {
                    val errText = extractErrorMessage(res.body).ifBlank { res.error.ifBlank { "Thao tác thất bại" } }
                    QuickResult(false, errText)
                }
            }
        }
        is QuickTarget.Lan -> {
            val token = bridge.getSessionToken(target.dev.id).trim()
            if (token.isEmpty()) {
                QuickResult(false, "Vui lòng đăng nhập bảng quản trị thiết bị trước", needsLogin = true)
            } else {
                val req = JSONObject()
                    .put("method", "POST")
                    .put("url", "${target.dev.baseUrl}$path")
                    .put("timeoutMs", 6_000)
                    .put(
                        "headers",
                        JSONObject()
                            .put("Content-Type", "application/json; charset=utf-8")
                            .put("Authorization", "Bearer $token")
                    )
                    .put("body", bodyJson)
                    .toString()
                val rawResp = try { bridge.httpRequest(req) } catch (e: Exception) {
                    return QuickResult(false, (e.message ?: "Kết nối thất bại").take(80))
                }
                val obj = try { JSONObject(rawResp) } catch (_: Exception) {
                    return QuickResult(false, "Thiết bị phản hồi bất thường")
                }
                val status = obj.optInt("status", 0)
                val respBody = obj.optString("body")
                when {
                    status in 200..299 -> QuickResult(true, respBody)
                    status == 401 || status == 403 -> QuickResult(false, "Vui lòng đăng nhập bảng quản trị thiết bị trước", needsLogin = true)
                    else -> {
                        val err = extractErrorMessage(respBody).ifBlank { obj.optString("error").ifBlank { "Thao tác thất bại" } }
                        QuickResult(false, err)
                    }
                }
            }
        }
    }

    private fun extractErrorMessage(body: String): String {
        if (body.isBlank()) return ""
        return try {
            val obj = JSONObject(body)
            obj.optString("message").trim().ifEmpty { obj.optString("error").trim() }
        } catch (_: Exception) {
            ""
        }
    }

    /** 在线设备行下方克制的单行快捷操作条：零弹窗确认，一键即达。 */
    internal fun buildStrip(
        activity: Activity,
        bridge: ParentHostBridge,
        p: ParentHomeRuntimeView.Palette,
        target: QuickTarget
    ): View {
        val density = activity.resources.displayMetrics.density
        fun dp(v: Int): Int = (v * density + 0.5f).toInt()

        val row = LinearLayout(activity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(20), dp(10), 0, 0)
            layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)
        }

        fun makePill(label: String, startGapDp: Int, onTap: (TextView) -> Unit): TextView = TextView(activity).apply {
            text = label
            textSize = 12f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(p.textPrimary)
            gravity = Gravity.CENTER
            minHeight = dp(32)
            setPadding(dp(11), dp(5), dp(11), dp(5))
            background = pillBg(p, dp(8))
            isClickable = true
            isFocusable = true
            layoutParams = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply {
                if (startGapDp > 0) marginStart = dp(startGapDp)
            }
            setOnClickListener { onTap(this) }
        }

        fun runAsync(btn: TextView, origLabel: String, work: () -> QuickResult) {
            if (!btn.isEnabled) return
            btn.isEnabled = false
            btn.text = "…"
            btn.setTextColor(p.textMuted)
            Thread({
                val res = try { work() } catch (e: Exception) {
                    QuickResult(false, (e.message ?: "Thao tác thất bại").take(60))
                }
                activity.runOnUiThread {
                    if (activity.isFinishing || activity.isDestroyed) return@runOnUiThread
                    btn.isEnabled = true
                    btn.text = origLabel
                    btn.setTextColor(p.textPrimary)
                    Toast.makeText(activity, res.message, Toast.LENGTH_SHORT).show()
                    if (res.needsLogin && target is QuickTarget.Lan) {
                        bridge.openDeviceConsole(activity, target.dev.toJson().toString())
                    }
                }
            }, "sotv-quick-action").apply { isDaemon = true }.start()
        }

        row.addView(makePill("+15 phút", 0) { btn ->
            runAsync(btn, "+15 phút") {
                executeRemoteAction(bridge, target, "credit", minutes = 15, successLabel = "Đã thêm 15 phút", context = activity)
            }
        })
        row.addView(makePill("Mở 30 phút", 6) { btn ->
            runAsync(btn, "Mở 30 phút") {
                executeRemoteAction(bridge, target, "unlock", minutes = 30, successLabel = "Đã mở khóa 30 phút", context = activity)
            }
        })
        row.addView(makePill("Khóa màn hình", 6) { btn ->
            runAsync(btn, "Khóa màn hình") {
                executeRemoteAction(bridge, target, "lock", minutes = 0, successLabel = "Đã khóa màn hình ngay", context = activity)
            }
        })
        row.addView(makePill("Nhắc nhở", 6) {
            showReminderSheet(activity, bridge, p, target)
        })
        return row
    }

    fun runCancelOverride(activity: Activity, bridge: ParentHostBridge, target: QuickTarget) {
        Thread({
            val res = try {
                executeRemoteAction(bridge, target, "cancel", minutes = 0, successLabel = "Đã khôi phục quản lý theo quy tắc", context = activity)
            } catch (e: Exception) {
                QuickResult(false, (e.message ?: "Thao tác thất bại").take(60))
            }
            activity.runOnUiThread {
                if (activity.isFinishing || activity.isDestroyed) return@runOnUiThread
                Toast.makeText(activity, res.message, Toast.LENGTH_SHORT).show()
                if (res.needsLogin && target is QuickTarget.Lan) {
                    bridge.openDeviceConsole(activity, target.dev.toJson().toString())
                }
            }
        }, "sotv-quick-cancel").apply { isDaemon = true }.start()
    }

    private fun showReminderSheet(
        activity: Activity,
        bridge: ParentHostBridge,
        p: ParentHomeRuntimeView.Palette,
        target: QuickTarget
    ) {
        val density = activity.resources.displayMetrics.density
        fun dp(v: Int): Int = (v * density + 0.5f).toInt()

        val sheet = Dialog(activity, android.R.style.Theme_Translucent_NoTitleBar).apply {
            requestWindowFeature(Window.FEATURE_NO_TITLE)
            setCanceledOnTouchOutside(true)
            window?.let { w ->
                w.setBackgroundDrawable(ColorDrawable(Color.TRANSPARENT))
                w.setGravity(Gravity.BOTTOM)
                w.setLayout(MATCH_PARENT, WRAP_CONTENT)
                w.addFlags(android.view.WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                w.setDimAmount(0.55f)
            }
        }

        val card = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                setColor(p.sheetBg)
                val r = dp(20).toFloat()
                cornerRadii = floatArrayOf(r, r, r, r, 0f, 0f, 0f, 0f)
                if (p.isDark) setStroke(1, p.border)
            }
            setPadding(dp(20), dp(12), dp(20), dp(20))
        }
        card.addView(View(activity).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dp(99).toFloat()
                setColor(p.borderStrong)
            }
            layoutParams = LinearLayout.LayoutParams(dp(36), dp(4)).apply {
                gravity = Gravity.CENTER_HORIZONTAL
                bottomMargin = dp(12)
            }
        })
        card.addView(TextView(activity).apply {
            text = "Gửi nhắc nhở lên màn hình"
            textSize = 16f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(p.textPrimary)
            setPadding(0, 0, 0, dp(12))
        })

        fun sendText(msg: String) {
            val clean = msg.trim()
            if (clean.isEmpty()) return
            sheet.dismiss()
            Thread({
                val res = executeReminder(bridge, target, clean, durationSeconds = 10, speak = true, context = activity)
                activity.runOnUiThread {
                    if (activity.isFinishing || activity.isDestroyed) return@runOnUiThread
                    Toast.makeText(activity, res.message, Toast.LENGTH_SHORT).show()
                    if (res.needsLogin && target is QuickTarget.Lan) {
                        bridge.openDeviceConsole(activity, target.dev.toJson().toString())
                    }
                }
            }, "sotv-quick-remind").apply { isDaemon = true }.start()
        }

        val presetsRow = LinearLayout(activity).apply {
            orientation = LinearLayout.HORIZONTAL
            layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(12) }
        }
        for ((idx, preset) in REMINDER_PRESETS.withIndex()) {
            presetsRow.addView(TextView(activity).apply {
                text = preset
                textSize = 13f
                setTypeface(typeface, Typeface.BOLD)
                setTextColor(p.accentText)
                gravity = Gravity.CENTER
                minHeight = dp(36)
                setPadding(dp(12), dp(6), dp(12), dp(6))
                background = GradientDrawable().apply {
                    shape = GradientDrawable.RECTANGLE
                    cornerRadius = dp(9).toFloat()
                    setColor(p.accentSoft)
                }
                isClickable = true
                isFocusable = true
                layoutParams = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply {
                    if (idx > 0) marginStart = dp(8)
                }
                setOnClickListener { sendText(preset) }
            })
        }
        card.addView(presetsRow)

        val inputRow = LinearLayout(activity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val input = EditText(activity).apply {
            hint = "Nhập nội dung nhắc nhở tùy chỉnh"
            setHintTextColor(p.textMuted)
            setTextColor(p.textPrimary)
            textSize = 14.5f
            isSingleLine = true
            inputType = InputType.TYPE_CLASS_TEXT
            imeOptions = EditorInfo.IME_ACTION_SEND
            setPadding(dp(12), dp(10), dp(12), dp(10))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dp(10).toFloat()
                setColor(p.surfaceAlt)
                setStroke(1, p.border)
            }
            layoutParams = LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f)
        }
        input.setOnEditorActionListener { _, actionId, _ ->
            if (actionId == EditorInfo.IME_ACTION_SEND) {
                sendText(input.text?.toString().orEmpty())
                true
            } else false
        }
        val sendBtn = TextView(activity).apply {
            text = "Gửi"
            textSize = 14f
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(p.primaryFg)
            gravity = Gravity.CENTER
            minHeight = dp(42)
            setPadding(dp(16), dp(8), dp(16), dp(8))
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = dp(10).toFloat()
                setColor(p.accent)
            }
            isClickable = true
            isFocusable = true
            layoutParams = LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginStart = dp(8) }
            setOnClickListener { sendText(input.text?.toString().orEmpty()) }
        }
        inputRow.addView(input)
        inputRow.addView(sendBtn)
        card.addView(inputRow)

        sheet.setContentView(card)
        sheet.show()
    }

    private fun pillBg(p: ParentHomeRuntimeView.Palette, radiusPx: Int): Drawable {
        val base = GradientDrawable().apply {
            shape = GradientDrawable.RECTANGLE
            cornerRadius = radiusPx.toFloat()
            setColor(p.surfaceAlt)
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return base
        val rippleColor = if (p.isDark) Color.argb(38, 255, 255, 255) else Color.argb(24, 15, 23, 42)
        return RippleDrawable(ColorStateList.valueOf(rippleColor), base, base)
    }
}
