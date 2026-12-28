package com.studyontv.tv

import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

/**
 * Per-child persistent Star Wallet ledger (local-first, stored in LocalStore KV).
 * Kids earn stars from passing quiz rounds or parent awards, and redeem stars
 * for TV watch minutes (respecting daily quota) or parent-logged real-world rewards.
 */
object StarLedger {
    const val KV_KEY = "stars_ledger"
    const val SCHEMA_VERSION = 1
    const val MAX_BALANCE = 999_999
    const val MAX_SINGLE_AMOUNT = 999
    const val MAX_ENTRIES = 500
    const val MAX_QUICK_PROJECTS = 20
    const val MAX_REQUEST_IDS = 50
    const val MAX_TITLE_CHARS = 60
    const val MAX_NOTE_CHARS = 200

    private val lock = Any()

    private fun defaultQuickProjects(): JSONArray = JSONArray()
        .put(JSONObject().put("id", "sp_read").put("name", "Đọc sách 20 phút").put("defaultStars", 2).put("direction", "income"))
        .put(JSONObject().put("id", "sp_chore").put("name", "Dọn dẹp góc học tập").put("defaultStars", 1).put("direction", "income"))
        .put(JSONObject().put("id", "sp_homework").put("name", "Hoàn thành bài tập về nhà").put("defaultStars", 3).put("direction", "income"))
        .put(JSONObject().put("id", "sp_toy").put("name", "Đổi quà / đồ chơi nhỏ").put("defaultStars", 10).put("direction", "expense"))

    internal fun emptyDoc(): JSONObject = JSONObject()
        .put("schemaVersion", SCHEMA_VERSION)
        .put("balance", 0)
        .put("updatedAt", 0L)
        .put("entries", JSONArray())
        .put("quickProjects", defaultQuickProjects())
        .put("recentRequestIds", JSONArray())

    fun read(store: LocalStore): JSONObject = synchronized(lock) {
        val raw = store.get(KV_KEY, "")
        parseDoc(raw)
    }

    internal fun parseDoc(raw: String): JSONObject {
        if (raw.isBlank()) return emptyDoc()
        return try {
            val obj = JSONObject(raw)
            val balance = obj.optInt("balance", 0).coerceIn(0, MAX_BALANCE)
            val entries = obj.optJSONArray("entries") ?: JSONArray()
            val projects = if (obj.has("quickProjects") && !obj.isNull("quickProjects")) {
                obj.optJSONArray("quickProjects") ?: JSONArray()
            } else {
                defaultQuickProjects()
            }
            val reqIds = obj.optJSONArray("recentRequestIds") ?: JSONArray()
            JSONObject()
                .put("schemaVersion", SCHEMA_VERSION)
                .put("balance", balance)
                .put("updatedAt", obj.optLong("updatedAt", 0L).coerceAtLeast(0L))
                .put("entries", entries)
                .put("quickProjects", projects)
                .put("recentRequestIds", reqIds)
        } catch (_: Exception) {
            emptyDoc()
        }
    }

    private fun save(store: LocalStore, doc: JSONObject) {
        store.set(KV_KEY, doc.toString())
    }

    private fun hasRequestId(doc: JSONObject, requestId: String): Boolean {
        if (requestId.isBlank()) return false
        val arr = doc.optJSONArray("recentRequestIds") ?: return false
        for (i in 0 until arr.length()) {
            if (arr.optString(i) == requestId) return true
        }
        return false
    }

    private fun appendRequestId(doc: JSONObject, requestId: String) {
        if (requestId.isBlank()) return
        val old = doc.optJSONArray("recentRequestIds") ?: JSONArray()
        val list = ArrayList<String>(old.length() + 1)
        for (i in 0 until old.length()) {
            val v = old.optString(i)
            if (v.isNotBlank()) list.add(v)
        }
        list.add(requestId)
        val trimmed = if (list.size > MAX_REQUEST_IDS) list.subList(list.size - MAX_REQUEST_IDS, list.size) else list
        val next = JSONArray()
        for (id in trimmed) next.put(id)
        doc.put("recentRequestIds", next)
    }

    private fun appendEntry(doc: JSONObject, entry: JSONObject) {
        val old = doc.optJSONArray("entries") ?: JSONArray()
        val next = JSONArray()
        val start = if (old.length() >= MAX_ENTRIES) old.length() - MAX_ENTRIES + 1 else 0
        for (i in start until old.length()) next.put(old.getJSONObject(i))
        next.put(entry)
        doc.put("entries", next)
    }

