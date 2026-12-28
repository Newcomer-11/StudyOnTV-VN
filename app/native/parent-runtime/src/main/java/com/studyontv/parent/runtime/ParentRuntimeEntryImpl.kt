package com.studyontv.parent.runtime

import android.app.Activity
import android.content.Context
import android.view.View
import com.studyontv.parent.host.ParentActivityDelegate
import com.studyontv.parent.host.ParentBrandGuideData
import com.studyontv.parent.host.ParentDeviceUpgradeHint
import com.studyontv.parent.host.ParentHostBridge
import com.studyontv.parent.host.ParentHostEnv
import com.studyontv.parent.host.ParentInstallParseData
import com.studyontv.parent.host.ParentOsKernel
import com.studyontv.parent.host.ParentPermissionSpecData
import com.studyontv.parent.host.ParentRuntimeModule
import org.json.JSONObject

/**
 * 家长端独立热更内核入口：同时打进 `:parent` 主包作为离线兜底，以及独立热更包 `com.studyontv.parent.runtime`。
 */
class ParentRuntimeEntryImpl : ParentRuntimeModule {
    override val runtimeVersion: String = BuildConfig.PARENT_RUNTIME_VERSION
    override val runtimeCode: Int = BuildConfig.PARENT_RUNTIME_CODE
    // 返回兼容下界 MIN_PARENT_HOST_API，使 parentHostApi=1 旧底座与 parentHostApi=2 新底座共用同一热更包
    override fun hostApiVersion(): Int = BuildConfig.MIN_PARENT_HOST_API

    @Volatile private var kernelAttached: Boolean = false
    @Volatile private var bridge: ParentHostBridge? = null
    @Volatile private var appContext: Context? = null

    override fun onKernelAttach(kernel: ParentOsKernel) {
        kernelAttached = true
        ParentOsKernelHost.attach(kernel)
        this.bridge = kernel.bridge
        this.appContext = kernel.appContext
        ParentAdminUiStore.syncAsync(kernel.appContext, kernel.bridge, force = false)
    }

    override fun onKernelDetach() {
        if (!kernelAttached) return
        kernelAttached = false
        ParentOsKernelHost.detach()
    }

    override fun createActivityDelegate(slot: String, activity: Activity): ParentActivityDelegate? {
        if (!kernelAttached) return null
        appContext = activity.applicationContext ?: activity
        return ParentOsKernelHost.createActivityDelegate(slot, activity, runtimeVersion, apkManifestUrls()) { action, payload, devJson ->
            handleConsoleBridge(action, payload, devJson)
        }
    }

    override fun onStart(bridge: ParentHostBridge) {
        this.bridge = bridge
        ParentRelayEndpoint.loadCached(bridge)
        ParentRelayEndpoint.refreshAsync(bridge, force = false)
        bridge.log("info", "ParentRuntime", "parent runtime started: ${describe(bridge.env)}")
    }

    override fun onStop() {
        bridge = null
        LanDeviceUpgrader.resetTransientState()
        ParentHomeRuntimeView.resetState()
    }

    override fun describe(env: ParentHostEnv): String =
        "parentRuntime=$runtimeVersion($runtimeCode) host=${env.versionName}(${env.versionCode}) api=${hostApiVersion()}"

