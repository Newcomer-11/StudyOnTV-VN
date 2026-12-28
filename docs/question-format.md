# Định dạng câu hỏi JSON

Bạn có thể tạo hoặc nhập ngân hàng đề bằng JSON trong mục **Ngân hàng đề → Nhập**.

## Các loại câu hỏi hỗ trợ (`type`)

- `choice`: Trắc nghiệm một đáp án
- `multi`: Trắc nghiệm nhiều đáp án
- `tf`: Đúng / Sai
- `blank`: Điền khuyết
- `subjective`: Tự luận / Viết tay (phụ huynh hoặc AI chấm)

## Cấu trúc mẫu

```json
{
  "name": "Ngân hàng đề Tiểu học",
  "questions": [
    {
      "subject": "Toán học",
      "grade": "Lớp 2",
      "type": "choice",
      "difficulty": 2,
      "prompt": "25 + 37 bằng bao nhiêu?",
      "options": ["52", "62", "61", "72"],
      "answer": "62",
      "explanation": "25 + 30 = 55, cộng thêm 7 bằng 62."
    },
    {
      "subject": "Tiếng Anh",
      "grade": "Lớp 3",
      "type": "blank",
      "difficulty": 1,
      "prompt": "Con mèo trong tiếng Anh là gì?",
      "answer": "cat",
      "explanation": "Cat nghĩa là con mèo."
    }
  ]
}
```

## Hỗ trợ công thức toán LaTeX

Đặt công thức trong dấu `$...$` (nội dòng) hoặc `$$...$$` (hiển thị riêng dòng). KaTeX đã được đóng gói sẵn nên hiển thị hoàn toàn ngoại tuyến.
