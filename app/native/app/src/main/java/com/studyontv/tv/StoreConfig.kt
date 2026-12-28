package com.studyontv.tv

import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

internal val CONFIG_INT_RANGES = mapOf(
    "dailyMinutes" to 1..480, "weekendDailyMinutes" to 1..480,
    "dailyFreeMinutes" to 0..120, "dailyFreeAfterQuestions" to 0..500,
    "sessionMinutes" to 1..120, "questionsPerRound" to 1..100, "roundsPerDay" to 1..100,
    "wrongThreshold" to 1..100, "extraQuestions" to 1..100,
    "bootFreeMinutes" to 0..120, "bootFreeIntervalMinutes" to 0..1440,
    "restWatchMinutes" to 1..480, "restMinutes" to 1..120,
    "wrongReviewSeconds" to 0..300, "fontScale" to 75..200, "videoMinutes" to 1..30,
    "questionTimeLimitSec" to 0..300, "minUnlockMinutes" to 0..120,
    "maxRoundRewardMinutes" to 0..180, "minutesPerStar" to 1..60
)

// 学习页主色，取值与 app/web 的 study-colors.js 一致；第一项是默认色
internal val LEARNING_COLORS = listOf("green", "teal", "blue", "violet", "clay", "honey", "mono")

// 学习页样式：细线留白、左题右答、彩底白卡、课本、童趣，取值与 study-colors.js 一致；第一项是默认样式
internal val LEARNING_STYLES = listOf("lines", "split", "cards", "book", "playful")

internal val AVATAR_IDS = listOf(
    "cloud", "cat", "dog", "panda", "bunny", "dino", "owl",
    "fox", "koala", "astronaut", "unicorn", "dolphin", "robot"
)

internal fun validateConfigIntField(input: JSONObject, key: String, range: IntRange, message: String = "$key vượt quá phạm vi cho phép"): Int {
    val value = input.getDouble(key)
    require(value.isFinite() && value == value.toInt().toDouble() && value.toInt() in range) { message }
    return value.toInt()
}

