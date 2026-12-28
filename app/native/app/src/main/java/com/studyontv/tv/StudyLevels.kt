package com.studyontv.tv

import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * Per-child selectable study levels (up to 20 custom stages + 1 built-in Wrong Review stage).
 * Kids pick a stage directly on TV/Mobile before starting a quiz round.
 */
object StudyLevels {
    const val KV_KEY = "study_levels"
    const val WRONG_REVIEW_ID = "wrong-review"
    const val MAX_LEVELS = 20
    const val MAX_NAME_CHARS = 40

    private val VALID_TYPES = setOf("single", "multiple", "boolean", "text", "subjective")

    internal fun starterDoc(): JSONObject = JSONObject()
        .put("enabled", true)
        .put("wrongReviewEnabled", true)
        .put("wrongReviewName", "Ôn câu sai")
        .put("wrongReviewMinCount", 3)
        .put("levels", JSONArray()
            .put(JSONObject()
                .put("id", "starter-general")
                .put("name", "Tổng hợp Tiểu học")
                .put("bank", "")
                .put("subject", "")
                .put("level", "")
                .put("questionCount", 0)
                .put("timeLimitSec", 0)
                .put("types", JSONArray())
                .put("enabled", true))
            .put(JSONObject()
                .put("id", "starter-math")
                .put("name", "Toán học vui")
                .put("bank", "")
                .put("subject", "Toán")
                .put("level", "")
                .put("questionCount", 0)
                .put("timeLimitSec", 0)
                .put("types", JSONArray())
                .put("enabled", true))
            .put(JSONObject()
                .put("id", "starter-english")
                .put("name", "Tiếng Anh cơ bản")
                .put("bank", "")
                .put("subject", "Tiếng Anh")
                .put("level", "")
                .put("questionCount", 0)
                .put("timeLimitSec", 0)
                .put("types", JSONArray())
                .put("enabled", true)))

    fun read(store: LocalStore): JSONObject {
        val raw = store.get(KV_KEY, "")
        if (raw.isBlank()) return starterDoc()
        return try {
            normalize(JSONObject(raw))
        } catch (_: Exception) {
            starterDoc()
        }
    }

    fun normalize(input: JSONObject): JSONObject {
        val enabled = input.optBoolean("enabled", true)
        val wrongEnabled = input.optBoolean("wrongReviewEnabled", true)
        val wrongName = input.optString("wrongReviewName", "Ôn câu sai").trim().take(MAX_NAME_CHARS).ifEmpty { "Ôn câu sai" }
        val wrongMin = input.optInt("wrongReviewMinCount", 3).coerceIn(1, 50)
        val rawLevels = input.optJSONArray("levels") ?: JSONArray()
        require(rawLevels.length() <= MAX_LEVELS) { "Tối đa $MAX_LEVELS màn chơi" }
        val seenIds = LinkedHashSet<String>()
        val cleanLevels = JSONArray()
        for (i in 0 until rawLevels.length()) {
            val item = rawLevels.optJSONObject(i) ?: continue
            val name = item.optString("name", "").replace('\n', ' ').trim().take(MAX_NAME_CHARS)
            require(name.isNotEmpty()) { "Tên màn chơi không được để trống" }
            var id = item.optString("id", "").trim()
            if (id.isEmpty() || id == WRONG_REVIEW_ID || !id.matches(Regex("[A-Za-z0-9_-]{1,48}"))) {
                id = "lv_" + UUID.randomUUID().toString().replace("-", "").take(12)
            }
            if (!seenIds.add(id)) {
                id = "lv_" + UUID.randomUUID().toString().replace("-", "").take(12)
                seenIds.add(id)
            }
            val qCount = item.optInt("questionCount", 0).coerceIn(0, 100)
            val timeSec = item.optInt("timeLimitSec", 0)
            require(timeSec == 0 || timeSec in 10..300) { "Thời gian mỗi câu của màn chơi phải là 0 (theo quy tắc chung) hoặc 10–300 giây" }
            val typesArr = JSONArray()
            val rawTypes = item.optJSONArray("types")
            if (rawTypes != null) {
                val typeSet = LinkedHashSet<String>()
                for (t in 0 until rawTypes.length()) {
                    val code = rawTypes.optString(t).trim()
                    if (code in VALID_TYPES && typeSet.add(code)) typesArr.put(code)
                }
            }
            cleanLevels.put(
                JSONObject()
                    .put("id", id)
                    .put("name", name)
                    .put("bank", item.optString("bank", "").trim().take(64))
                    .put("subject", item.optString("subject", "").trim().take(32))
                    .put("level", item.optString("level", "").trim().take(32))
                    .put("questionCount", qCount)
                    .put("timeLimitSec", timeSec)
                    .put("types", typesArr)
                    .put("enabled", item.optBoolean("enabled", true))
            )
        }
        return JSONObject()
            .put("enabled", enabled)
            .put("wrongReviewEnabled", wrongEnabled)
            .put("wrongReviewName", wrongName)
            .put("wrongReviewMinCount", wrongMin)
            .put("levels", cleanLevels)
    }

