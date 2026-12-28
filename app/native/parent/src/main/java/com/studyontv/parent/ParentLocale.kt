package com.studyontv.parent

import android.content.Context
import android.content.res.Configuration
import android.content.res.Resources
import android.os.Build
import java.util.Locale

/**
 * Parent companion app i18n runtime (Vietnamese & English only).
 */
object ParentLocale {
    private const val PREF_FILE = "sotv_parent_prefs"
    private const val KEY_LANGUAGE = "language"
    const val SYSTEM = "system"

    data class Option(val code: String, val nativeLabel: String)

    val OPTIONS = listOf(
        Option("vi", "Tiếng Việt"),
        Option("en", "English")
    )

    val SUPPORTED = OPTIONS.map { it.code }

    fun getSetting(context: Context): String {
        val raw = context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE).getString(KEY_LANGUAGE, "vi")
        return normalizeSetting(raw)
    }

    fun setSetting(context: Context, value: String) {
        context.getSharedPreferences(PREF_FILE, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_LANGUAGE, normalizeSetting(value))
            .apply()
    }

    fun normalizeSetting(raw: String?): String {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty() || trimmed.equals(SYSTEM, ignoreCase = true)) return SYSTEM
        return matchSupported(trimmed) ?: SYSTEM
    }

    fun matchSupported(tag: String?): String? {
        if (tag.isNullOrBlank()) return null
        val normalized = tag.trim().replace('_', '-')
        SUPPORTED.firstOrNull { it.equals(normalized, ignoreCase = true) }?.let { return it }
        val lang = normalized.lowercase(Locale.ROOT).split('-').firstOrNull().orEmpty()
        return SUPPORTED.firstOrNull { it.equals(lang, ignoreCase = true) }
    }

    fun effectiveCode(context: Context): String {
        val setting = getSetting(context)
        if (setting != SYSTEM) return setting
        val sys = systemLocale()
        val tag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) sys.toLanguageTag() else "${sys.language}-${sys.country}"
        return matchSupported(tag) ?: matchSupported(sys.language) ?: "vi"
    }

    private fun systemLocale(): Locale {
        val cfg = Resources.getSystem().configuration
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            if (!cfg.locales.isEmpty) cfg.locales.get(0) else Locale.getDefault()
        } else {
            @Suppress("DEPRECATION")
            cfg.locale ?: Locale.getDefault()
        }
    }

    fun toJavaLocale(code: String): Locale = Locale(code)

    fun wrap(base: Context): Context {
        val setting = try { getSetting(base) } catch (_: Throwable) { SYSTEM }
        if (setting == SYSTEM) return base
        val target = toJavaLocale(setting)
        Locale.setDefault(target)
        val cfg = Configuration(base.resources.configuration)
        cfg.setLocale(target)
        return base.createConfigurationContext(cfg)
    }
}
