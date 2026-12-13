# Tab Chat: thiết kế

Ngày 13/12/2026. Kiên duyệt hướng làm trong hội thoại và chọn menu 6 tab. Tính năng ngoài đề cương: báo nhóm trước khi nhận việc.

## Vì sao

Muốn mở lại một cuộc trò chuyện, người dùng đang phải lục trong Thông báo. Chat của yêu cầu nhận đồ còn lối khác nhưng sâu (Hồ sơ → Yêu cầu nhận đồ → yêu cầu → Trò chuyện). Người quét nhãn QR không có lối nào khác: bấm "Xóa hết" thông báo là mất đường vào chat.

## Người dùng thấy gì

Menu có 6 mục: Khám phá, Tìm kiếm, Đăng tin, **Chat**, Thông báo, Hồ sơ.

```
Chat
┌──────────────────────────────────────┐
│ (M)  Minh Anh                      ● │
│      Bạn: Mai 5 giờ ở thư viện nhé   │
│      5 phút trước                    │
├──────────────────────────────────────┤
│ [QR] Ví đen                          │
│      [Ảnh]                           │
│      Hôm qua, 18:05                  │
└──────────────────────────────────────┘
```

- Cuộc có tin mới nhất nằm trên. Chạm một dòng thì mở màn chat đang có.
- Tiêu đề: chat nhận đồ hiện tên người kia. Chat QR thì chủ nhãn thấy tên nhãn, **người quét chỉ thấy "Trò chuyện về nhãn QR"**: hiện nay người quét không được biết tên nhãn hay chủ nhãn, tab này phải giữ đúng như vậy.
- Dòng tin cuối: chữ, "[Ảnh]", "Vị trí đã chia sẻ" hoặc "Chưa có tin nhắn"; tin của mình có "Bạn: " ở trước.
- Chấm chưa đọc mất khi mở cuộc chat đó.
- Có đủ trạng thái đang tải, lỗi (thử lại), rỗng, và kéo để tải lại.

## Quy tắc

- Chat nhận đồ có trong danh sách khi yêu cầu đang `accepted` (kể cả chưa có tin nào), hoặc khi đã `completed`, `cancelled`, `disputed` và có ít nhất một tin. Yêu cầu `submitted`, `rejected` không có chat.
- Chat QR có trong danh sách khi lượt quét có ít nhất một tin và nhãn chưa bị gỡ.
- Chỉ hai bên thấy cuộc chat của mình. Quản trị viên không thấy chat của người khác.
- "Chưa đọc" là còn thông báo chat chưa đọc của cuộc đó. Mở chat thì các thông báo này được đánh dấu đã đọc. Việc này bắt buộc: server không tạo thông báo mới khi thông báo chat cũ của cuộc đó còn chưa đọc.

## Cách làm đã cân nhắc

| Cách                                        | Đánh đổi                                                                       |
| ------------------------------------------- | ------------------------------------------------------------------------------ |
| **A. Một API gộp hai loại chat (chọn)**     | Một lượt gọi, sắp thứ tự đúng; phải viết một câu SQL gộp                       |
| B. App tự gộp từ các API đang có            | Không sửa server, nhưng thiếu tin cuối và người quét QR vẫn không có danh sách |
| C. Bảng `conversations` riêng có mốc đã đọc | Đếm được số tin chưa đọc, nhưng cần migration và sửa mọi chỗ gửi tin           |

Menu: Kiên chọn 6 tab thay vì đổi Thông báo thành nút chuông. Mỗi tab còn khoảng 60 dp trên máy rộng 360 dp nên nhãn phải tự co lại trên một dòng.

## Giới hạn chấp nhận

- Trả tối đa 100 cuộc mới nhất, chưa phân trang.
- "Đã đọc hết" hoặc "Xóa hết" ở Thông báo cũng làm mất chấm ở Chat.
- Lời nhắn đầu tiên khi có người quét nhãn tạo thông báo loại "có người quét nhãn", nên cuộc đó chưa có chấm cho tới tin thứ hai.

## Không làm

Tìm trong chat, đếm số tin chưa đọc, số trên biểu tượng tab Chat, xóa hoặc ghim cuộc chat, migration, thư viện mới. Tìm địa chỉ trên bản đồ là việc riêng, có thiết kế riêng.