    fun save(store: LocalStore, input: JSONObject): JSONObject {
        val clean = normalize(input)
        store.set(KV_KEY, clean.toString())
        return clean
    }

    fun findLevel(store: LocalStore, levelId: String): JSONObject? {
        val cleanId = levelId.trim()
        if (cleanId.isEmpty()) return null
        val doc = read(store)
        if (cleanId == WRONG_REVIEW_ID) {
            if (!doc.optBoolean("wrongReviewEnabled", true)) return null
            return JSONObject()
                .put("id", WRONG_REVIEW_ID)
                .put("name", doc.optString("wrongReviewName", "Ôn câu sai"))
                .put("wrongReview", true)
                .put("minCount", doc.optInt("wrongReviewMinCount", 3))
        }
        val levels = doc.optJSONArray("levels") ?: return null
        for (i in 0 until levels.length()) {
            val item = levels.optJSONObject(i) ?: continue
            if (item.optString("id") == cleanId && item.optBoolean("enabled", true)) return item
        }
        return null
    }

    /** Returns levels enriched with available question counts for both TV picker and Parent UI. */
    fun summary(store: LocalStore): JSONObject {
        val doc = read(store)
        val config = store.config()
        val defaultCount = config.optInt("questionsPerRound", 5)
        val defaultTime = config.optInt("questionTimeLimitSec", 0)
        val wrongCount = store.studySummary().optInt("wrongCount")
        val rawLevels = doc.optJSONArray("levels") ?: JSONArray()
        val enriched = JSONArray()
        for (i in 0 until rawLevels.length()) {
            val item = rawLevels.optJSONObject(i) ?: continue
            val copy = JSONObject(item.toString())
            val available = countMatching(store, item)
            copy.put("availableCount", available)
            copy.put("effectiveQuestionCount", if (item.optInt("questionCount", 0) > 0) item.optInt("questionCount") else defaultCount)
            copy.put("effectiveTimeLimitSec", if (item.optInt("timeLimitSec", 0) > 0) item.optInt("timeLimitSec") else defaultTime)
            enriched.put(copy)
        }
        return JSONObject()
            .put("enabled", doc.optBoolean("enabled", true))
            .put("wrongReviewEnabled", doc.optBoolean("wrongReviewEnabled", true))
            .put("wrongReviewName", doc.optString("wrongReviewName", "Ôn câu sai"))
            .put("wrongReviewMinCount", doc.optInt("wrongReviewMinCount", 3))
            .put("wrongCount", wrongCount)
            .put("levels", enriched)
    }

    private fun countMatching(store: LocalStore, level: JSONObject): Int {
        val bank = level.optString("bank", "").trim()
        val subject = level.optString("subject", "").trim()
        val grade = level.optString("level", "").trim()
        val typesArr = level.optJSONArray("types")
        val sql = StringBuilder("SELECT COUNT(*) FROM questions WHERE enabled=1")
        val args = ArrayList<String>()
        if (bank.isNotEmpty()) {
            sql.append(" AND bank=?")
            args.add(bank)
        }
        if (subject.isNotEmpty()) {
            sql.append(" AND subject=?")
            args.add(subject)
        }
        if (grade.isNotEmpty()) {
            sql.append(" AND level=?")
            args.add(grade)
        }
        if (typesArr != null && typesArr.length() > 0) {
            val placeholders = ArrayList<String>(typesArr.length())
            for (i in 0 until typesArr.length()) {
                val t = typesArr.optString(i).trim()
                if (t.isNotEmpty()) {
                    placeholders.add("?")
                    args.add(t)
                }
            }
            if (placeholders.isNotEmpty()) {
                sql.append(" AND type IN (${placeholders.joinToString(",")})")
            }
        }
        return store.readableDatabase.rawQuery(sql.toString(), args.toTypedArray()).use {
            if (it.moveToFirst()) it.getInt(0) else 0
        }
    }

    /** Counts enabled questions per grade level using the active scope filters. */
    fun levelCounts(
        store: LocalStore,
        allowedLevels: List<String>,
        subjects: List<String>,
        banks: List<String>,
        gradeSubjects: Map<String, List<String>>,
        explicitSubjectFilter: Boolean
    ): JSONObject {
        val where = StringBuilder("questions.enabled=1 AND TRIM(COALESCE(questions.level,''))!=''")
        val args = mutableListOf<String>()
        appendScopeFilters(where, args, subjects, allowedLevels, "", banks, gradeSubjects, explicitSubjectFilter)
        val out = JSONObject()
        store.readableDatabase.rawQuery(
            "SELECT TRIM(questions.level), COUNT(*) FROM questions WHERE $where GROUP BY TRIM(questions.level)",
            args.toTypedArray()
        ).use { c ->
            while (c.moveToNext()) {
                val lvl = c.getString(0)?.trim().orEmpty()
                if (lvl.isNotEmpty()) out.put(lvl, c.getInt(1))
            }
        }
        return out
    }
}
