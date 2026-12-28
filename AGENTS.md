# Repository Guidelines (StudyOnTV)

## Architecture

- `parent-ui/`: React + TypeScript + Vite + shadcn/ui parent console (compiled to `admin/` and bundled into Android assets).
- `app/web/`: Kid study UI (vanilla **ES5** + CSS for Android 5.0+ WebView compatibility; zero build step).
- `app/native/`: Kotlin Android modules (`:app` TV/Mobile flavors, `:runtime`, `:parent`, `:parent-runtime`, `:legacy`), zero third-party runtime dependencies.
- `data/`: Seed question bank (`seed.json`), sample banks (`banks/*.json`), and holiday calendar (`holidays/2026.json`).
- Supported languages: **Vietnamese (`vi`, default)** and **English (`en`)** only.

## Hard Guardrails (`cd parent-ui && npm test`)

1. `app/web/assets/js/*.js` (non-vendor) must stay strict ES5 (`acorn` verified) and <= 400 code lines.
2. `parent-ui/src/*.ts` <= 300 code lines; `*.tsx` <= 400 code lines; no bare `crypto.randomUUID()` or hardcoded hex colors.
3. `:app` and `:parent` Kotlin source files <= 450 code lines; no Android API 24+ functional collection methods (`computeIfAbsent`, `removeIf`, etc.).
4. `:parent` `AndroidManifest.xml` permissions are strictly limited to `INTERNET`, `ACCESS_NETWORK_STATE`, and `REQUEST_INSTALL_PACKAGES`.
5. `:runtime` and `:parent-runtime` KV keys must start with `rt_`.
6. Four-surface i18n (`parent-ui`, `app/web`, `:app`, `:parent`) must stay 100% key-aligned across `vi` and `en` (`parent-ui/i18n-guard.mjs`).
7. Never commit generated outputs (`admin/`, `app/native/app/src/main/assets/`, `*.apk`, `local.properties`).