internal fun LocalStore.configImpl(child: String): JSONObject {
    // 每次返回全新 JSONObject 副本，防止调用方原地修改返回对象污染缓存
    configCache[child]?.let { return JSONObject(it) }
    val defaults = JSONObject().put("dailyMinutes", 40).put("dailyFreeMinutes", 0)
        .put("dailyFreeAfterQuestions", 0).put("sessionMinutes", 10)
        .put("questionsPerRound", 5).put("roundsPerDay", 3).put("passRatio", 0.6)
        .put("windowStart", "18:30").put("windowEnd", "20:00").put("allDay", true)
        .put("supervisionEnabled", true)
        .put("spacedRepetitionEnabled", false).put("memorizeFirst", false).put("spacedScope", "all")
        // 覆盖优先：没答对过的题先出，保证题库里的题都会被走到一次（家长面板可关）
        .put("coverageFirst", true)
        // 新题优先：一次都没出过的题排在前面（#230，默认关）
        .put("newFirst", false)
        .put("playMode", "round").put("extraEnabled", true).put("shuffleOptions", true)
        .put("showCountdown", true).put("countdownPosition", "top-right")
        .put("wrongThreshold", 3).put("extraQuestions", 2)
        .put("difficultyRewardEnabled", false)
        .put("difficultyRewards", JSONObject().put("1", 1).put("2", 2).put("3", 3).put("4", 4).put("5", 5))
        .put("difficultyPenalties", JSONObject().put("1", 0).put("2", 0).put("3", 0).put("4", 0).put("5", 0))
        .put("questionTimeLimitSec", 0).put("minUnlockMinutes", 0).put("maxRoundRewardMinutes", 0)
        .put("starRewardEnabled", false).put("minutesPerStar", 5)
        .put("praisePhrases", JSONArray()).put("encouragePhrases", JSONArray())
        .put("autoNextSeconds", 0).put("soundEffects", false).put("voiceFeedbackEnabled", true)
        .put("scheduleMode", "allow").put("blockSettingsDuringControl", true).put("theme", if (BuildConfig.FLAVOR == "tv") "dark" else "system")
        .put("learningColor", LEARNING_COLORS.first()).put("learningStyle", LEARNING_STYLES.first())
        .put("avatarId", AVATAR_IDS.first())
        .put("language", Prefs.language(appContext))
        .put("holidayMode", "sunday")
        .put("bootFreeMinutes", 0).put("bootFreeIntervalMinutes", 0)
        .put("dailyLimitEnabled", true).put("roundsLimitEnabled", true)
        .put("weekendDailyEnabled", false).put("weekendDailyMinutes", 60)
        .put("typeMixEnabled", false)
        .put("typeMixWeights", JSONObject().put("single", 5).put("multiple", 2).put("boolean", 1).put("text", 1).put("subjective", 1))
        .put("ext", JSONObject())
        .put("restEnabled", false).put("restWatchMinutes", 40).put("restMinutes", 10)
        .put("wrongReviewSeconds", 0).put("wrongAnswerNext", false).put("fontScale", 100).put("childSelectLevel", false)
        .put("trafficAssistEnabled", false).put("backgroundAnchorEnabled", true)
        .put("forceFullscreenGate", false).put("lockScreenAudioEnabled", false)
        .put("watchWhitelist", JSONArray()).put("allowQuizUnlock", false)
        .put("appAccessMode", AppAccessPolicy.MODE_NONE).put("restrictedApps", JSONArray())
        .put("appDailyLimits", JSONObject())
        .put("learningContent", "quiz").put("educationalVideos", JSONArray()).put("videoMinutes", 1)
        .put("videoPlayOrder", VideoLessons.ORDER_SEQUENCE)
        .put("quizBanks", JSONArray())
        .put("quizSubjects", JSONArray()).put("quizLevels", JSONArray())
        .put("gradeSubjects", JSONObject())
        .put("timePoints", JSONArray()).put("exemptWindows", JSONArray())
        .put("timezone", "")
        .put("version", 1)
    val saved = try { JSONObject(rawGet(scoped("config", child), "{}")) } catch (_: Exception) { JSONObject() }
    val legacySpeech = try { JSONObject(rawGet("speech_settings", "{}")) } catch (_: Exception) { JSONObject() }
    val (resolvedAutoRead, resolvedReadScope) = SpeechSettings.resolveChildReadingPrefs(saved, legacySpeech)
    defaults.put("autoRead", resolvedAutoRead).put("readScope", resolvedReadScope)
    saved.keys().forEach { defaults.put(it, saved.get(it)) }
    defaults.put("autoRead", resolvedAutoRead).put("readScope", resolvedReadScope)
    defaults.put("theme", when (defaults.optString("theme")) { "light", "daylight" -> "light"; "system" -> "system"; "dark", "midnight", "nord", "amber" -> "dark"; else -> if (BuildConfig.FLAVOR == "tv") "dark" else "system" })
    if (defaults.optString("learningColor") !in LEARNING_COLORS) defaults.put("learningColor", LEARNING_COLORS.first())
    if (defaults.optString("learningStyle") !in LEARNING_STYLES) defaults.put("learningStyle", LEARNING_STYLES.first())
    if (defaults.optString("avatarId") !in AVATAR_IDS) defaults.put("avatarId", AVATAR_IDS.first())
    defaults.put("language", AppLocale.normalizeSetting(defaults.optString("language", Prefs.language(appContext))))
    // 历史版本把中文默认鼓励语直接写进了 config：未改动的旧默认归一化为空数组，以便随界面语言自动切换
    for ((key, legacy) in listOf("praisePhrases" to LocalStore.DEFAULT_PRAISE, "encouragePhrases" to LocalStore.DEFAULT_ENCOURAGE)) {
        val arr = defaults.optJSONArray(key)
        if (arr != null && arr.length() == legacy.size && (0 until arr.length()).all { arr.optString(it) == legacy[it] }) {
            defaults.put(key, JSONArray())
        }
    }
    val timePattern = Regex("([01][0-9]|2[0-3]):[0-5][0-9]")
    val validStart = timePattern.matches(defaults.optString("windowStart"))
    val validEnd = timePattern.matches(defaults.optString("windowEnd"))
    if (!validStart) defaults.put("windowStart", "18:30")
    if (!validEnd) defaults.put("windowEnd", "20:00")
    if (!saved.has("allDay") && validStart && validEnd && saved.optString("windowStart") == saved.optString("windowEnd")) defaults.put("allDay", true)
    val migrated = normalizeWeek(saved.optJSONArray("weekSlots"))
        ?: if (saved.has("allDay") || saved.has("windowStart") || saved.has("windowEnd")) {
            val oldDefault = !defaults.optBoolean("allDay") &&
                defaults.optString("windowStart") == "18:30" && defaults.optString("windowEnd") == "20:00"
            if (oldDefault) { defaults.put("allDay", true); fullWeek() }
            else weekFromWindow(defaults.optBoolean("allDay"), defaults.optString("windowStart"), defaults.optString("windowEnd"))
        } else fullWeek()
    defaults.put("weekSlots", migrated)
    if (defaults.optString("holidayMode") !in listOf("sunday", "normal")) {
        defaults.put("holidayMode", "sunday")
    }
    if (defaults.optString("spacedScope") !in listOf("all", "wrong_only")) {
        defaults.put("spacedScope", "all")
    }
    defaults.put("countdownPosition", CountdownOverlay.normalizePosition(defaults.optString("countdownPosition")))
    defaults.put("appAccessMode", AppAccessPolicy.normalizeMode(defaults.optString("appAccessMode")))
    defaults.put("appDailyLimits", AppAccessPolicy.normalizeDailyLimits(defaults.optJSONObject("appDailyLimits"), strict = false))
    defaults.put("gradeSubjects", LocalStore.normalizeGradeSubjects(defaults.optJSONObject("gradeSubjects")))
    val snapshot = defaults.toString()
    configCache[child] = snapshot
    return JSONObject(snapshot)
}

