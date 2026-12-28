package com.studyontv.tv

import android.content.ContentValues
import android.database.sqlite.SQLiteDatabase
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

internal fun LocalStore.upsertQuestionImpl(item: JSONObject): String {
    val listen = item.optString("listen").trim()
    val stem = item.optString("q").trim().ifEmpty { if (listen.isNotEmpty()) "Nghe âm thanh và trả lời" else "" }
    require(stem.isNotEmpty() && stem.length <= 10000) { "Vui lòng nhập nội dung câu hỏi" }
    val type = item.optString("type", "single")
    require(type in listOf("single", "multiple", "boolean", "text", "subjective")) { "Không hỗ trợ dạng câu hỏi này" }
    val options = if (type == "boolean") JSONArray(listOf("Đúng", "Sai")) else item.optJSONArray("a") ?: JSONArray()
    val rawOptionImages = item.optJSONArray("optionImages")
    val normalizedOptionImages: JSONArray? = if (rawOptionImages != null) {
        require(rawOptionImages.length() <= 8) { "Hình ảnh lựa chọn không quá 8 ảnh" }
        JSONArray().also { arr ->
            for (i in 0 until rawOptionImages.length()) {
                val img = rawOptionImages.optString(i).trim()
                arr.put(if (img.isEmpty()) "" else MediaStore.normalizeImageRef(mediaDir, img, label = "Hình lựa chọn ${'A' + i}"))
            }
        }
    } else null
    if (type != "text" && type != "subjective") {
        require(options.length() in 2..8) { "Cần từ 2–8 lựa chọn" }
        for (i in 0 until options.length()) {
            val optImg = normalizedOptionImages?.optString(i).orEmpty()
            require(options.getString(i).isNotBlank() || optImg.isNotEmpty()) { "Lựa chọn không được để trống" }
        }
    }
    val indices = if (type == "multiple") item.optJSONArray("correctIndices") ?: JSONArray()
        else JSONArray().put(item.optInt("k", -1))
    if (type != "text" && type != "subjective") {
        require(indices.length() > 0) { "Vui lòng chọn đáp án đúng" }
        for (i in 0 until indices.length()) require(indices.getInt(i) in 0 until options.length()) { "Chỉ số đáp án vượt quá số lựa chọn" }
    } else if (type == "text") {
        val answers = item.optJSONArray("answers") ?: JSONArray()
        require(answers.length() > 0) { "Câu điền khuyết cần ít nhất một đáp án chấp nhận được" }
        for (i in 0 until answers.length()) require(answers.getString(i).isNotBlank()) { "Đáp án không được để trống" }
    }
    val difficulty = item.optInt("difficulty", 2)
    require(difficulty in 1..5) { "Độ khó phải từ 1–5 sao" }
    val id = item.optString("id").ifEmpty { "q_" + UUID.randomUUID().toString() }
    val details = JSONObject(item.toString()).put("type", type).put("q", stem)
    details.remove("stats")
    if (normalizedOptionImages != null) details.put("optionImages", normalizedOptionImages) else details.remove("optionImages")
    val bank = item.optString("bank", "Bộ đề mặc định").trim()
    require(bank.isNotEmpty() && bank.length <= 64) { "Tên bộ đề phải dài 1–64 ký tự" }
    details.put("bank", bank)
    val rawImage = item.optString("image").trim()
    details.put("image", if (rawImage.isEmpty()) "" else MediaStore.normalizeImageRef(mediaDir, rawImage, label = "Hình ảnh"))
    val rawAudio = item.optString("audio").trim()
    require(rawAudio.isEmpty() || ((rawAudio.startsWith("https://") || rawAudio.startsWith("http://")) && rawAudio.length <= 2048)) { "Địa chỉ hình ảnh hoặc âm thanh không hợp lệ" }
    details.put("audio", rawAudio)
    // 听力题：listen 只交给朗读，屏幕上不显示，与音频地址二选一
    require(listen.isEmpty() || listen.length <= 1000) { "Văn bản bài nghe không quá 1000 ký tự" }
    require(listen.isEmpty() || rawAudio.isEmpty()) { "Chỉ được chọn một trong hai: văn bản bài nghe hoặc tệp âm thanh" }
    details.put("listen", listen)
    if (listen.isEmpty()) {
        details.remove("listenTimes"); details.remove("listenRequired"); details.remove("listenRate")
    } else {
        details.put("listenTimes", item.optInt("listenTimes", 5).coerceIn(1, 5))
        details.put("listenRequired", item.optBoolean("listenRequired", false))
        val listenRate = item.optDouble("listenRate", -1.0)
        if (listenRate.isFinite() && listenRate in 0.7..1.5) details.put("listenRate", listenRate) else details.remove("listenRate")
    }
    if (item.has("images")) {
        val rawImages = item.optJSONArray("images") ?: JSONArray()
        require(rawImages.length() <= 4) { "Mỗi câu hỏi tối đa 4 hình minh họa" }
        val validImages = JSONArray()
        for (i in 0 until rawImages.length()) {
            val value = rawImages.optString(i).trim()
            if (value.isEmpty()) continue
            validImages.put(MediaStore.normalizeImageRef(mediaDir, value, label = "Hình minh họa thứ ${i + 1}"))
        }
        details.put("images", validImages)
        if (details.optString("image").isEmpty() && validImages.length() > 0) {
            details.put("image", validImages.getString(0))
        }
    }
    val rawLang = item.optString("language", "vi-VN").trim()
    val language = if (rawLang.equals("zh-CN", ignoreCase = true)) "vi-VN" else rawLang
    require(language in SpeechReader.LANGUAGES) { "Ngôn ngữ đọc/nhận diện phải là Tiếng Việt hoặc Tiếng Anh (để trống = theo hệ thống)" }
    details.put("language", language)
    val enabled = if (!item.has("enabled") || item.optBoolean("enabled", true)) 1 else 0
    val createdAt = item.optLong("createdAt", System.currentTimeMillis())
    writableDatabase.insertWithOnConflict("questions", null, ContentValues().apply {
        put("id", id); put("subject", item.optString("subject", "Kiến thức chung"))
        put("level", item.optString("level", "")); put("difficulty", difficulty)
        put("stem", stem); put("options", options.toString()); put("answer", if (type == "text" || type == "subjective") 0 else indices.getInt(0))
        put("tip", item.optString("tip")); put("enabled", enabled); put("created_at", createdAt)
        put("details", details.toString())
        put("bank", bank); put("type", type)
    }, SQLiteDatabase.CONFLICT_REPLACE)
    if (!writableDatabase.inTransaction()) MdnsDiscovery.refreshRegistration()
    return id
}

