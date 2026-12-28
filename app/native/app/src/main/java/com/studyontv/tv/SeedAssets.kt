package com.studyontv.tv

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject





object SeedAssets {
    private fun readSeedJson(context: Context): String {
        val hotRoot = RuntimeManager.activeAssetsDir()
        if (hotRoot != null) {
            val candidate = java.io.File(hotRoot, "questions.json")
            val canonicalRoot = hotRoot.canonicalPath + java.io.File.separator
            if (candidate.isFile && candidate.canonicalPath.startsWith(canonicalRoot)) {
                return candidate.readText(Charsets.UTF_8)
            }
        }
        return context.assets.open("questions.json").use { it.readBytes().toString(Charsets.UTF_8) }
    }

    private const val PACK_MARKER = "seed_pack_tong_hop_tieu_hoc_v2"

    private fun cleanGuillemetsInDb(store: LocalStore) {
        try {
            val db = store.writableDatabase
            db.execSQL(
                "UPDATE questions SET " +
                    "stem = REPLACE(REPLACE(stem, '«', '\"'), '»', '\"'), " +
                    "options = REPLACE(REPLACE(options, '«', '\\\"'), '»', '\\\"'), " +
                    "tip = REPLACE(REPLACE(tip, '«', '\"'), '»', '\"'), " +
                    "details = REPLACE(REPLACE(details, '«', '\\\"'), '»', '\\\"') " +
                    "WHERE stem LIKE '%«%' OR stem LIKE '%»%' OR tip LIKE '%«%' OR tip LIKE '%»%' OR details LIKE '%«%' OR details LIKE '%»%'"
            )
        } catch (_: Exception) { }
    }

    private fun normalizeSeedItem(src: JSONObject): JSONObject {
        val copy = JSONObject(src.toString())
        copy.put("subject", src.optString("subject", "Kiến thức chung"))
        copy.put("level", src.optString("level", src.optString("grade", "Lớp 3")))
        copy.put("difficulty", src.optInt("difficulty", 2).coerceIn(1, 5))
        copy.put("q", src.optString("q", src.optString("stem")))
        copy.put("tip", src.optString("tip", ""))
        if (!copy.has("type")) copy.put("type", "single")
        val type = copy.optString("type", "single")
        if (type != "text" && type != "subjective" && type != "boolean") {
            val opts = src.optJSONArray("a") ?: src.optJSONArray("options")
            if (opts != null) copy.put("a", opts)
        }
        if (type == "single" || type == "boolean") {
            copy.put("k", if (src.has("k")) src.optInt("k") else src.optInt("answerIndex", 0))
        }
        if (!copy.has("language")) copy.put("language", "vi-VN")
        return copy
    }

    fun ensureQuestions(context: Context, store: LocalStore) {
        val existingCount = store.countQuestions()
        val packApplied = store.get(PACK_MARKER, "") == "1"
        if (existingCount > 0 && packApplied) return
        try {
            val raw = readSeedJson(context)
            val arr = JSONArray(raw)
            val normalized = JSONArray()
            for (i in 0 until arr.length()) {
                val src = arr.getJSONObject(i)
                if (existingCount == 0 || src.optString("bank") == "Tong_hop_tieu_hoc") {
                    normalized.put(normalizeSeedItem(src))
                }
            }
            if (normalized.length() > 0) {
                store.importQuestions(normalized, skipDuplicates = true)
            }
            cleanGuillemetsInDb(store)
            store.set(PACK_MARKER, "1")
        } catch (e: Exception) {
            Diag.warn("Seed", "ensureQuestions failed: ${e.message}")
        }
    }
}