private fun weekFromWindow(allDay: Boolean, start: String, end: String): JSONArray {
    fun minutes(value: String): Int? = try { value.split(":").let { it[0].toInt() * 60 + it[1].toInt() } } catch (_: Exception) { null }
    val from = minutes(start) ?: 18 * 60 + 30
    val to = minutes(end) ?: 20 * 60
    val chars = CharArray(48) { index ->
        val minute = index * 30
        val on = allDay || if (from < to) minute in from until to else minute >= from || minute < to
        if (on) '1' else '0'
    }
    val day = String(chars)
    return JSONArray().apply { repeat(7) { put(day) } }
}

private fun fullWeek(): JSONArray = JSONArray().apply { repeat(7) { put("1".repeat(48)) } }

private fun normalizeWeek(raw: JSONArray?): JSONArray? {
    if (raw == null || raw.length() != 7) return null
    val out = JSONArray()
    for (i in 0 until 7) {
        val day = raw.optString(i)
        if (day.length != 48 || day.any { it != '0' && it != '1' }) return null
        out.put(day)
    }
    return out
}

/**
 * 网课时段 / 大人豁免的校验（Issue #112）。时间精确到分钟，end < start 表示跨午夜。
 * days 用真实星期几：0 = 周一 … 6 = 周日，不受 holidayMode 影响。
 */
private fun normalizeWindows(raw: JSONArray?, counted: Boolean, label: String): JSONArray {
    val out = JSONArray()
    val source = raw ?: return out
    require(source.length() <= 50) { "${label} tối đa 50 mục" }
    val pattern = Regex("([01][0-9]|2[0-3]):[0-5][0-9]")
    for (i in 0 until source.length()) {
        val item = source.optJSONObject(i) ?: throw IllegalArgumentException("Định dạng ${label} không hợp lệ")
        val name = item.optString("name").trim()
        require(name.isNotEmpty() && name.length <= 20) { "Tên ${label} phải dài 1–20 ký tự" }
        val start = item.optString("start")
        val end = item.optString("end")
        require(pattern.matches(start) && pattern.matches(end)) { "${label} cần giờ bắt đầu và kết thúc hợp lệ (đến từng phút)" }
        require(start != end) { "Giờ bắt đầu và kết thúc của ${label} không được trùng nhau" }
        val days = JSONArray()
        val seen = mutableSetOf<Int>()
        val rawDays = item.optJSONArray("days") ?: JSONArray()
        for (d in 0 until rawDays.length()) {
            val day = rawDays.optInt(d, -1)
            require(day in 0..6) { "Thiết lập ngày trong tuần của ${label} không hợp lệ" }
            if (seen.add(day)) days.put(day)
        }
        require(days.length() > 0) { "Vui lòng chọn ngày trong tuần cho ${label}" }
        val clean = JSONObject()
            .put("id", item.optString("id").trim().takeIf { it.isNotEmpty() && it.length <= 64 }
                ?: ((if (counted) "tp_" else "ex_") + UUID.randomUUID()))
            .put("name", name).put("days", days).put("start", start).put("end", end)
        if (counted) {
            val mode = item.optString("mode", "free")
            require(mode in listOf("free", "counted")) { "Chế độ của ${label} phải là tự do hoặc tính vào hạn mức" }
            clean.put("mode", mode)
            if (mode == "counted") {
                val minutes = item.optInt("dailyMinutes", 0)
                require(minutes in 1..480) { "${label} tính vào hạn mức phải từ 1–480 phút" }
                clean.put("dailyMinutes", minutes)
            }
        }
        out.put(clean)
    }
    return out
}