/** 题干去重用的归一化：忽略空白、常见标点和大小写，避免同一道题反复导入 */
private fun stemKey(stem: String): String =
    stem.lowercase().replace(Regex("[\\s，。？?！!、；;：:（）()\"'“”‘’《》<>]"), "")

/** 批量导入去重键：纯听力题结合 `listen` 文本生成复合键，防止多道「听录音作答」互相静默吞掉。 */
internal fun questionDedupKey(rawStem: String, rawListen: String = ""): String {
    val listen = rawListen.trim()
    val stem = rawStem.trim().ifEmpty { if (listen.isNotEmpty()) "Nghe âm thanh và trả lời" else "" }
    val sk = stemKey(stem)
    val lk = stemKey(listen)
    return if (lk.isNotEmpty()) "$sk|$lk" else sk
}

internal fun LocalStore.importQuestionsImpl(items: JSONArray, skipDuplicates: Boolean): JSONObject {
    require(items.length() in 1..50000) { "Mỗi lần nhập từ 1–50000 câu hỏi" }
    val db = writableDatabase
    val ids = HashSet<String>()
    val stems = HashSet<String>()
    if (skipDuplicates) {
        db.rawQuery("SELECT id, stem, details FROM questions", null).use { cursor ->
            while (cursor.moveToNext()) {
                ids.add(cursor.getString(0))
                val details = cursor.getString(2)
                val listen = if (details != null && details.contains("listen")) {
                    try { JSONObject(details).optString("listen") } catch (_: Exception) { "" }
                } else ""
                val key = questionDedupKey(cursor.getString(1) ?: "", listen)
                if (key.isNotEmpty()) stems.add(key)
            }
        }
    }
    var added = 0
    db.beginTransaction()
    try {
        for (i in 0 until items.length()) {
            val item = items.optJSONObject(i) ?: throw IllegalArgumentException("Câu thứ ${i + 1}: không phải đối tượng câu hỏi hợp lệ")
            if (skipDuplicates) {
                val id = item.optString("id")
                val key = questionDedupKey(item.optString("q"), item.optString("listen"))
                val replaces = id.isNotEmpty() && id in ids
                if (!replaces && key.isNotEmpty() && !stems.add(key)) continue
                if (id.isNotEmpty()) ids.add(id)
            }
            try { upsertQuestion(item) } catch (e: IllegalArgumentException) {
                throw IllegalArgumentException("Câu thứ ${i + 1}: ${e.message}")
            }
            added++
        }
        db.setTransactionSuccessful()
    } finally { db.endTransaction() }
    if (!db.inTransaction()) MdnsDiscovery.refreshRegistration()
    return JSONObject().put("added", added).put("skipped", items.length() - added)
}

