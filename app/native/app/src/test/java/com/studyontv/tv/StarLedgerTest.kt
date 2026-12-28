package com.studyontv.tv

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class StarLedgerTest {

    @Test
    fun parseDocHandlesBlankAndCorruptedJsonWithDefaults() {
        val empty = StarLedger.parseDoc("")
        assertEquals(0, empty.getInt("balance"))
        assertEquals(4, empty.getJSONArray("quickProjects").length())

        val bad = StarLedger.parseDoc("{broken")
        assertEquals(0, bad.getInt("balance"))
        assertEquals(0, bad.getJSONArray("entries").length())
    }

    @Test
    fun creditExpenseExchangeAndIdempotentRequestIdWorkCorrectly() {
        val doc = StarLedger.emptyDoc()
        assertTrue(StarLedger.applyCredit(doc, 10, "Đọc sách", "20 phút", "parent", saveQuickProject = true, requestId = "req-1", nowMs = 1000L))
        assertEquals(10, doc.getInt("balance"))
        // Duplicate requestId must be ignored
        assertFalse(StarLedger.applyCredit(doc, 10, "Đọc sách", requestId = "req-1", nowMs = 2000L))
        assertEquals(10, doc.getInt("balance"))
        assertEquals(1, doc.getJSONArray("entries").length())

        // Manual expense reduces balance
        assertTrue(StarLedger.applyExpense(doc, 4, "Đổi truyện tranh", requestId = "req-2", nowMs = 3000L))
        assertEquals(6, doc.getInt("balance"))

        // Watch exchange reduces balance and stores minutes
        assertTrue(StarLedger.applyWatchExchange(doc, 2, 10, 5, requestId = "req-3", nowMs = 4000L))
        assertEquals(4, doc.getInt("balance"))
        val exchangeEntry = doc.getJSONArray("entries").getJSONObject(2)
        assertEquals("exchange", exchangeEntry.getString("kind"))
        assertEquals(10, exchangeEntry.getInt("minutes"))

        // Overspending must throw
        try {
            StarLedger.applyExpense(doc, 5, "Quá số dư")
            fail("Expected IllegalArgumentException for insufficient stars")
        } catch (e: IllegalArgumentException) {
            assertTrue(e.message!!.contains("không đủ"))
        }
    }

    @Test
    fun voidEntryReversesCreditAndExpenseButBlocksExchange() {
        val doc = StarLedger.emptyDoc()
        StarLedger.applyCredit(doc, 8, "Hoàn thành bài", nowMs = 1000L)
        StarLedger.applyExpense(doc, 3, "Mua sticker", nowMs = 2000L)
        StarLedger.applyWatchExchange(doc, 2, 10, 5, nowMs = 3000L)
        assertEquals(3, doc.getInt("balance"))

        val entries = doc.getJSONArray("entries")
        val creditId = entries.getJSONObject(0).getString("id")
        val expenseId = entries.getJSONObject(1).getString("id")
        val exchangeId = entries.getJSONObject(2).getString("id")

        // Voiding credit of 8 when balance is 3 would go negative -> must fail
        try {
            StarLedger.applyVoid(doc, creditId)
            fail("Expected failure when voiding credit would make balance negative")
        } catch (_: IllegalArgumentException) {
        }

        // Voiding expense of 3 restores +3 -> balance = 6
        assertEquals(3, StarLedger.applyVoid(doc, expenseId, nowMs = 4000L))
        assertEquals(6, doc.getInt("balance"))
        assertEquals("void", entries.getJSONObject(1).getString("status"))
        // Double void is a no-op
        assertEquals(0, StarLedger.applyVoid(doc, expenseId, nowMs = 5000L))

        // Voiding watch exchange must be rejected
        try {
            StarLedger.applyVoid(doc, exchangeId)
            fail("Expected watch exchange void to be rejected")
        } catch (e: IllegalArgumentException) {
            assertTrue(e.message!!.contains("Không thể hoàn tác"))
        }
    }

    @Test
    fun lanPolicyAllowsDeviceStarReadAndExchangeButProtectsParentMutations() {
        assertTrue(LanServer.isDeviceRouteAllowed("GET", "/api/stars"))
        assertTrue(LanServer.isDeviceRouteAllowed("GET", "/api/levels"))
        assertTrue(LanServer.isDeviceRouteAllowed("POST", "/api/stars/exchange"))

        assertFalse(LanServer.isDeviceRouteAllowed("POST", "/api/stars/credit"))
        assertFalse(LanServer.isDeviceRouteAllowed("POST", "/api/stars/expense"))
        assertFalse(LanServer.isDeviceRouteAllowed("POST", "/api/stars/void"))
        assertFalse(LanServer.isDeviceRouteAllowed("PUT", "/api/levels"))
    }
}
