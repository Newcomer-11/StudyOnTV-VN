# Contributing to StudyOnTV

Thank you for contributing! StudyOnTV is a local-first learning gate for Android TV, tablets, and phones supporting **Vietnamese (`vi`)** and **English (`en`)**.

## Development Setup

```bash
# Parent UI tests, typecheck, and repo guards
cd parent-ui
npm ci
npm test
npm run build

# Android unit tests and debug APKs
cd ../app/native
./gradlew testTvDebugUnitTest testMobileDebugUnitTest :parent:testDebugUnitTest
./gradlew assembleTvDebug assembleMobileDebug :parent:assembleDebug
```

## Guidelines

- Keep all user-facing strings localized in both Vietnamese (`vi`) and English (`en`), with Vietnamese as the default.
- Do not add third-party runtime dependencies to Android Kotlin modules.
- Keep `app/web/assets/js/*.js` strict ES5 for Android 5.0+ WebView compatibility.
- Ensure `cd parent-ui && npm test` and Android unit tests pass before opening a pull request.
