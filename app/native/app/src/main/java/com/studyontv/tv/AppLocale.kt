package com.studyontv.tv

import android.content.Context
import android.content.res.Configuration
import android.os.Build
import java.util.Locale

/**
 * Unified i18n runtime (zero third-party dependencies, API 21+):
 * Supports Vietnamese ("vi", default) and English ("en") only.
 */
object AppLocale {
    const val SYSTEM = "system"

    val SUPPORTED = listOf("vi", "en")

    val VALID_SETTINGS = listOf(SYSTEM) + SUPPORTED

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

    fun resolveLocaleCode(setting: String?, systemLocale: Locale = systemLocale()): String {
        val clean = normalizeSetting(setting)
        if (clean != SYSTEM) return clean
        val tag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
            systemLocale.toLanguageTag()
        } else {
            "${systemLocale.language}-${systemLocale.country}"
        }
        return matchSupported(tag) ?: matchSupported(systemLocale.language) ?: "vi"
    }

    fun effectiveCode(context: Context): String = resolveLocaleCode(Prefs.language(context))

    fun systemLocale(): Locale {
        val cfg = android.content.res.Resources.getSystem().configuration
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            if (!cfg.locales.isEmpty) cfg.locales.get(0) else Locale.getDefault()
        } else {
            @Suppress("DEPRECATION")
            cfg.locale ?: Locale.getDefault()
        }
    }

    fun toJavaLocale(code: String): Locale = Locale(code)

    fun wrap(base: Context): Context {
        val setting = try { Prefs.language(base) } catch (_: Throwable) { SYSTEM }
        val clean = normalizeSetting(setting)
        if (clean == SYSTEM) return base
        val target = toJavaLocale(clean)
        Locale.setDefault(target)
        val cfg = Configuration(base.resources.configuration)
        cfg.setLocale(target)
        return base.createConfigurationContext(cfg)
    }
}