internal fun LocalStore.saveConfigImpl(input: JSONObject): JSONObject {
    val next = config()
    CONFIG_INT_RANGES.forEach { (key, range) ->
        if (input.has(key)) next.put(key, validateConfigIntField(input, key, range))
    }
    val wantsAllDay = if (input.has("allDay")) input.getBoolean("allDay") else next.optBoolean("allDay")
    listOf("windowStart", "windowEnd").forEach { key ->
        if (input.has(key)) {
            val valid = Regex("([01][0-9]|2[0-3]):[0-5][0-9]").matches(input.optString(key))
            require(wantsAllDay || valid) { "Vui lòng nhập giờ bắt đầu và kết thúc hợp lệ" }
            if (valid) next.put(key, input.getString(key))
        }
    }
    if (input.has("timezone")) {
        val zone = input.optString("timezone").trim()
        require(zone in DeviceClock.ZONES) { "Múi giờ không được hỗ trợ" }
        next.put("timezone", zone)
    }
    if (input.has("passRatio")) {
        val ratio = input.getDouble("passRatio")
        require(ratio.isFinite() && ratio > 0 && ratio <= 1) { "Tỷ lệ trả lời đúng phải lớn hơn 0 và không quá 100%" }
        next.put("passRatio", ratio)
    }
    if (input.has("learningContent")) {
        require(input.getString("learningContent") in listOf("quiz", "video", "alternate")) { "Chế độ nội dung học không xác định" }
        next.put("learningContent", input.getString("learningContent"))
    }
    if (input.has("videoPlayOrder")) {
        val order = input.optString("videoPlayOrder").trim()
        require(order in VideoLessons.VALID_ORDERS) { "Thứ tự phát video không xác định" }
        next.put("videoPlayOrder", order)
    }
    if (input.has("educationalVideos")) {
        val urls = input.getJSONArray("educationalVideos")
        require(urls.length() <= 50) { "Tối đa 50 video học tập" }
        for (i in 0 until urls.length()) {
            val url = urls.getString(i)
            require(url.length <= 2048 && (url.startsWith("https://") || url.startsWith("http://"))) { "Vui lòng dùng liên kết video trực tiếp HTTP/HTTPS" }
            if (LocalOnlyGuard.enabled) {
                require(LocalOnlyGuard.isLocalUrl(url)) { "Bản Local-Only chỉ cho phép video học tập cục bộ hoặc trong mạng LAN" }
            }
        }
        next.put("educationalVideos", urls)
    }
    if (input.has("watchWhitelist")) {
        val raw = input.optJSONArray("watchWhitelist") ?: throw IllegalArgumentException("Định dạng danh sách trắng không hợp lệ")
        val clean = JSONArray()
        WatchWhitelist.normalize((0 until raw.length()).map { raw.optString(it) }).forEach { clean.put(it) }
        next.put("watchWhitelist", clean)
    }
    if (input.has("appAccessMode")) {
        val mode = input.optString("appAccessMode").trim()
        require(mode in AppAccessPolicy.VALID_MODES) { "Chế độ giới hạn ứng dụng không xác định" }
        next.put("appAccessMode", mode)
    }
    if (input.has("restrictedApps")) {
        val raw = input.optJSONArray("restrictedApps") ?: throw IllegalArgumentException("Định dạng danh sách giới hạn ứng dụng không hợp lệ")
        val clean = JSONArray()
        WatchWhitelist.normalize((0 until raw.length()).map { raw.optString(it) }).forEach { clean.put(it) }
        next.put("restrictedApps", clean)
    }
    if (input.has("appDailyLimits")) {
        val raw = input.optJSONObject("appDailyLimits") ?: throw IllegalArgumentException("Định dạng giới hạn ứng dụng hằng ngày không hợp lệ")
        next.put("appDailyLimits", AppAccessPolicy.normalizeDailyLimits(raw, strict = true))
    }
    require(next.optString("learningContent", "quiz") == "quiz" || next.getJSONArray("educationalVideos").length() > 0) { "Chế độ học bằng video cần thêm địa chỉ video" }
    if (input.has("playMode")) {
        require(input.getString("playMode") in listOf("round", "streak", "practice", "count")) { "Chế độ chơi không xác định" }
        next.put("playMode", input.getString("playMode"))
    }
    if (input.has("spacedScope")) {
        val scope = input.optString("spacedScope")
        require(scope in listOf("all", "wrong_only")) { "Phạm vi ôn tập không xác định" }
        next.put("spacedScope", scope)
    }
    if (input.has("countdownPosition")) {
        val pos = input.optString("countdownPosition").trim()
        require(pos in CountdownOverlay.VALID_POSITIONS) { "Vị trí hiển thị đếm ngược không xác định" }
        next.put("countdownPosition", pos)
    }
    listOf(
        "supervisionEnabled", "memorizeFirst", "extraEnabled", "coverageFirst", "newFirst",
        "difficultyRewardEnabled", "allDay", "spacedRepetitionEnabled", "blockSettingsDuringControl",
        "shuffleOptions", "showCountdown", "dailyLimitEnabled", "roundsLimitEnabled", "restEnabled",
        "childSelectLevel", "trafficAssistEnabled", "backgroundAnchorEnabled", "forceFullscreenGate",
        "lockScreenAudioEnabled", "wrongFirst", "wrongAnswerNext", "allowQuizUnlock", "autoRead", "soundEffects",
        "weekendDailyEnabled", "typeMixEnabled", "starRewardEnabled", "voiceFeedbackEnabled"
    ).forEach {
        if (input.has(it)) next.put(it, input.getBoolean(it))
    }
    if (input.has("typeMixWeights")) {
        val raw = input.optJSONObject("typeMixWeights") ?: throw IllegalArgumentException("Định dạng tỷ lệ dạng câu hỏi không hợp lệ")
        val clean = JSONObject()
        for (t in listOf("single", "multiple", "boolean", "text", "subjective")) {
            clean.put(t, raw.optInt(t, 0).coerceIn(0, 10))
        }
        next.put("typeMixWeights", clean)
    }
    if (input.has("ext")) {
        val raw = input.optJSONObject("ext") ?: throw IllegalArgumentException("Định dạng cấu hình mở rộng không hợp lệ")
        require(raw.toString().length <= 32_768) { "Dung lượng cấu hình mở rộng vượt giới hạn" }
        next.put("ext", raw)
    }
    if (input.has("readScope")) {
        val scope = input.optString("readScope", "question")
        require(scope in SpeechReader.READ_SCOPES) { "Phạm vi đọc không xác định" }
        next.put("readScope", scope)
    }
    for (key in listOf("praisePhrases", "encouragePhrases")) if (input.has(key)) {
        val raw = input.getJSONArray(key)
        val clean = JSONArray()
        for (i in 0 until raw.length()) raw.optString(i).trim().takeIf { it.isNotEmpty() }?.let {
            require(it.length <= 40) { "Mỗi câu khen ngợi không quá 40 ký tự" }
            clean.put(it)
        }
        require(clean.length() <= 30) { "Tối đa 30 câu khen ngợi" }
        val legacy = if (key == "praisePhrases") LocalStore.DEFAULT_PRAISE else LocalStore.DEFAULT_ENCOURAGE
        val isLegacyDefault = clean.length() == legacy.size && (0 until clean.length()).all { clean.optString(it) == legacy[it] }
        next.put(key, if (clean.length() == 0 || isLegacyDefault) JSONArray() else clean)
    }
    if (input.has("scheduleMode")) {
        require(input.getString("scheduleMode") in listOf("allow", "control")) { "Mục đích khung giờ không xác định" }
        next.put("scheduleMode", input.getString("scheduleMode"))
    }
    for (key in listOf("quizSubjects", "quizLevels", "quizBanks")) if (input.has(key)) {
        val raw = input.optJSONArray(key) ?: JSONArray()
        val clean = JSONArray()
        for (i in 0 until minOf(raw.length(), 50)) raw.optString(i).trim().takeIf { it.isNotEmpty() && it.length <= (if (key.endsWith("Banks")) 64 else 32) }?.let { value ->
            if (!(0 until clean.length()).any { clean.optString(it) == value }) clean.put(value)
        }
        next.put(key, clean)
    }
    if (input.has("gradeSubjects")) {
        next.put("gradeSubjects", LocalStore.normalizeGradeSubjects(input.optJSONObject("gradeSubjects")))
    }
    if (input.has("weekSlots")) {
        val clean = normalizeWeek(input.optJSONArray("weekSlots")) ?: throw IllegalArgumentException("Định dạng khung giờ không hợp lệ")
        next.put("weekSlots", clean)
    }
    if (input.has("timePoints")) next.put("timePoints", normalizeWindows(input.optJSONArray("timePoints"), true, "Khung giờ học trực tuyến"))
    if (input.has("exemptWindows")) next.put("exemptWindows", normalizeWindows(input.optJSONArray("exemptWindows"), false, "Khung giờ miễn kiểm soát"))
    if (input.has("holidayMode")) {
        require(input.getString("holidayMode") in listOf("sunday", "normal")) { "Quy tắc ngày lễ không xác định" }
        next.put("holidayMode", input.getString("holidayMode"))
    }
    if (input.has("theme")) {
        require(input.getString("theme") in listOf("dark", "light", "system")) { "Giao diện phải là Tối, Sáng hoặc Theo hệ thống" }
        next.put("theme", input.getString("theme"))
    }
    if (input.has("learningColor")) {
        require(input.getString("learningColor") in LEARNING_COLORS) { "Màu sắc trang học không xác định" }
        next.put("learningColor", input.getString("learningColor"))
    }
    if (input.has("learningStyle")) {
        require(input.getString("learningStyle") in LEARNING_STYLES) { "Kiểu dáng trang học không xác định" }
        next.put("learningStyle", input.getString("learningStyle"))
    }
    if (input.has("avatarId")) {
        require(input.getString("avatarId") in AVATAR_IDS) { "Ảnh đại diện không xác định" }
        next.put("avatarId", input.getString("avatarId"))
    }
    if (input.has("language")) {
        val rawLang = input.optString("language", AppLocale.SYSTEM).trim()
        require(rawLang.isEmpty() || rawLang.equals(AppLocale.SYSTEM, ignoreCase = true) || AppLocale.matchSupported(rawLang) != null) {
            "Ngôn ngữ giao diện không được hỗ trợ"
        }
        val normalized = AppLocale.normalizeSetting(rawLang)
        next.put("language", normalized)
        Prefs.setLanguage(appContext, normalized)
    }
    if (input.has("autoNextSeconds")) {
        next.put("autoNextSeconds", validateConfigIntField(input, "autoNextSeconds", 0..30, "Tự chuyển câu tiếp theo phải từ 0–30 giây (0 là thủ công)"))
    }
    if (input.has("difficultyRewards")) {
        val rewards = input.getJSONObject("difficultyRewards")
        for (star in 1..5) {
            val minutes = rewards.getDouble(star.toString())
            require(minutes.isFinite() && minutes in 0.1..120.0) { "Thưởng mỗi câu phải từ 0.1–120 phút" }
        }
        next.put("difficultyRewards", rewards)
    }
    if (input.has("difficultyPenalties")) {
        val penalties = input.getJSONObject("difficultyPenalties")
        val cleanPen = JSONObject()
        for (star in 1..5) {
            val minutes = penalties.optDouble(star.toString(), 0.0)
            require(minutes.isFinite() && minutes in 0.0..60.0) { "Mức phạt mỗi câu phải từ 0–60 phút" }
            cleanPen.put(star.toString(), minutes)
        }
        next.put("difficultyPenalties", cleanPen)
    }
    if (input.has("questionTimeLimitSec")) {
        val sec = next.optInt("questionTimeLimitSec", 0)
        require(sec == 0 || sec in 10..300) { "Giới hạn thời gian mỗi câu phải là 0 (tắt) hoặc 10–300 giây" }
    }
    next.put("version", next.optInt("version", 1) + 1)
    val snapshot = next.toString()
    set("config", snapshot)
    configCache[activeChild()] = snapshot
    return JSONObject(snapshot)
}
