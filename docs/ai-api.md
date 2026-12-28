# API Ngân hàng đề & Chấm bài AI

## 1. Máy chủ cục bộ trên mạng LAN

Thiết bị của bé chạy máy chủ HTTP nội bộ tại cổng `8099`:

```text
http://<IP-thiết-bị>:8099
```

- Bảng điều khiển phụ huynh: `http://<IP-thiết-bị>:8099/admin/`
- API quản trị yêu cầu xác thực bằng phiên đăng nhập quản trị hoặc **Integration Token** (tạo trong *Cài đặt → Tích hợp*).

## 2. Một số endpoint chính

| Method | Đường dẫn | Mô tả |
|---|---|---|
| `GET` | `/api/admin/state` | Lấy trạng thái thiết bị, hồ sơ bé và thời gian còn lại |
| `GET` | `/api/admin/banks` | Liệt kê danh sách ngân hàng câu hỏi |
| `POST` | `/api/admin/questions` | Thêm câu hỏi mới vào ngân hàng đề |
| `GET` | `/api/admin/reviews` | Lấy danh sách bài tự luận / viết tay chờ chấm |
| `POST` | `/api/admin/reviews/{id}/grade` | Gửi kết quả chấm điểm và nhận xét |

## 3. Cấu hình chấm bài & tạo đề bằng AI

Trong bảng điều khiển phụ huynh, vào **Cài đặt → AI** để cấu hình bất kỳ endpoint nào tương thích chuẩn OpenAI Chat Completions:

- Dịch vụ đám mây: OpenAI, Google Gemini (OpenAI-compatible), DeepSeek, OpenRouter...
- Chạy cục bộ không cần internet: **Ollama** (`http://<IP-máy-tính>:11434/v1`) hoặc **LM Studio** (`http://<IP-máy-tính>:1234/v1`).
