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

    private const val PACK_MARKER = "seed_pack_tong_hop_tieu_hoc_v3"
    private const val UI_PREFS_MARKER = "pref_bright_autoread_v1"

    private fun ensureBrightAutoReadPrefs(store: LocalStore) {
        if (store.get(UI_PREFS_MARKER, "") == "1") return
        try {
            val patch = JSONObject()
                .put("autoRead", true)
                .put("theme", "light")
                .put("learningColor", "teal")
                .put("learningStyle", "playful")
            val children = store.children()
            for (i in 0 until children.length()) {
                val id = children.optJSONObject(i)?.optString("id").orEmpty()
                if (id.isNotEmpty()) {
                    store.withChild(id) { store.saveConfig(patch) }
                }
            }
            val speech = try { JSONObject(store.get("speech_settings", "{}")) } catch (_: Exception) { JSONObject() }
            speech.put("autoRead", true)
            if (!speech.has("mode") || speech.optString("mode") == "system") speech.put("mode", "auto")
            store.set("speech_settings", speech.toString())
            store.set(UI_PREFS_MARKER, "1")
        } catch (_: Exception) { }
    }

    private fun migrateLegacyData(store: LocalStore, seedItems: JSONArray) {
        try {
            val db = store.writableDatabase
            db.execSQL(
                "UPDATE questions SET " +
                    "stem = REPLACE(REPLACE(stem, '«', '\"'), '»', '\"'), " +
                    "options = REPLACE(REPLACE(options, '«', '\\\"'), '»', '\\\"'), " +
                    "tip = REPLACE(REPLACE(tip, '«', '\"'), '»', '\"'), " +
                    "details = REPLACE(REPLACE(REPLACE(details, '«', '\\\"'), '»', '\\\"'), '\"zh-CN\"', '\"vi-VN\"') " +
                    "WHERE stem LIKE '%«%' OR stem LIKE '%»%' OR tip LIKE '%«%' OR tip LIKE '%»%' OR details LIKE '%«%' OR details LIKE '%»%' OR details LIKE '%zh-CN%'"
            )
            val speechRaw = store.get("speech_settings", "")
            if (speechRaw.contains("zh-", ignoreCase = true)) {
                val obj = JSONObject(speechRaw)
                if (obj.optString("readLanguage").startsWith("zh", ignoreCase = true)) obj.put("readLanguage", "")
                if (obj.optString("edgeVoice").startsWith("zh", ignoreCase = true)) obj.put("edgeVoice", "")
                store.set("speech_settings", obj.toString())
            }
            val mediaByStem = HashMap<String, JSONObject>()
            for (i in 0 until seedItems.length()) {
                val item = seedItems.optJSONObject(i) ?: continue
                val img = item.optString("image").trim()
                val optImgs = item.optJSONArray("optionImages")
                if (img.isNotEmpty() || (optImgs != null && optImgs.length() > 0)) {
                    val stem = item.optString("q", item.optString("stem")).trim()
                    if (stem.isNotEmpty()) mediaByStem[stem] = item
                }
            }
            if (mediaByStem.isNotEmpty()) {
                db.beginTransaction()
                try {
                    db.rawQuery("SELECT id, stem, details FROM questions", null).use { c ->
                        while (c.moveToNext()) {
                            val id = c.getString(0) ?: continue
                            val stem = c.getString(1)?.trim() ?: continue
                            val seed = mediaByStem[stem] ?: continue
                            val details = try { JSONObject(c.getString(2) ?: "{}") } catch (_: Exception) { continue }
                            var changed = false
                            if (details.optString("image").isBlank() && seed.optString("image").isNotBlank()) {
                                details.put("image", seed.optString("image"))
                                changed = true
                            }
                            if (details.optJSONArray("optionImages") == null && seed.optJSONArray("optionImages") != null) {
                                details.put("optionImages", seed.optJSONArray("optionImages"))
                                changed = true
                            }
                            if (changed) {
                                db.execSQL("UPDATE questions SET details=? WHERE id=?", arrayOf(details.toString(), id))
                            }
                        }
                    }
                    db.setTransactionSuccessful()
                } finally { db.endTransaction() }
            }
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
        ensureBrightAutoReadPrefs(store)
        val existingCount = store.countQuestions()
        val packApplied = store.get(PACK_MARKER, "") == "1"
        if (existingCount > 0 && packApplied) return
        try {
            val raw = readSeedJson(context)
            val arr = JSONArray(raw)
            val normalized = JSONArray()
            for (i in 0 until arr.length()) {
                normalized.put(normalizeSeedItem(arr.getJSONObject(i)))
            }
            if (normalized.length() > 0) {
                store.importQuestions(normalized, skipDuplicates = true)
            }
            migrateLegacyData(store, arr)
            store.set(PACK_MARKER, "1")
        } catch (e: Exception) {
            Diag.warn("Seed", "ensureQuestions failed: ${e.message}")
        }
    }
}
