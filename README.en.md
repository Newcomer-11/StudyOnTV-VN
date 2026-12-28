<div align="center">

# StudyOnTV · Learn Before Watching TV, Tablets & Phones

### Open-Source Parental Control, Kids Screen Time Limit & Spaced-Repetition Quiz App

**Learn first. Watch later.** · Works on Android TV, Google TV, Fire TV, Nvidia Shield, Android tablets, and phones—100% local-first with no cloud server required.

[![Repo](https://img.shields.io/badge/GitHub-Newcomer--11%2FStudyOnTV--VN-181717?style=for-the-badge&logo=github)](https://github.com/Newcomer-11/StudyOnTV-VN)
[![Platform](https://img.shields.io/badge/Android-5.0%2B-3DDC84?style=for-the-badge&logo=android)](https://github.com/Newcomer-11/StudyOnTV-VN)
[![Languages](https://img.shields.io/badge/Languages-Vietnamese%20%7C%20English-2563EB?style=for-the-badge)](./README.md)
[![License](https://img.shields.io/badge/license-Personal%20Use%20Only-orange?style=for-the-badge)](./LICENSE)

</div>

---

[Tiếng Việt](./README.md) · **English**

---

## Why StudyOnTV?

Turn passive screen time into active learning. **StudyOnTV** is a local-first parental control and kids screen time manager for **Android TV, Google TV, Fire TV, Nvidia Shield, Android tablets, and phones**. Kids complete flashcards or quizzes to earn watch time—when time runs out, the study screen appears automatically.

- **Local-First & Privacy-Ready (Local-Only Edition)**: All question banks, child profiles, study analytics, handwriting submissions, and screen-time schedules stay in a local SQLite database on your device. No central account server, no subscriptions, and a **Local-Only privacy build** (`-PlocalOnly=true`) with zero outbound internet requests.
- **No Self-Hosted Server Needed**: The managed TV or tablet hosts its own lightweight HTTP parent console over your home Wi-Fi (`http://<device-ip>:8099/admin/`).
- **Works Offline**: Bundled KaTeX math rendering, local Text-to-Speech (TTS), and offline quiz/flashcard modes work without internet access.

---

## Installation

Build or download the APK matching each device from [**Newcomer-11/StudyOnTV-VN**](https://github.com/Newcomer-11/StudyOnTV-VN):

- **TV / Streaming Box Edition** (`tv` APK): For Android TV, Google TV, Fire TV, Nvidia Shield, TV boxes, and projectors.
- **Phone / Tablet Edition** (`mobile` APK): For kids' Android tablets and phones (supports touch, voice input, and handwriting).
- **Parent Companion App** (`parent` APK, optional): Install on a parent's Android phone to auto-discover home devices, **wirelessly install APKs and grant TV permissions over Wi-Fi without a USB drive or PC**, and manage rules.
- **iPhone / Desktop Parents**: No app installation needed—scan the QR code on the TV or open `http://<device-ip>:8099/admin/` in any browser.

On first launch, set your admin password and grant only the permissions you need (or start in **Study-Only Mode** with zero lock permissions). To upgrade later, install the new APK directly over the existing version—do not uninstall first, or local data will be lost.

👉 **[Full Installation & TV Wireless ADB Guide → docs/install.md](./docs/install.md)**

---

## Key Features

### Learning, Flashcards & Offline LaTeX Quizzes
- **Five Question Types**: Single choice, multiple choice, true/false, fill-in-the-blank, and open-ended subjective questions.
- **Offline LaTeX Math**: Built-in KaTeX and fonts render fractions, roots, equations, and formulas completely offline.
- **Spaced Repetition Flashcards**: Memorize-first flashcard mode schedules due reviews automatically using a spaced repetition curve across restarts.
- **Persistent Mistake Bank & Extra Practice**: Wrong answers are saved to a Mistake Bank and can automatically queue extra practice questions that persist across days and reboots.
- **Touch, Handwriting, Voice & Remote**: Tablets and phones support touch, system speech-to-text, and an in-app handwriting pad; TVs feature a D-pad remote interface with automatic background media pause/mute.
- **Multi-Child Profiles**: Separate progress, screen-time balances, and optional switch PINs per child.
- **2 Built-in Languages (Vietnamese & English)**: Defaults to Vietnamese across TV, Mobile, Parent App, and Web Console, with instant switching to English in Settings.

### Screen Time Limits & Parental Controls
- **Earn Screen Time by Learning**: Reward minutes per completed round or per 1–5 star difficulty level, capped by daily watch limits and daily round limits.
- **Flexible Weekly Schedules**: Set 30-minute time slots per day, overnight windows, class windows, adult-exempt windows, and holiday schedules. Choose between *lock outside allowed hours* or *supervise only during selected hours*.
- **Anti-Bypass Protections (Optional)**: Block System Settings during controlled hours (temporarily unlockable with the parent password), optional Device Admin uninstall protection, and optional hidden app icon / TV launcher mode.
- **Boot & Background Recovery**: Supports Android boot and quick-boot receivers, Accessibility / Usage Access tracking, and a built-in keep-alive self-check.

### AI Grading, Question Generation & Home Assistant
- **AI & Agent Integration**: Grade subjective/handwritten answers or generate mistake variants using OpenAI-compatible APIs (OpenAI, Gemini, DeepSeek, or local **Ollama / LM Studio** on your LAN), or connect coding agents via the authenticated local REST API.
- **Home Assistant Integration**: Expose remaining screen time and study stats to Home Assistant via the revocable Integration Token API, and trigger temporary unlocks or pauses from your smart home automations.
- **Daily Webhook Reports**: Push daily study summaries (questions answered, accuracy, screen time) to custom JSON webhooks, Gotify, Bark, or Home Assistant.

[Docs Index](./docs/README.md) · [Installation Guide](./docs/install.md) · [Gameplay Guide](./docs/gameplay.md) · [AI & Question Bank API](./docs/ai-api.md) · [Home Assistant Guide](./docs/home-assistant.md) · [Sample Question Bank](./data/banks/open-play.json) · [Question Format](./docs/question-format.md)

---

## Screenshots

<div align="center">
<img src="./docs/screenshots/en/tablet-hub.png" width="780" alt="Study Hub"><br><sub>Study Hub · Memory review, mistake retesting, flashcards, and quiz challenges</sub><br><br>
<img src="./docs/screenshots/en/tablet-quiz.png" width="780" alt="Tablet Quiz with LaTeX and Voice"><br><sub>Tablet Learning · Offline LaTeX formulas, voice input, and text answers</sub><br><br>
<img src="./docs/screenshots/en/tablet-handwriting.png" width="780" alt="Tablet Handwriting Pad"><br><sub>In-App Handwriting · Submit handwritten work for parent, agent, or vision-AI grading</sub><br><br>
<table><tr>
<td align="center"><img src="./docs/screenshots/en/phone-quiz.png" width="280" alt="Phone Quiz"><br><sub>Phone Learning · Shared banks & rules</sub></td>
<td align="center"><img src="./docs/screenshots/en/parent-review.png" width="280" alt="Parent Review & AI Grading"><br><sub>Parent & AI Grading</sub></td>
</tr></table>

<br>

<img src="./docs/screenshots/en/tv-quiz.png" width="780" alt="Android TV Quiz"><br><sub>TV Quiz · D-pad remote navigation with text-to-speech read-aloud</sub>

<br><br>

<img src="./docs/screenshots/en/tv-flashcard.png" width="780" alt="TV Spaced-Repetition Flashcards"><br><sub>Spaced-Repetition Flashcards · Review explanations and schedule next interval by recall</sub>

<br><br>

<table><tr>
<td align="center"><img src="./docs/screenshots/en/parent-home.png" width="220" alt="Parent Home & Quick Unlock"><br><sub>Parent Home · Quick unlock & 7-day log</sub></td>
<td align="center"><img src="./docs/screenshots/en/parent-wrongbook.png" width="220" alt="Mistake Bank"><br><sub>Mistake Bank · Queue extra practice</sub></td>
<td align="center"><img src="./docs/screenshots/en/parent-ai-generate.png" width="220" alt="AI Question Generator"><br><sub>AI Generator · Mistake variants</sub></td>
</tr></table>

<br>

<table><tr>
<td align="center"><img src="./docs/screenshots/en/parent-log.png" width="320" alt="Learning Analytics"><br><sub>Learning Analytics · Memory maturity & subject mastery</sub></td>
</tr></table>

<br>

<img src="./docs/screenshots/en/parent-desktop.png" width="780" alt="Desktop Parent Console"><br><sub>Desktop Parent Console · Rules, question banks, grading, and analytics</sub>

</div>

---

## Architecture & Tech Stack

```
Managed Device App (Android Mobile APK / Android TV APK)
├── Built-in Web UI: Quiz, Flashcards, Lock Screen, Pairing QR (Offline-ready)
├── Embedded HTTP Server: Local LAN on port 8099 (authenticated REST API + /admin/)
└── Local SQLite DB: Child profiles, rules, question banks, analytics, schedules

Parent Console (Any Phone / Tablet / Desktop Browser on LAN, or Parent APK)
└── Connects via QR code or http://<device-ip>:8099/admin/ with admin password
```

| Layer | Technology |
|---|---|
| Android Native | Kotlin, zero third-party runtime dependencies |
| Kid Study Screen | Vanilla ES5 + CSS (compatible with Android 5.0+ WebView) |
| Parent Console | React + TypeScript + shadcn/ui |
| Local Storage | Android SQLite |
| LAN Server | Kotlin `ServerSocket` HTTP/1.1 |

---

## FAQ

**Q: Does StudyOnTV require internet access or a cloud account?**
A: No. Question banks, rules, and study records stay on your device. Only optional features (cloud AI grading/generation, remote JSON banks, or online TTS) make outbound requests—and the **Local-Only build** (`-PlocalOnly=true`) blocks all external network calls at compile/runtime.

**Q: Which devices are supported?**
A: Android 5.0+ TVs, streaming boxes, projectors, tablets, and phones (including Android TV, Google TV, Fire TV, Nvidia Shield, and Android TV boxes).

**Q: Can kids bypass the lock by force-stopping or uninstalling the app?**
A: You can enable Overlay, Usage Access / Accessibility, Auto-Start, System Settings blocking, and optional Device Admin uninstall protection in Parent Settings. Note that manufacturer battery savers vary—test reboot recovery on your specific device.

**Q: How do I migrate data to a new TV or tablet?**
A: Export a full JSON backup in **Settings → Device** on the Parent Console, then restore it on your new device (overwrite or merge).

---

## License

Source available for **personal, non-commercial household use only** under [LICENSE](./LICENSE). Commercial use and redistribution are prohibited. Third-party components retain their respective licenses; see [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