    override fun brandGuides(localeTag: String): List<ParentBrandGuideData> = listOf(
        ParentBrandGuideData(
            id = "xiaomi",
            brand = "Xiaomi / Redmi",
            steps = listOf(
                "Cài đặt → Giới thiệu → Nhấn 7 lần vào Số bản dựng",
                "Tài khoản & Bảo mật → Bật «Nguồn không xác định» và «Gỡ lỗi ADB»"
            )
        ),
        ParentBrandGuideData(
            id = "tcl",
            brand = "TCL / Thunderbird",
            steps = listOf(
                "Cài đặt → Giới thiệu → Nhấn liên tiếp Số bản dựng để mở Tùy chọn nhà phát triển",
                "Tùy chọn nhà phát triển → Bật «Gỡ lỗi ADB qua mạng»"
            )
        ),
        ParentBrandGuideData(
            id = "hisense",
            brand = "Hisense / Vidda",
            steps = listOf(
                "Cài đặt → Giới thiệu thiết bị → Nhấn liên tiếp phím OK",
                "Tùy chọn nhà phát triển → Bật «Gỡ lỗi ADB»"
            )
        ),
        ParentBrandGuideData(
            id = "skyworth",
            brand = "Skyworth / Coocaa",
            steps = listOf(
                "Cài đặt → Thông tin hệ thống → Nhấn 7 lần phím OK",
                "Bật «Gỡ lỗi ADB»"
            )
        ),
        ParentBrandGuideData(
            id = "sony",
            brand = "Sony",
            steps = listOf(
                "Cài đặt → Giới thiệu → Nhấn 7 lần Số bản dựng",
                "Tùy chọn nhà phát triển → Bật «Gỡ lỗi USB»"
            )
        ),
        ParentBrandGuideData(
            id = "box",
            brand = "TV Box / Máy chiếu",
            steps = listOf(
                "Cài đặt → Giới thiệu → Nhấn liên tiếp Số bản dựng",
                "Tùy chọn nhà phát triển → Bật «Gỡ lỗi ADB / qua mạng»"
            )
        ),
        ParentBrandGuideData(
            id = "phone",
            brand = "Điện thoại / Máy tính bảng",
            steps = listOf(
                "Tùy chọn nhà phát triển → Bật «Gỡ lỗi không dây» xem IP:Cổng",
                "Điền IP:Cổng bên dưới (cổng 5555 chỉ cần điền IP)"
            )
        )
    )

    override fun buildPermissionPlan(
        pkg: String,
        sdk: Int,
        mergedA11y: String,
        mergedListeners: String
    ): List<ParentPermissionSpecData> {
        val list = ArrayList<ParentPermissionSpecData>()
        list.add(
            ParentPermissionSpecData(
                "perm_overlay",
                "Quyền hiển thị trên ứng dụng khác",
                "appops set $pkg SYSTEM_ALERT_WINDOW allow",
                if (sdk >= 24) "cmd appops set $pkg SYSTEM_ALERT_WINDOW allow" else null
            )
        )
        list.add(
            ParentPermissionSpecData(
                "perm_usage",
                "Quyền truy cập sử dụng",
                "appops set $pkg GET_USAGE_STATS allow",
                if (sdk >= 24) "cmd appops set $pkg GET_USAGE_STATS allow" else null
            )
        )
        if (sdk >= 26) {
            list.add(
                ParentPermissionSpecData(
                    "perm_install",
                    "Quyền cài đặt cập nhật",
                    "appops set $pkg REQUEST_INSTALL_PACKAGES allow",
                    "cmd appops set $pkg REQUEST_INSTALL_PACKAGES allow"
                )
            )
        }
        list.add(
            ParentPermissionSpecData(
                "perm_a11y",
                "Dịch vụ Trợ năng",
                "settings put secure enabled_accessibility_services '$mergedA11y' && settings put secure accessibility_enabled 1"
            )
        )
        list.add(
            ParentPermissionSpecData(
                "perm_secure",
                "Quyền tự phục hồi Trợ năng",
                "pm grant $pkg android.permission.WRITE_SECURE_SETTINGS"
            )
        )
        val revivalComponent = "$pkg/com.studyontv.tv.RevivalListener"
        val putListeners = "settings put secure enabled_notification_listeners '$mergedListeners'"
        val allowListener = "cmd notification allow_listener $revivalComponent"
        if (sdk >= 28) {
            list.add(ParentPermissionSpecData("perm_revival", "Tự khôi phục khi bị tắt buộc", allowListener, putListeners))
        } else {
            list.add(
                ParentPermissionSpecData(
                    "perm_revival",
                    "Tự khôi phục khi bị tắt buộc",
                    putListeners,
                    if (sdk >= 24) allowListener else null
                )
            )
        }
        if (sdk >= 33) {
            list.add(
                ParentPermissionSpecData(
                    "perm_notify",
                    "Quyền thông báo",
                    "pm grant $pkg android.permission.POST_NOTIFICATIONS"
                )
            )
        }
        if (sdk >= 23) {
            list.add(
                ParentPermissionSpecData(
                    "perm_battery",
                    "Bỏ qua tối ưu hóa pin",
                    "dumpsys deviceidle whitelist +$pkg",
                    if (sdk >= 24) "cmd deviceidle whitelist +$pkg" else null
                )
            )
        }
        return list
    }

