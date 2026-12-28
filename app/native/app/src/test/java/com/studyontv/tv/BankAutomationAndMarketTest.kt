package com.studyontv.tv

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.net.InetAddress

class BankAutomationAndMarketTest {

    @Test
    fun bankMarketAreAllPrivateRejectsEmptyAndMixedPublicRecords() {
        val loopback = InetAddress.getByAddress(byteArrayOf(127, 0, 0, 1))
        val lan = InetAddress.getByAddress(byteArrayOf(192.toByte(), 168.toByte(), 1, 10))
        val pub = InetAddress.getByAddress(byteArrayOf(8, 8, 8, 8))

        assertFalse(BankMarket.areAllPrivate(emptyArray()))
        assertTrue(BankMarket.areAllPrivate(arrayOf(loopback)))
        assertTrue(BankMarket.areAllPrivate(arrayOf(loopback, lan)))
        assertFalse(BankMarket.areAllPrivate(arrayOf(loopback, pub)))
        assertFalse(BankMarket.areAllPrivate(arrayOf(pub)))
    }

    @Test
    fun updaterEffectiveCachedInfoSuppressesStaleCacheInLocalOnlyMode() {
        val stale = Updater.Info(
            latest = "9.9.9",
            current = "0.5.3",
            force = false,
            notes = "notes",
            url = "https://www.pgyer.com/app/installUpdate/abc",
            source = "蒲公英"
        )
        assertNull(Updater.effectiveCachedInfo(stale, localOnly = true))
        assertEquals(stale, Updater.effectiveCachedInfo(stale, localOnly = false))
    }

    @Test
    fun bankAutomationFormatFailureMessagePreservesRootCauseDetail() {
        val withDetail = BankAutomation.formatFailureMessage(
            "同步失败",
            "本地题库已保留",
            IllegalArgumentException("远程题库存在重复 ID 或题干")
        )
        assertTrue(withDetail.contains("远程题库存在重复 ID 或题干"))
        assertTrue(withDetail.contains("本地题库已保留"))

        val withoutDetail = BankAutomation.formatFailureMessage(
            "自动补题失败",
            "已有题目保留",
            RuntimeException()
        )
        assertEquals("自动补题失败，已有题目保留", withoutDetail)
    }

    @Test
    fun bankAutomationDetectsPermanentFailuresAndBacksOffTransientErrors() {
        assertTrue(BankAutomation.isPermanentAutoAiFailure(IllegalStateException("API Key không hợp lệ hoặc không có quyền truy cập")))
        assertTrue(BankAutomation.isPermanentAutoAiFailure(IllegalStateException("Số dư tài khoản không đủ, vui lòng nạp thêm")))
        assertTrue(BankAutomation.isPermanentAutoAiFailure(IllegalStateException("Địa chỉ API hoặc tên mô hình không tồn tại (HTTP 404)")))
        assertFalse(BankAutomation.isPermanentAutoAiFailure(IllegalStateException("Kết nối api.deepseek.com quá thời gian")))
        assertFalse(BankAutomation.isPermanentAutoAiFailure(IllegalStateException("Mô hình không trả về JSON đúng định dạng:")))

        assertEquals(15 * 60_000L, BankAutomation.computeAutoAiBackoffMs(1))
        assertEquals(30 * 60_000L, BankAutomation.computeAutoAiBackoffMs(2))
        assertEquals(60 * 60_000L, BankAutomation.computeAutoAiBackoffMs(3))
        assertEquals(120 * 60_000L, BankAutomation.computeAutoAiBackoffMs(4))
        assertEquals(240 * 60_000L, BankAutomation.computeAutoAiBackoffMs(5))
        assertEquals(240 * 60_000L, BankAutomation.computeAutoAiBackoffMs(10))
    }

    @Test
    fun updateInstallReceiverClassifiesUserCancellationInsteadOfIncompatible() {
        val canceled = UpdateInstallReceiver.formatInstallFailure(
            android.content.pm.PackageInstaller.STATUS_FAILURE_INCOMPATIBLE,
            "INSTALL_FAILED_USER_RESTRICTED: Failed INSTALL_CANCELED_BY_USER"
        )
        assertTrue("Expected cancel prompt, got: $canceled", canceled.contains("hủy") || canceled.contains("quyền"))
        assertFalse("Must not falsely claim incompatible: $canceled", canceled.contains("không tương thích"))

        val rejected = UpdateInstallReceiver.formatInstallFailure(
            android.content.pm.PackageInstaller.STATUS_FAILURE_ABORTED,
            "INSTALL_FAILED_ABORTED: User rejected permissions"
        )
        assertTrue(rejected.contains("hủy") || rejected.contains("quyền"))

        val permDenied = UpdateInstallReceiver.formatInstallFailure(
            1,
            "INSTALL_FAILED_INTERNAL_ERROR: Permission Denied"
        )
        assertTrue(permDenied.contains("không rõ nguồn gốc") || permDenied.contains("quyền"))

        val realIncompat = UpdateInstallReceiver.formatInstallFailure(
            android.content.pm.PackageInstaller.STATUS_FAILURE_INCOMPATIBLE,
            "INSTALL_FAILED_NO_MATCHING_ABIS"
        )
        assertTrue(realIncompat.contains("không tương thích"))
    }

