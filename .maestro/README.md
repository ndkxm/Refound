# Test E2E bằng Maestro (Android)

Luồng chạy trên development build thật (`npx expo run:android`), nói chuyện với server thật.

| File               | Kiểm                                                        | Ghi dữ liệu lên server |
| ------------------ | ----------------------------------------------------------- | ---------------------- |
| `explore.yaml`     | Khám phá → dạng danh sách → mở chi tiết tin → quay lại      | Không                  |
| `search.yaml`      | Tìm bằng chữ, ra kết quả hoặc màn rỗng, không ra màn lỗi    | Không                  |
| `post-draft.yaml`  | Gõ dở tin mất, đóng form, bản nháp còn; xóa nháp            | Không                  |
| `offline.yaml`     | Bật chế độ máy bay: hiện banner mất mạng, danh sách vẫn còn | Không                  |
| `setup/login.yaml` | Đăng nhập Google từ đầu (xóa dữ liệu app)                   | Không                  |

## Chạy

1. Cài Maestro CLI: <https://docs.maestro.dev>. Cần bản 2.7.0 trở lên nếu muốn gõ tiếng Việt có dấu.
2. Mở emulator hoặc cắm máy Android, cài development build, đăng nhập sẵn (hoặc chạy `setup/login.yaml`).
3. Server phải có tin: chạy lệnh `--seed` của bộ mẫu (P0-13), không thì `explore.yaml` và `offline.yaml` không có tin để mở.
4. Chạy cả bộ (chỉ các file ở thư mục gốc `.maestro/`):

```bash
maestro test .maestro/
```

Một luồng: `maestro test .maestro/search.yaml`. Xuất báo cáo cho bài nộp: `maestro test --format junit .maestro/`.

## Ghi chú

- Ô nhập được tìm bằng `testID` (`search-text`, `item-description`); nút và tin được tìm bằng chữ hiển thị hoặc `accessibilityLabel`. Đổi chữ trên màn thì sửa luồng tương ứng.
- Luồng bàn giao bằng QR cần hai máy (một máy hiện mã, một máy quét) nên chưa tự động hóa.