    override fun parseInstallOutput(rawOutput: String): ParentInstallParseData {
        val trimmed = rawOutput.trim()
        if (trimmed.lines().any { it.trim().equals("Success", ignoreCase = true) }) {
            return ParentInstallParseData(true, "SUCCESS", "Cài đặt thành công")
        }
        val code = Regex("Failure\\s*\\[([^\\]]+)]").find(trimmed)?.groupValues?.getOrNull(1)?.trim().orEmpty()
        val msg = when {
            code.contains("INSTALL_FAILED_UPDATE_INCOMPATIBLE") || code.contains("INSTALL_PARSE_FAILED_INCONSISTENT_CERTIFICATES") ->
                "Chữ ký không khớp: vui lòng gỡ bản cũ trên thiết bị rồi cài lại"
            code.contains("INSTALL_FAILED_INSUFFICIENT_STORAGE") ->
                "Bộ nhớ không đủ, vui lòng dọn dẹp rồi thử lại"
            code.contains("INSTALL_FAILED_VERSION_DOWNGRADE") ->
                "Thiết bị đã cài bản mới hơn, hãy chọn «Chỉ sửa quyền»"
            code.contains("INSTALL_FAILED_OLDER_SDK") ->
                "Phiên bản Android quá thấp, không hỗ trợ cài đặt"
            code.contains("INSTALL_FAILED_USER_RESTRICTED") || trimmed.contains("SecurityException", ignoreCase = true) ->
                "Hệ thống chặn cài đặt, hãy bật «Cài đặt qua ADB» trong Tùy chọn nhà phát triển hoặc cài bằng USB"
            code.isNotEmpty() -> "Cài đặt thất bại ($code)"
            trimmed.isNotEmpty() -> "Cài đặt thất bại: ${trimmed.lines().last().take(120)}"
            else -> "Cài đặt không phản hồi, hãy kiểm tra màn hình thiết bị có hiện hộp thoại xác nhận không"
        }
        return ParentInstallParseData(false, code, msg)
    }

    override fun evaluateDeviceUpgrade(
        deviceVersion: String,
        latestDeviceVersion: String,
        isOnline: Boolean,
        localOnly: Boolean
    ): ParentDeviceUpgradeHint {
        val cleanDev = LanDeviceUpgrader.cleanVersion(deviceVersion)
        val cleanLatest = LanDeviceUpgrader.cleanVersion(latestDeviceVersion)
        val suggest = !localOnly && isOnline && cleanDev.isNotEmpty() && cleanLatest.isNotEmpty() && isNewer(cleanLatest, cleanDev)
        // 已由首页顶部局域网优先升级卡接管的在线设备，隐藏旧宿主行内纯 ADB 按钮避免重复入口
        val handledByCard = suggest && bridge?.let {
            LanDeviceUpgrader.isHandledByHomeCard(it, cleanDev, cleanLatest, isOnline, localOnly)
        } == true
        return ParentDeviceUpgradeHint(latestVersion = cleanLatest, shouldSuggestUpgrade = suggest && !handledByCard)
    }

    override fun createHomeOverlayView(activity: Activity, bridge: ParentHostBridge, stateJson: String): View? {
        appContext = activity.applicationContext ?: activity
        // 旧宿主运行在内置首页时收到热更，触发一次 recreate 立即切入新版定制首页，无需重启 App
        ParentHomeRuntimeView.requestUpgradeToCustomHomeOnce(activity)
        return null
    }

    override fun replaceHomeContentView(activity: Activity, bridge: ParentHostBridge): View {
        val ctx = activity.applicationContext ?: activity
        appContext = ctx
        ParentAdminUiStore.syncAsync(ctx, bridge, force = false)
        return ParentHomeRuntimeView.build(activity, bridge, runtimeVersion, apkManifestUrls())
    }

