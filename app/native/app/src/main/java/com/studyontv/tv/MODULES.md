# `:app` Kotlin Module Overview

- **Storage & Schema**: `LocalStore.kt`, `StoreConfig.kt`, `StoreQuestionQuery.kt`, `StoreQuestionWrite.kt`, `StoreWrongAndExtra.kt`, `StoreBackup.kt`, `StoreRuntimeDocs.kt`
- **Learning & Policy**: `LearningEngine.kt`, `LearningDayPolicy.kt`, `LearningQuizAnswer.kt`, `LearningRoundPicker.kt`, `TimePolicy.kt`, `DeviceClock.kt`
- **Gate & Guard**: `GateService.kt`, `GateMonitorLoop.kt`, `GateScreenState.kt`, `GateOverlay.kt`, `GateActivity.kt`, `WatchAccessibilityService.kt`, `SystemSettingsGuard.kt`, `OverlayAccess.kt`
- **LAN HTTP Server**: `LanServer.kt`, `LanAdminRoutes.kt`, `LanAuth.kt`, `LanDeviceRoutes.kt`, `LanQuizRoutes.kt`, `LanSpeechRoutes.kt`
- **Speech & AI**: `SpeechReader.kt`, `SpeechSettings.kt`, `SpeechAudioPlayer.kt`, `CloudSpeechProviders.kt`, `EdgeTts.kt`, `InlineVoiceInput.kt`, `AiGrading.kt`, `BankAutomation.kt`
- **Updates & Runtime**: `Updater.kt`, `ApkInstaller.kt`, `RuntimeManager.kt`, `RuntimeVerify.kt`, `AppLocale.kt`, `Diag.kt`
