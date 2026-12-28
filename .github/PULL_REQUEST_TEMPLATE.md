## Summary

<!-- Briefly describe the user-facing change -->

## Changes & Motivation

<!-- What changed and why -->

## Verification

- [ ] TV (D-pad / Android TV)
- [ ] Phone / Tablet (touch)
- [ ] Parent console (`parent-ui` web or `:parent` app)
- [ ] `cd parent-ui && npm test` passed
- [ ] Android unit tests passed (when touching `app/native/`)

## Pre-merge Checklist

- [ ] Focused change without build artifacts (`admin/`, `assets/`, `*.apk`)
- [ ] `app/web/` remains strict ES5 with zero extra dependencies
- [ ] Kotlin code keeps zero third-party runtime dependencies
- [ ] Compatible with Local-Only build (`-PlocalOnly=true`)