    override fun shouldTriggerSilentDeviceUpdateCheck(
        deviceVersion: String,
        latestDeviceVersion: String,
        localOnly: Boolean
    ): Boolean {
        if (localOnly) return false
        val cleanDev = LanDeviceUpgrader.cleanVersion(deviceVersion)
        if (cleanDev.isEmpty()) return false
        val cleanLatest = LanDeviceUpgrader.cleanVersion(latestDeviceVersion)
        return cleanLatest.isEmpty() || isNewer(cleanLatest, cleanDev)
    }

    override fun apkManifestUrls(): List<String> = listOf(
        "https://cdn.jsdelivr.net/gh/chadyi/StudyOnTV@main/update.json",
        "https://raw.githubusercontent.com/chadyi/StudyOnTV/main/update.json"
    )

    override fun devicePgyerKey(isTv: Boolean): String =
        if (isTv) "5c78c116f305ded2cd7f34edb69a70ec" else "9fa3ea546ca7601e842e3ead0be1679c"

    override fun handleConsoleBridge(action: String, payloadJson: String, deviceJson: String): String? {
        if (ParentFileExporter.isExportAction(action)) {
            val ctx = appContext ?: return """{"ok":false,"handled":false,"error":"no_context"}"""
            return ParentFileExporter.handleAction(ctx, action, payloadJson)
        }
        if (action == "ping") {
            return JSONObject()
                .put("ok", true)
                .put("runtimeVersion", runtimeVersion)
                .put("runtimeCode", runtimeCode)
                .put("hostApi", hostApiVersion())
                .toString()
        }
        val b = bridge ?: return null
        if (action == "saveRemotePair") {
            if (b.env.localOnly) return """{"ok":false,"error":"local_only"}"""
            val payload = try { JSONObject(payloadJson.ifBlank { "{}" }) } catch (_: Exception) { return """{"ok":false}""" }
            val devObj = try { JSONObject(deviceJson.ifBlank { "{}" }) } catch (_: Exception) { JSONObject() }
            ParentRelayEndpoint.loadCached(b)
            val parsed = ParentRemoteCrypto.parsePairCode(
                payload.optString("pairCode"),
                defaultRelayUrl = ParentRelayEndpoint.currentDefaultRelayUrl(),
                allowEmptyRelayUrl = true
            ) ?: return """{"ok":false,"error":"invalid_pair_code"}"""
            val keys = ParentRemoteCrypto.deriveKeys(parsed.rawKey)
            val id = devObj.optString("id").trim().ifEmpty {
                payload.optString("deviceId").trim().ifEmpty { "remote:${keys.roomId.take(12)}" }
            }
            val name = devObj.optString("name").trim().ifEmpty {
                payload.optString("name").trim().ifEmpty { "Thiết bị từ xa" }
            }
            val version = LanDeviceUpgrader.cleanVersion(
                devObj.optString("version").ifBlank { payload.optString("version") }
            )
            val isTv = if (devObj.has("isTv")) devObj.optBoolean("isTv", true) else payload.optBoolean("isTv", true)
            val questions = devObj.optInt("questions", payload.optInt("questions", 0)).coerceAtLeast(0)
            ParentRemoteTunnel.saveOrUpdate(
                b,
                ParentRemoteTunnel.RemoteDevice(
                    id = id,
                    name = name,
                    pairCode = parsed.normalizedCode,
                    relayUrl = parsed.relayUrl,
                    roomId = keys.roomId,
                    version = version,
                    isTv = isTv,
                    questions = questions,
                    lastSeenAt = System.currentTimeMillis()
                )
            )
            return """{"ok":true}"""
        }
        if (action == "removeRemotePair") {
            val payload = try { JSONObject(payloadJson.ifBlank { "{}" }) } catch (_: Exception) { JSONObject() }
            val devObj = try { JSONObject(deviceJson.ifBlank { "{}" }) } catch (_: Exception) { JSONObject() }
            val id = devObj.optString("id").trim().ifEmpty { payload.optString("deviceId").trim() }
            if (id.isNotEmpty()) ParentRemoteTunnel.removeByRoomOrId(b, id)
            return """{"ok":true}"""
        }
        return null
    }

    internal fun isNewer(latest: String, current: String): Boolean =
        LanDeviceUpgrader.isNewerVersion(latest, current)
}
