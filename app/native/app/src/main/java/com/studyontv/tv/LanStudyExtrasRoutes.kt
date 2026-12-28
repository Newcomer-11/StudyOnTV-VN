package com.studyontv.tv

import org.json.JSONObject

/** Star Wallet ledger and selectable Study Levels API routes. */
internal fun LanServer.registerStudyExtrasRoutes() {
    router.get("/api/stars") { ctx ->
        val cfg = store.config()
        val doc = StarLedger.read(store)
        val payload = JSONObject(doc.toString())
            .put("starRewardEnabled", cfg.optBoolean("starRewardEnabled", false))
            .put("minutesPerStar", cfg.optInt("minutesPerStar", 5))
            .put("dailyRemainingMinutes", DeviceRuntime.learning.dailyRemainingWatchMinutes())
            .put("dailyLimitEnabled", cfg.optBoolean("dailyLimitEnabled", true))
        json(ctx, 200, payload)
    }
    router.post("/api/stars/exchange") { ctx ->
        val input = JSONObject(ctx.body.ifBlank { "{}" })
        val stars = input.optInt("stars", 0)
        val reqId = input.optString("requestId", "").trim()
        val result = DeviceRuntime.learning.exchangeStarsForWatch(stars, reqId)
        GateService.refreshNow()
        json(ctx, 200, result)
    }
    router.post("/api/stars/credit") { ctx ->
        if (!ctx.parent) return@post json(ctx, 403, err("parent_only"))
        val input = JSONObject(ctx.body)
        val doc = StarLedger.credit(
            store = store,
            stars = input.getInt("stars"),
            title = input.optString("title", ""),
            note = input.optString("note", ""),
            source = "parent",
            saveQuickProject = input.optBoolean("saveQuickProject", false),
            requestId = input.optString("requestId", "").trim()
        )
        json(ctx, 200, JSONObject().put("ok", true).put("ledger", doc))
    }
    router.post("/api/stars/expense") { ctx ->
        if (!ctx.parent) return@post json(ctx, 403, err("parent_only"))
        val input = JSONObject(ctx.body)
        val doc = StarLedger.recordManualExpense(
            store = store,
            stars = input.getInt("stars"),
            title = input.optString("title", ""),
            note = input.optString("note", ""),
            saveQuickProject = input.optBoolean("saveQuickProject", false),
            requestId = input.optString("requestId", "").trim()
        )
        json(ctx, 200, JSONObject().put("ok", true).put("ledger", doc))
    }
    router.post("/api/stars/void") { ctx ->
        if (!ctx.parent) return@post json(ctx, 403, err("parent_only"))
        val input = JSONObject(ctx.body)
        val doc = StarLedger.voidEntry(store, input.getString("entryId"))
        json(ctx, 200, JSONObject().put("ok", true).put("ledger", doc))
    }
    router.prefixDelete("/api/stars/projects/") { ctx ->
        if (!ctx.parent) return@prefixDelete json(ctx, 403, err("parent_only"))
        val id = LanServer.decodePathSegment(ctx.path.removePrefix("/api/stars/projects/"))
        val doc = StarLedger.deleteQuickProject(store, id)
        json(ctx, 200, JSONObject().put("ok", true).put("ledger", doc))
    }
    router.get("/api/levels") { ctx ->
        json(ctx, 200, StudyLevels.summary(store))
    }
    router.put("/api/levels") { ctx ->
        if (!ctx.parent) return@put json(ctx, 403, err("parent_only"))
        val saved = StudyLevels.save(store, JSONObject(ctx.body))
        json(ctx, 200, StudyLevels.summary(store).put("saved", saved))
    }
    router.post("/api/audio/clips") { ctx ->
        val input = JSONObject(ctx.body.ifBlank { "{}" })
        val arr = input.optJSONArray("clips")
        val list = ArrayList<String>()
        if (arr != null) for (i in 0 until arr.length()) arr.optString(i).trim().takeIf { it.isNotEmpty() }?.let { list.add(it) }
        val rate = input.optDouble("rate", 1.0).toFloat()
        ClipAudioPlayer.play(context, list, rate)
        json(ctx, 200, JSONObject().put("ok", true).put("count", list.size))
    }
    router.post("/api/audio/stop") { ctx ->
        ClipAudioPlayer.stop()
        json(ctx, 200, JSONObject().put("ok", true))
    }
}