internal fun LocalStore.clearQuestionsImpl(): Int {
    val db = writableDatabase
    val deleted: Int
    db.beginTransaction()
    try {
        deleted = db.delete("questions", null, null)
        db.delete("question_progress", null, null)
        db.delete("question_stats", null, null)
        db.setTransactionSuccessful()
    } finally { db.endTransaction() }
    if (!db.inTransaction()) {
        pruneMedia()
        MdnsDiscovery.refreshRegistration()
    }
    return deleted
}

internal fun LocalStore.deleteQuestionsImpl(ids: List<String>): Int {
    if (ids.isEmpty()) return 0
    val db = writableDatabase
    var count = 0
    db.beginTransaction()
    try {
        ids.forEach {
            count += db.delete("questions", "id=?", arrayOf(it))
            db.delete("question_progress", "qid=?", arrayOf(it))
            db.delete("question_stats", "qid=?", arrayOf(it))
        }
        db.setTransactionSuccessful()
    } finally { db.endTransaction() }
    if (!db.inTransaction()) {
        pruneMedia()
        MdnsDiscovery.refreshRegistration()
    }
    return count
}

internal fun LocalStore.setEnabledImpl(ids: List<String>, enabled: Boolean): Int {
    val db = writableDatabase; var count = 0
    db.beginTransaction()
    try {
        ids.forEach { id ->
            count += db.update("questions", ContentValues().apply { put("enabled", if (enabled) 1 else 0) }, "id=?", arrayOf(id))
        }
        db.setTransactionSuccessful()
    } finally { db.endTransaction() }
    if (count > 0 && !db.inTransaction()) MdnsDiscovery.refreshRegistration()
    return count
}

internal fun LocalStore.saveReviewImpl(value: JSONObject) {
    writableDatabase.insertWithOnConflict("reviews", null, ContentValues().apply {
        put("id", value.getString("id")); put("nonce", value.getJSONObject("input").getString("nonce"))
        put("state", value.optString("state", "pending")); put("payload", value.toString()); put("ts", value.getLong("ts"))
    }, SQLiteDatabase.CONFLICT_REPLACE)
}

internal fun LocalStore.noteReviewImpl(value: JSONObject) {
    writableDatabase.update("reviews", ContentValues().apply { put("payload", value.toString()) },
        "id=? AND state='pending'", arrayOf(value.getString("id")))
}

internal fun LocalStore.reviewImpl(id: String): JSONObject? =
    readableDatabase.rawQuery("SELECT payload FROM reviews WHERE id=?", arrayOf(id)).use {
        if (it.moveToFirst()) JSONObject(it.getString(0)) else null
    }

internal fun LocalStore.reviewsImpl(state: String, child: String?): JSONArray {
    val out = JSONArray()
    val filter = if (state == "all") "" else "WHERE state=?"
    readableDatabase.rawQuery("SELECT payload FROM reviews $filter ORDER BY ts DESC LIMIT 200", if (state == "all") null else arrayOf(state)).use {
        while (it.moveToNext()) {
            val obj = JSONObject(it.getString(0))
            if (child == null || obj.optString("child", LocalStore.DEFAULT_CHILD) == child) out.put(obj)
        }
    }
    return out
}
