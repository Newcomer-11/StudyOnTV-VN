# StudyOnTV — Apple Shortcuts

Use Apple Shortcuts on iPhone/iPad to call the StudyOnTV local LAN API (`http://<device-ip>:8099`) with header `X-StudyOnTV-Token: <your-token>`:

- **Check Status**: `GET /api/integration/status`
- **Unlock Temporarily**: `POST /api/integration/unlock` with JSON `{"minutes": 15}`
- **Lock Now**: `POST /api/integration/lock`
