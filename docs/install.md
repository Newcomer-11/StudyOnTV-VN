# Hướng dẫn cài đặt StudyOnTV

## 1. Chọn đúng gói APK

| Phiên bản | Thiết bị sử dụng | Ghi chú |
|---|---|---|
| `app-tv-debug.apk` (`tv`) | Android TV, Google TV, TV Box, máy chiếu thông minh | Giao diện điều khiển D-pad, tự tạm dừng & tắt tiếng nền khi hiện màn hình học |
| `app-mobile-debug.apk` (`mobile`) | Điện thoại, máy tính bảng Android của bé | Hỗ trợ cảm ứng, bàn phím, nhập giọng nói và viết tay |
| `parent-debug.apk` (`parent`) | Điện thoại Android của phụ huynh (tùy chọn) | Tự dò thiết bị trong mạng LAN, cài đặt APK và cấp quyền ADB không dây cho TV |

> Phụ huynh dùng iPhone hoặc máy tính không cần cài app; chỉ cần mở `http://<IP-thiết-bị>:8099/admin/` trên trình duyệt cùng Wi-Fi.

## 2. Cài đặt trên điện thoại / máy tính bảng của bé

1. Chép file `app-mobile-*.apk` vào máy và nhấn cài đặt (cho phép cài từ nguồn không xác định nếu Android hỏi).
2. Mở **StudyOnTV** lần đầu, đặt mật khẩu quản trị cho phụ huynh.
3. Cấp các quyền cần thiết theo hướng dẫn trên màn hình:
   - **Hiển thị trên ứng dụng khác (Overlay)** để hiển thị màn hình học khi hết giờ.
   - **Quyền truy cập sử dụng (Usage Access)** hoặc **Trợ năng (Accessibility)** để theo dõi thời gian xem.
   - **Tắt tối ưu pin / Cho phép tự khởi chạy** để ứng dụng không bị hệ thống đóng nền.

## 3. Cài đặt trên Android TV / Google TV

### Cách 1: Cài không dây bằng ứng dụng Phụ huynh
1. Trên TV: vào **Cài đặt → Tùy chọn thiết bị → Giới thiệu**, nhấn 7 lần vào **Số bản dựng (Build)** để bật *Tùy chọn nhà phát triển*.
2. Vào **Tùy chọn nhà phát triển** → bật **Gỡ lỗi USB / Gỡ lỗi qua mạng (ADB)**.
3. Mở **StudyOnTV Phụ huynh** trên điện thoại cùng Wi-Fi, chọn **Cài đặt TV không dây**, nhập IP TV và xác nhận hộp thoại trên màn hình TV.

### Cách 2: Cài qua máy tính bằng ADB
```bash
adb connect <IP-của-TV>:5555
adb install -r app-tv-debug.apk
```

## 4. Tự biên dịch từ mã nguồn

```bash
# 1. Build giao diện bảng điều khiển phụ huynh
cd parent-ui
npm ci
npm run build

# 2. Build 3 bản APK Android
cd ../app/native
./gradlew assembleTvDebug assembleMobileDebug :parent:assembleDebug
```

Để tạo bản riêng tư **Local-Only** (chặn toàn bộ kết nối ra ngoài mạng LAN), thêm `-PlocalOnly=true` vào lệnh Gradle.
