# Building `parent-ui`

`parent-ui` is the React + TypeScript parent console bundled into `admin/` and packaged into the Android APK.

## Commands

```bash
cd parent-ui
npm ci
npm test
npm run build
```

- `npm test` runs TypeScript checks, unit tests, `repo-guard.mjs`, and `i18n-guard.mjs` (`vi` and `en`).
- `npm run build` prepares KaTeX/license assets and emits the production bundle into `../admin/`.
