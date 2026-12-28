package com.studyontv.tv

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class StudyLevelsTest {

    @Test
    fun starterDocProvidesThreeEnabledVietnameseStagesAndWrongReview() {
        val doc = StudyLevels.starterDoc()
        assertTrue(doc.getBoolean("enabled"))
        assertTrue(doc.getBoolean("wrongReviewEnabled"))
        assertEquals(3, doc.getInt("wrongReviewMinCount"))
        val levels = doc.getJSONArray("levels")
        assertEquals(3, levels.length())
        assertEquals("starter-general", levels.getJSONObject(0).getString("id"))
        assertEquals("Toán", levels.getJSONObject(1).getString("subject"))
        assertEquals("Tiếng Anh", levels.getJSONObject(2).getString("subject"))
    }

    @Test
    fun normalizeSanitizesIdsTypesAndClampsLimits() {
        val raw = JSONObject()
            .put("enabled", true)
            .put("wrongReviewEnabled", true)
            .put("wrongReviewName", "  ")
            .put("wrongReviewMinCount", 99)
            .put("levels", JSONArray()
                .put(JSONObject()
                    .put("id", StudyLevels.WRONG_REVIEW_ID) // reserved ID must be replaced
                    .put("name", "  Toán nhanh\n")
                    .put("subject", "Toán")
                    .put("questionCount", 150) // clamped to 100
                    .put("timeLimitSec", 30)
                    .put("types", JSONArray(listOf("single", "single", "invalid_type", "text"))))
                .put(JSONObject()
                    .put("id", "dup-id")
                    .put("name", "Stage A")
                    .put("timeLimitSec", 0))
                .put(JSONObject()
                    .put("id", "dup-id")
                    .put("name", "Stage B")
                    .put("timeLimitSec", 60)))

        val normalized = StudyLevels.normalize(raw)
        assertEquals("Ôn câu sai", normalized.getString("wrongReviewName"))
        assertEquals(50, normalized.getInt("wrongReviewMinCount"))

        val levels = normalized.getJSONArray("levels")
        assertEquals(3, levels.length())
        val first = levels.getJSONObject(0)
        assertNotEquals(StudyLevels.WRONG_REVIEW_ID, first.getString("id"))
        assertEquals("Toán nhanh", first.getString("name"))
        assertEquals(100, first.getInt("questionCount"))
        assertEquals(30, first.getInt("timeLimitSec"))
        val types = first.getJSONArray("types")
        assertEquals(2, types.length())
        assertEquals("single", types.getString(0))
        assertEquals("text", types.getString(1))

        assertNotEquals(levels.getJSONObject(1).getString("id"), levels.getJSONObject(2).getString("id"))
    }

    @Test
    fun normalizeRejectsInvalidTimeLimitOrOverTwentyLevels() {
        val badTimer = JSONObject().put("levels", JSONArray().put(
            JSONObject().put("name", "Too fast").put("timeLimitSec", 5)
        ))
        try {
            StudyLevels.normalize(badTimer)
            fail("Expected IllegalArgumentException for timeLimitSec = 5")
        } catch (e: IllegalArgumentException) {
            assertTrue(e.message!!.contains("10–300"))
        }

        val tooMany = JSONArray()
        for (i in 1..21) tooMany.put(JSONObject().put("name", "Level $i"))
        try {
            StudyLevels.normalize(JSONObject().put("levels", tooMany))
            fail("Expected IllegalArgumentException for >20 levels")
        } catch (e: IllegalArgumentException) {
            assertTrue(e.message!!.contains("20"))
        }
    }
}