    private fun upsertQuickProject(doc: JSONObject, name: String, defaultStars: Int, direction: String) {
        val arr = doc.optJSONArray("quickProjects") ?: JSONArray()
        val cleanName = name.trim().take(MAX_TITLE_CHARS)
        if (cleanName.isEmpty()) return
        for (i in 0 until arr.length()) {
            val item = arr.optJSONObject(i) ?: continue
            if (item.optString("name") == cleanName && item.optString("direction", "income") == direction) {
                item.put("defaultStars", defaultStars.coerceIn(1, MAX_SINGLE_AMOUNT))
                return
            }
        }
        require(arr.length() < MAX_QUICK_PROJECTS) { "Tối đa $MAX_QUICK_PROJECTS mục thưởng/đổi nhanh" }
        arr.put(
            JSONObject()
                .put("id", "sp_" + UUID.randomUUID().toString().replace("-", "").take(12))
                .put("name", cleanName)
                .put("defaultStars", defaultStars.coerceIn(1, MAX_SINGLE_AMOUNT))
                .put("direction", direction)
        )
        doc.put("quickProjects", arr)
    }

    private fun cleanTitle(raw: String): String {
        val cleaned = raw.replace('\n', ' ').replace('\r', ' ').trim()
        require(cleaned.isNotEmpty() && cleaned.length <= MAX_TITLE_CHARS) {
            "Tên giao dịch phải từ 1–$MAX_TITLE_CHARS ký tự"
        }
        return cleaned
    }

    private fun cleanNote(raw: String?): String {
        val cleaned = raw.orEmpty().trim()
        require(cleaned.length <= MAX_NOTE_CHARS) { "Ghi chú tối đa $MAX_NOTE_CHARS ký tự" }
        return cleaned
    }

    internal fun applyCredit(
        doc: JSONObject,
        stars: Int,
        title: String,
        note: String = "",
        source: String = "parent",
        saveQuickProject: Boolean = false,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        require(stars in 1..MAX_SINGLE_AMOUNT) { "Số sao thưởng phải từ 1–$MAX_SINGLE_AMOUNT" }
        val cleanT = cleanTitle(title)
        val cleanN = cleanNote(note)
        if (hasRequestId(doc, requestId)) return false
        val balance = doc.optInt("balance", 0)
        require(balance + stars <= MAX_BALANCE) { "Số dư sao vượt mức tối đa ($MAX_BALANCE)" }
        val entry = JSONObject()
            .put("id", "se_" + UUID.randomUUID().toString().replace("-", "").take(16))
            .put("kind", "credit")
            .put("stars", stars)
            .put("title", cleanT)
            .put("note", cleanN)
            .put("source", source)
            .put("status", "committed")
            .put("createdAt", nowMs)
        doc.put("balance", balance + stars).put("updatedAt", nowMs)
        appendEntry(doc, entry)
        appendRequestId(doc, requestId)
        if (saveQuickProject) upsertQuickProject(doc, cleanT, stars, "income")
        return true
    }

    fun credit(
        store: LocalStore,
        stars: Int,
        title: String,
        note: String = "",
        source: String = "parent",
        saveQuickProject: Boolean = false,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): JSONObject = synchronized(lock) {
        val doc = parseDoc(store.get(KV_KEY, ""))
        if (!applyCredit(doc, stars, title, note, source, saveQuickProject, requestId, nowMs)) return@synchronized doc
        save(store, doc)
        store.logEvent("star_credit", JSONObject().put("stars", stars).put("title", title.trim()).put("source", source))
        doc
    }

    internal fun applyExpense(
        doc: JSONObject,
        stars: Int,
        title: String,
        note: String = "",
        saveQuickProject: Boolean = false,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        require(stars in 1..MAX_SINGLE_AMOUNT) { "Số sao đổi phải từ 1–$MAX_SINGLE_AMOUNT" }
        val cleanT = cleanTitle(title)
        val cleanN = cleanNote(note)
        if (hasRequestId(doc, requestId)) return false
        val balance = doc.optInt("balance", 0)
        require(balance >= stars) { "Số dư sao không đủ (hiện có $balance sao)" }
        val entry = JSONObject()
            .put("id", "se_" + UUID.randomUUID().toString().replace("-", "").take(16))
            .put("kind", "expense")
            .put("stars", -stars)
            .put("title", cleanT)
            .put("note", cleanN)
            .put("source", "manual")
            .put("status", "committed")
            .put("createdAt", nowMs)
        doc.put("balance", balance - stars).put("updatedAt", nowMs)
        appendEntry(doc, entry)
        appendRequestId(doc, requestId)
        if (saveQuickProject) upsertQuickProject(doc, cleanT, stars, "expense")
        return true
    }

