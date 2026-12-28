# Tích hợp Home Assistant

Thành phần tích hợp nằm tại [`integrations/home-assistant`](../integrations/home-assistant/README.md) và hỗ trợ sẵn hai ngôn ngữ **Tiếng Việt (`vi`)** và **Tiếng Anh (`en`)**.

## Các bước kết nối

1. Trên bảng điều khiển StudyOnTV, vào **Cài đặt → Tích hợp**, bật API tích hợp và tạo **Integration Token**.
2. Sao chép thư mục `integrations/home-assistant/custom_components/studyontv` vào `config/custom_components/studyontv` của Home Assistant rồi khởi động lại.
3. Trong Home Assistant, vào **Settings → Devices & Services → Add Integration → StudyOnTV**.
4. Nhập địa chỉ `http://<IP-thiết-bị>:8099` và mã Token vừa tạo.

## Thực thể hỗ trợ

- **Sensors**: Thời gian xem còn lại, tổng số phút đã xem hôm nay, số câu trả lời đúng/tổng số câu trong ngày.
- **Binary Sensor**: Trạng thái màn hình đang khóa hay đang mở khóa.
- **Buttons**: Mở khóa tạm thời, khóa ngay lập tức, làm mới trạng thái.
