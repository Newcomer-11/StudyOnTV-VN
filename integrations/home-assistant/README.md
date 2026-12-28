# StudyOnTV — Home Assistant Integration

Custom Home Assistant component for StudyOnTV (supports **Vietnamese (`vi`)** and **English (`en`)**).

## Setup

1. Open StudyOnTV Parent Console → **Settings → Integrations**, enable the integration API, and generate an Integration Token.
2. Copy `custom_components/studyontv` into your Home Assistant `config/custom_components/studyontv` directory and restart Home Assistant.
3. Go to **Settings → Devices & Services → Add Integration → StudyOnTV**.
4. Enter your device URL (`http://<device-ip>:8099`) and token.

## Entities

- **Sensors**: Remaining screen time, minutes watched today, questions answered & correct today.
- **Binary Sensor**: Gate lock status.
- **Buttons**: Temporary unlock, lock immediately, refresh status.