    fun recordManualExpense(
        store: LocalStore,
        stars: Int,
        title: String,
        note: String = "",
        saveQuickProject: Boolean = false,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): JSONObject = synchronized(lock) {
        val doc = parseDoc(store.get(KV_KEY, ""))
        if (!applyExpense(doc, stars, title, note, saveQuickProject, requestId, nowMs)) return@synchronized doc
        save(store, doc)
        store.logEvent("star_expense", JSONObject().put("stars", stars).put("title", title.trim()))
        doc
    }

    internal fun applyWatchExchange(
        doc: JSONObject,
        stars: Int,
        minutes: Int,
        minutesPerStar: Int,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): Boolean {
        require(stars in 1..MAX_SINGLE_AMOUNT) { "Số sao đổi phải từ 1–$MAX_SINGLE_AMOUNT" }
        require(minutes > 0) { "Số phút quy đổi phải lớn hơn 0" }
        if (hasRequestId(doc, requestId)) return false
        val balance = doc.optInt("balance", 0)
        require(balance >= stars) { "Số dư sao không đủ (hiện có $balance sao)" }
        val entry = JSONObject()
            .put("id", "se_" + UUID.randomUUID().toString().replace("-", "").take(16))
            .put("kind", "exchange")
            .put("stars", -stars)
            .put("minutes", minutes)
            .put("minutesPerStar", minutesPerStar)
            .put("title", "Đổi $minutes phút xem")
            .put("note", "")
            .put("source", "watch")
            .put("status", "committed")
            .put("createdAt", nowMs)
        doc.put("balance", balance - stars).put("updatedAt", nowMs)
        appendEntry(doc, entry)
        appendRequestId(doc, requestId)
        return true
    }

    fun recordWatchExchange(
        store: LocalStore,
        stars: Int,
        minutes: Int,
        minutesPerStar: Int,
        requestId: String = "",
        nowMs: Long = System.currentTimeMillis()
    ): JSONObject = synchronized(lock) {
        val doc = parseDoc(store.get(KV_KEY, ""))
        if (!applyWatchExchange(doc, stars, minutes, minutesPerStar, requestId, nowMs)) return@synchronized doc
        save(store, doc)
        store.logEvent("star_exchange", JSONObject().put("stars", stars).put("minutes", minutes))
        doc
    }

    internal fun applyVoid(
        doc: JSONObject,
        entryId: String,
        nowMs: Long = System.currentTimeMillis()
    ): Int {
        val entries = doc.optJSONArray("entries") ?: JSONArray()
        var target: JSONObject? = null
        for (i in 0 until entries.length()) {
            val item = entries.optJSONObject(i) ?: continue
            if (item.optString("id") == entryId) {
                target = item
                break
            }
        }
        val row = target ?: throw IllegalArgumentException("Không tìm thấy giao dịch sao")
        if (row.optString("status") == "void") return 0
        val kind = row.optString("kind")
        require(kind == "credit" || kind == "expense") { "Không thể hoàn tác giao dịch đổi thời gian xem" }
        val delta = row.optInt("stars", 0)
        val balance = doc.optInt("balance", 0)
        val nextBalance = balance - delta
        require(nextBalance in 0..MAX_BALANCE) { "Số dư hiện tại không đủ để hoàn tác giao dịch này" }
        row.put("status", "void")
        doc.put("balance", nextBalance).put("updatedAt", nowMs)
        return -delta
    }

    fun voidEntry(
        store: LocalStore,
        entryId: String,
        nowMs: Long = System.currentTimeMillis()
    ): JSONObject = synchronized(lock) {
        val doc = parseDoc(store.get(KV_KEY, ""))
        val delta = applyVoid(doc, entryId, nowMs)
        if (delta == 0) return@synchronized doc
        save(store, doc)
        store.logEvent("star_void", JSONObject().put("entryId", entryId).put("delta", delta))
        doc
    }

    fun deleteQuickProject(store: LocalStore, projectId: String): JSONObject = synchronized(lock) {
        val doc = parseDoc(store.get(KV_KEY, ""))
        val old = doc.optJSONArray("quickProjects") ?: JSONArray()
        val next = JSONArray()
        var found = false
        for (i in 0 until old.length()) {
            val item = old.optJSONObject(i) ?: continue
            if (item.optString("id") == projectId) found = true else next.put(item)
        }
        require(found) { "Không tìm thấy mục nhanh" }
        doc.put("quickProjects", next).put("updatedAt", System.currentTimeMillis())
        save(store, doc)
        doc
    }
}
