# StudyOnTV — LLM & Agent Reference

StudyOnTV is a local-first Android TV, tablet, and phone learning gate. Kids answer quizzes or spaced-repetition flashcards to earn screen time.

## Key Directories

- `parent-ui/` — React + TypeScript parent management console
- `app/web/` — ES5 WebView kid learning UI (quiz, flashcards, lock screen)
- `app/native/` — Kotlin Android app (`:app`, `:runtime`, `:parent`, `:parent-runtime`, `:legacy`)
- `data/` — Built-in Vietnamese & English question banks and holiday calendars
- `integrations/` — Home Assistant, n8n, Apple Shortcuts, and Telegram integrations

## Verification Commands

- Web & Guards: `cd parent-ui && npm test && npm run build`
- Android Tests: `cd app/native && ./gradlew testTvDebugUnitTest testMobileDebugUnitTest :parent:testDebugUnitTest`
- Android APKs: `cd app/native && ./gradlew assembleTvDebug assembleMobileDebug :parent:assembleDebug`