    @Test
    fun webShellDetectsMissingWebViewCauseChain() {
        val leaf = RuntimeException("android.webkit.WebViewFactory\$MissingWebViewPackageException: com.google.android.webview")
        val wrapped = RuntimeException("Unable to start activity", leaf)
        assertTrue(WebShell.isWebViewUnavailable(wrapped))
        assertTrue(WebShell.isWebViewUnavailable(UnsatisfiedLinkError("libwebviewchromium.so")))

        // HarmonyOS SDK 28 缺少 WebView Provider 时在 ensureProviderCreated 读取空 PackageInfo.packageName 抛 NPE
        val harmonyNpe = NullPointerException(
            "Attempt to read from field 'java.lang.String android.content.pm.PackageInfo.packageName' on a null object reference"
        )
        assertTrue(WebShell.isWebViewUnavailable(RuntimeException("Unable to start activity", harmonyNpe)))

        val providerStackNpe = NullPointerException("provider null").apply {
            stackTrace = arrayOf(
                StackTraceElement("android.webkit.WebView", "ensureProviderCreated", "WebView.java", 2678)
            )
        }
        assertTrue(WebShell.isWebViewUnavailable(providerStackNpe))

        assertFalse(WebShell.isWebViewUnavailable(IllegalStateException("normal runtime error")))
        assertFalse(WebShell.isWebViewUnavailable(NullPointerException("unrelated null dereference")))
    }

    @Test
    fun overlayAccessDeduplicatesRepeatedProbeWarningsUntilOutcomeChanges() {
        OverlayAccess.invalidate()
        assertTrue(OverlayAccess.shouldLogProbeOutcome("fail:bad-token:err"))
        assertFalse(OverlayAccess.shouldLogProbeOutcome("fail:bad-token:err"))
        assertTrue(OverlayAccess.shouldLogProbeOutcome("ok:true:TYPE_APPLICATION_OVERLAY"))
        assertFalse(OverlayAccess.shouldLogProbeOutcome("ok:true:TYPE_APPLICATION_OVERLAY"))
        OverlayAccess.invalidate()
        assertTrue(OverlayAccess.shouldLogProbeOutcome("ok:true:TYPE_APPLICATION_OVERLAY"))
    }

    @Test
    fun bankAutomationDailyRefillAndSkipReasonCoverAllModes() {
        // 常规阈值模式：未低于阈值时返回明确跳过原因
        val skipThreshold = BankAutomation.decideAiRefill(
            dailyRefill = false, lastDailyRefillDate = "", todayDate = "2026-12-19",
            enabledCount = 42, minimum = 30
        )
        assertFalse(skipThreshold.shouldGenerate)
        assertEquals("Hiện có 42 câu đang bật, chưa thấp hơn ngưỡng 30", skipThreshold.skipReason)

        // 常规阈值模式：低于阈值时触发补题
        val runThreshold = BankAutomation.decideAiRefill(
            dailyRefill = false, lastDailyRefillDate = "", todayDate = "2026-12-19",
            enabledCount = 29, minimum = 30
        )
        assertTrue(runThreshold.shouldGenerate)
        assertEquals("threshold", runThreshold.mode)
        assertEquals("", runThreshold.skipReason)

        // 每日补题模式：当日首次运行即便题量充足也触发补题
        val runDaily = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-18", todayDate = "2026-12-19",
            enabledCount = 120, minimum = 30
        )
        assertTrue(runDaily.shouldGenerate)
        assertEquals("daily", runDaily.mode)

        // 每日补题模式：同日再次运行且题量充足时跳过并给出原因
        val skipDailyDone = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "2026-12-19",
            enabledCount = 120, minimum = 30
        )
        assertFalse(skipDailyDone.shouldGenerate)
        assertEquals("Hôm nay đã hoàn tất tự động bổ sung câu hỏi", skipDailyDone.skipReason)

        // 每日补题模式：同日已补过但题库掉到阈值以下时仍兜底按阈值补题
        val fallbackThreshold = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "2026-12-19",
            enabledCount = 15, minimum = 30
        )
        assertTrue(fallbackThreshold.shouldGenerate)
        assertEquals("threshold", fallbackThreshold.mode)
    }

    @Test
    fun bankAutomationRejects1970ColdStartAndEnforcesMonotonicDailyRollover() {
        assertFalse(BankAutomation.isValidRefillDateKey("1970-01-01"))
        assertFalse(BankAutomation.isValidRefillDateKey("2023-12-31"))
        assertTrue(BankAutomation.isValidRefillDateKey("2024-01-01"))
        assertTrue(BankAutomation.isValidRefillDateKey("2026-12-19"))

        // 1970 冷启动未校时：题量充足时不触发每日补题，题量不足时仅走阈值模式
        val coldSkip = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "1970-01-01",
            enabledCount = 80, minimum = 30
        )
        assertFalse(coldSkip.shouldGenerate)
        assertTrue(coldSkip.skipReason.contains("chưa đồng bộ"))

        val coldThreshold = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "1970-01-01",
            enabledCount = 10, minimum = 30
        )
        assertTrue(coldThreshold.shouldGenerate)
        assertEquals("threshold", coldThreshold.mode)

        // 时钟回拨（today < last）：绝不因 != 重复触发每日补题
        val rollbackSkip = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "2026-12-18",
            enabledCount = 80, minimum = 30
        )
        assertFalse(rollbackSkip.shouldGenerate)
        assertEquals("Hôm nay đã hoàn tất tự động bổ sung câu hỏi", rollbackSkip.skipReason)

        // 严格递增跨日（today > last）才触发每日补题
        val nextDay = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "2026-12-19", todayDate = "2026-12-20",
            enabledCount = 80, minimum = 30
        )
        assertTrue(nextDay.shouldGenerate)
        assertEquals("daily", nextDay.mode)

        // 历史损坏日期（如 1970-01-01）在当前时钟已校准后可正常恢复触发每日补题
        val recoverCorrupt = BankAutomation.decideAiRefill(
            dailyRefill = true, lastDailyRefillDate = "1970-01-01", todayDate = "2026-12-19",
            enabledCount = 80, minimum = 30
        )
        assertTrue(recoverCorrupt.shouldGenerate)
        assertEquals("daily", recoverCorrupt.mode)
    }
}
