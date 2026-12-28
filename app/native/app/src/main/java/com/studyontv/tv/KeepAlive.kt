package com.studyontv.tv

import android.app.NotificationManager
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import org.json.JSONObject

/**
 * 「后台保活」自检：只读取系统状态，不申请权限。
 * 品牌路径同时供开机权限引导和家长面板使用，避免两处文案漂移。
 */
object KeepAlive {
    fun ignoringBattery(context: Context): Boolean {
        if (Build.VERSION.SDK_INT < 23) return true
        return try {
            (context.getSystemService(Context.POWER_SERVICE) as PowerManager)
                .isIgnoringBatteryOptimizations(context.packageName)
        } catch (_: Exception) { false }
    }

    fun notificationsEnabled(context: Context): Boolean = try {
        if (Build.VERSION.SDK_INT >= 33 &&
            context.checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            false
        } else if (Build.VERSION.SDK_INT >= 24) {
            (context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).areNotificationsEnabled()
        } else true
    } catch (_: Exception) { true }

    fun usbDebugging(context: Context): Boolean = globalFlag(context, Settings.Global.ADB_ENABLED)
    fun developerOptions(context: Context): Boolean = globalFlag(context, Settings.Global.DEVELOPMENT_SETTINGS_ENABLED)

    private fun globalFlag(context: Context, key: String): Boolean = try {
        Settings.Global.getInt(context.contentResolver, key, 0) == 1
    } catch (_: Exception) { false }

    fun report(context: Context): JSONObject = JSONObject()
        .put("ignoringBattery", ignoringBattery(context))
        .put("notifications", notificationsEnabled(context))
        .put("usbDebugging", usbDebugging(context))
        .put("developerOptions", developerOptions(context))
        // 无障碍自愈（GuardSync.heal）依赖这个 ADB 一次性授权；面板据此提示家长
        .put("writeSecureSettings", GuardSync.hasWriteSecureSettings(context))
        // 部分固件（如 MiTV-ANTL0 Android 5.1 #219）即使授予了 WRITE_SECURE_SETTINGS 仍拒绝写入，避免面板误报绿色可用
        .put("writeSecureSettingsDenied", GuardSync.isWriteDeniedBySystem)
        .put("autoHealAdb", Prefs.autoHealAdb(context))
        .put("sdk", Build.VERSION.SDK_INT)
        .put("manufacturer", Build.MANUFACTURER)
        .put("brand", Build.BRAND)
        .put("model", Build.MODEL)
        .put("android", Build.VERSION.RELEASE)
        .put("brandTip", brandTip(BuildConfig.FLAVOR == "tv"))

    /** 按厂商给出自启动设置路径；同厂商的电视和手机路径不同。 */
    fun brandTip(tv: Boolean): String? {
        val name = "${Build.MANUFACTURER} ${Build.BRAND}".lowercase()
        if (tv) return when {
            name.contains("tcl") -> "TV TCL: Cài đặt → Ứng dụng → StudyOnTV → Tự khởi chạy, bật «Cho phép tự khởi chạy»"
            name.contains("hisense") || name.contains("vidaa") -> "TV Hisense: Cài đặt → Quản lý ứng dụng → StudyOnTV → Quyền → Cho phép tự khởi chạy"
            name.contains("skyworth") || name.contains("coocaa") -> "TV Skyworth / Coocaa: Cài đặt → Ứng dụng → StudyOnTV → Quyền tự khởi chạy → Cho phép"
            name.contains("xiaomi") || name.contains("redmi") -> "TV Xiaomi / Redmi: Cài đặt → Ứng dụng → Quản lý ứng dụng → StudyOnTV, bật Tự khởi chạy và đặt tiết kiệm pin thành «Không giới hạn». Nếu phiên bản mới không có mục này, chỉ cần đảm bảo «Dịch vụ quản lý» và «Tự khởi chạy» đều ổn."
            name.contains("changhong") -> "TV Changhong: Cài đặt → Quản lý ứng dụng → StudyOnTV → Cho phép chạy nền"
            name.contains("huawei") || name.contains("honor") -> "TV Huawei / Honor: Cài đặt → Ứng dụng → Quản lý khởi chạy → StudyOnTV → Quản lý thủ công, bật tất cả"
            name.contains("sony") -> "TV Sony: Cài đặt → Ứng dụng → StudyOnTV → Pin → Không hạn chế"
            name.contains("samsung") -> "TV Samsung: Cài đặt → Ứng dụng → StudyOnTV → Pin → Không hạn chế"
            name.contains("lg") -> "TV LG: Cài đặt → Chung → Ứng dụng → StudyOnTV → Pin → Không giới hạn"
            name.contains("philips") -> "TV Philips: Cài đặt → Ứng dụng → StudyOnTV → Cho phép tự khởi chạy / chạy nền"
            name.contains("sharp") -> "TV Sharp: Cài đặt → Quản lý ứng dụng → StudyOnTV → Cho phép tự khởi chạy"
            name.contains("konka") -> "TV Konka: Cài đặt → Ứng dụng → StudyOnTV → Cho phép tự khởi chạy"
            name.contains("letv") -> "TV LeTV: Cài đặt → Quản lý ứng dụng → StudyOnTV → Cho phép tự khởi chạy"
            else -> null
        }
        return when {
            name.contains("xiaomi") || name.contains("redmi") || name.contains("poco") ->
                "Điện thoại Xiaomi / Redmi / POCO: Cài đặt → Ứng dụng → Quản lý ứng dụng → StudyOnTV → Bật Tự khởi chạy; Tiết kiệm pin → Không giới hạn"
            name.contains("huawei") || name.contains("honor") ->
                "Điện thoại Huawei / Honor: (1) Cài đặt → Ứng dụng → Khởi chạy ứng dụng → StudyOnTV → Quản lý thủ công, bật hết; (2) Cài đặt → Pin → Khác → Luôn giữ kết nối mạng khi ngủ; (3) Khóa ứng dụng trong Đa nhiệm"
            name.contains("oppo") || name.contains("realme") || name.contains("oneplus") ->
                "OPPO / realme / OnePlus: Cài đặt → Ứng dụng → Quản lý tự khởi chạy → StudyOnTV; Pin → Cho phép hoạt động nền"
            name.contains("vivo") || name.contains("iqoo") ->
                "vivo / iQOO: Cài đặt → Ứng dụng & quyền → Quản lý quyền → Tự khởi chạy → StudyOnTV"
            name.contains("samsung") ->
                "Điện thoại Samsung: Cài đặt → Pin → Giới hạn sử dụng nền → Ứng dụng không bao giờ ngủ → Thêm StudyOnTV"
            name.contains("meizu") ->
                "Điện thoại Meizu: Cài đặt → Quản lý ứng dụng → Quyền → Quản lý nền → Cho phép chạy nền"
            else -> null
        }
    }
}