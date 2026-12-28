package com.studyontv.tv

import com.studyontv.host.DailyReportChild
import com.studyontv.host.DailyReportInput
import org.json.JSONObject
import java.net.URL
import java.net.URLEncoder
import java.util.Locale
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec

/**
 * 每日学习日报 Webhook 的安全边界与协议门面：
 * URL 与 EU 本地隐私守卫留在宿主 APK；渠道识别、内容排版、载荷编码、返回码校验与防重调度委托 `:runtime` 热更。
 */
internal object DailyReportFormatter {
    internal const val MAX_DAILY_RETRIES = 3
    internal val CHANNELS = setOf("auto", "wecom", "feishu", "dingtalk", "bark", "serverchan", "custom")

    internal data class ChildSnapshot(
        val name: String,
        val answered: Int,
        val correct: Int,
        val accuracy: Int,
        val rounds: Int,
        val watchMinutes: Double,
        val dailyLimitMinutes: Int,
        val wrongCount: Int,
        val dueCount: Int,
        val streakDays: Int,
        val pendingReviews: Int
    )

    internal data class ReportData(
        val date: String,
        val device: String,
        val children: List<ChildSnapshot>
    ) {
        val hasActivity: Boolean get() = children.any { it.answered > 0 || it.watchMinutes >= 0.5 || it.pendingReviews > 0 }
        val title: String get() = "[Báo cáo học tập] $date · $device"
    }

    private fun ReportData.toHostInput(): DailyReportInput = DailyReportInput(
        date = date,
        device = device,
        children = children.map { c ->
            DailyReportChild(
                name = c.name, answered = c.answered, correct = c.correct, accuracy = c.accuracy,
                rounds = c.rounds, watchMinutes = c.watchMinutes, dailyLimitMinutes = c.dailyLimitMinutes,
                wrongCount = c.wrongCount, dueCount = c.dueCount, streakDays = c.streakDays,
                pendingReviews = c.pendingReviews
            )
        }
    )

    fun detectChannel(rawUrl: String): String =
        RuntimeManager.withFallback { it.protocols.detectReportChannel(rawUrl) }

    fun resolveChannel(configured: String, rawUrl: String): String {
        val clean = configured.trim().lowercase(Locale.US)
        return if (clean.isEmpty() || clean == "auto" || clean !in CHANNELS) detectChannel(rawUrl) else clean
    }

    /** 校验 Webhook 地址：公网必须 HTTPS，HTTP 仅限局域网/本机；EU 隐私版严格禁止公网地址。 */
    fun validateUrl(raw: String, localOnly: Boolean = LocalOnlyGuard.enabled): URL {
        val trimmed = raw.trim()
        require(trimmed.isNotEmpty() && trimmed.length <= 2048) { "Vui lòng nhập địa chỉ Webhook hợp lệ" }
        val url = try { URL(trimmed) } catch (_: Exception) {
            throw IllegalArgumentException("Địa chỉ Webhook không đúng định dạng, hãy bắt đầu bằng https://")
        }
        require(url.protocol in listOf("http", "https") && url.userInfo == null && url.ref == null && url.host.isNotEmpty()) {
            "Vui lòng nhập địa chỉ HTTP/HTTPS không chứa tên đăng nhập/mật khẩu"
        }
        if (localOnly && !LocalOnlyGuard.isLocalUrl(trimmed)) {
            throw IllegalArgumentException("Bản riêng tư Local-Only chỉ cho phép gửi tới Webhook cục bộ hoặc trong mạng LAN")
        }
        require(url.protocol == "https" || LocalOnlyGuard.isLocalHost(url.host)) {
            "Webhook công khai phải dùng HTTPS; HTTP chỉ cho phép mạng LAN hoặc cục bộ"
        }
        return url
    }

    /** 对前端只展示协议 + 主机 + 脱敏占位，绝不回显包含 Token/Key 的路径或查询参数。 */
    fun maskUrl(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return ""
        return try {
            val u = URL(trimmed)
            val port = if (u.port > 0) ":${u.port}" else ""
            "${u.protocol}://${u.host}$port/••••"
        } catch (_: Exception) {
            "Đã cấu hình"
        }
    }

    /** 钉钉加签（HMAC-SHA256）：无 secret 时原样返回。 */
    fun signDingTalkUrl(rawUrl: String, secret: String, timestampMs: Long): String {
        val key = secret.trim()
        if (key.isEmpty()) return rawUrl
        val stringToSign = "$timestampMs\n$key"
        val mac = Mac.getInstance("HmacSHA256").apply {
            init(SecretKeySpec(key.toByteArray(Charsets.UTF_8), "HmacSHA256"))
        }
        val sign = URLEncoder.encode(MediaStore.encodeBase64(mac.doFinal(stringToSign.toByteArray(Charsets.UTF_8))), "UTF-8")
        val sep = if ('?' in rawUrl) "&" else "?"
        return "${rawUrl}${sep}timestamp=$timestampMs&sign=$sign"
    }

    fun renderText(report: ReportData, markdown: Boolean): String =
        RuntimeManager.withFallback { it.protocols.renderReportText(report.toHostInput(), markdown) }

    fun buildPayload(channel: String, report: ReportData): JSONObject =
        JSONObject(RuntimeManager.withFallback { it.protocols.buildReportPayloadJson(channel, report.toHostInput()) })

    fun verifyProviderResponse(channel: String, httpCode: Int, responseBody: String): String? =
        RuntimeManager.withFallback { it.protocols.verifyReportResponse(channel, httpCode, responseBody) }

    fun shouldTriggerScheduledPush(
        enabled: Boolean,
        hasUrl: Boolean,
        nowHour: Int,
        nowMinute: Int,
        targetHour: Int,
        targetMinute: Int,
        todayKey: String,
        lastSentDay: String,
        retryDay: String,
        retryCount: Int,
        nowElapsed: Long,
        nextRetryAt: Long
    ): Boolean = RuntimeManager.withFallback {
        it.protocols.shouldTriggerReportPush(
            enabled, hasUrl, nowHour, nowMinute, targetHour, targetMinute,
            todayKey, lastSentDay, retryDay, retryCount, nowElapsed, nextRetryAt
        )
    }
}
