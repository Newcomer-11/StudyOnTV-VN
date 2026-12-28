# StudyOnTV Watchdog

Lightweight external watchdog scripts for Linux (`systemd`), macOS (`launchd`), Windows (Task Scheduler), OpenWrt, and ESP32 to keep StudyOnTV reachable on TV boxes that aggressively kill background services.

- `linux/studyontv-watchdog.service`: systemd unit
- `macos/install-launchd.sh`: macOS launchd installer
- `windows/install-task.ps1` & `windows/start-watchdog.ps1`: Windows scheduled task
- `openwrt/`: OpenWrt init & UCI config
- `esp32/`: ESP32 watchdog firmware & emulator test
