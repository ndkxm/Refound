# Tìm địa chỉ trên bản đồ: thiết kế

Ngày 13/12/2026. Chờ Kiên duyệt. Tính năng ngoài đề cương: báo nhóm trước khi nhận việc.

## Vì sao

Muốn xem hoặc chọn một chỗ ở xa, người dùng đang phải kéo bản đồ bằng tay. Đăng tin mất đồ ở nơi mình không còn đứng là lúc vướng nhất.

## Người dùng thấy gì

Một ô tìm nổi trên bản đồ, ở hai nơi: bản đồ của tab Khám phá và màn chọn vị trí khi đăng hoặc sửa tin.

```
┌────────────────────────────────────┐
│ 🔍 đại học bách khoa             ✕ │
├────────────────────────────────────┤
│ Đại Học Bách Khoa - 268 Lý Thường  │
│ Kiệt, District 10, Hồ Chí Minh     │
│ 19 km                              │
├────────────────────────────────────┤
│ 1 Đ. Đại Cồ Việt, Bạch Mai, Hà Nội │
│ 1141 km                            │
└────────────────────────────────────┘
        (bản đồ bên dưới)
```

- Gõ xong bấm tìm trên bàn phím mới gọi, không gọi theo từng chữ.
- Kết quả là danh sách địa chỉ kèm khoảng cách tới giữa bản đồ đang xem, gần trước. Chạm một dòng thì danh sách đóng và bản đồ bay tới đó.
- Ở màn chọn vị trí, bay tới rồi người dùng vẫn kéo để chỉnh ghim và bấm "Dùng vị trí này" như cũ.
- Đang tìm: có vòng chờ. Không thấy: gợi ý thêm tên đường hoặc quận. Lỗi: có nút thử lại.
- Ô ghi "Tìm địa chỉ trên bản đồ" để không lẫn với tab Tìm kiếm (tìm đồ).

## Đã thử gì

Chạy `Geocoder` của Android trên máy ảo Android 37 có Google Play, ngày 13/12/2026, 24 câu khác nhau.

| Câu tìm                                                                                                                             | Kết quả                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| 12 Nguyễn Huệ Quận 1; 268 Lý Thường Kiệt, Quận 10; Landmark 81                                                                      | Đúng                                                       |
| Đại học Công nghệ Thông tin; Đại học Khoa học Tự nhiên; Ký túc xá khu B ĐHQG; Thư viện Trung tâm ĐHQG; Bến xe buýt Đại học Quốc gia | Ra một điểm trong khu đại học                              |
| nha van hoa sinh vien (không dấu)                                                                                                   | Đúng chỗ ở Đông Hòa                                        |
| Đại học Bách khoa                                                                                                                   | **Chỉ ra Hà Nội**; thêm "TP.HCM" thì ra 268 Lý Thường Kiệt |
| Nhà văn hóa Sinh viên                                                                                                               | Ra 643 Điện Biên Phủ; thêm "TP.HCM" thì ra Đông Hòa        |
| Thư viện                                                                                                                            | Không có; thêm "TP.HCM" thì có                             |
| Highlands Coffee, cổng A                                                                                                            | Không có kết quả                                           |

Thời gian chờ từ 0,2 đến 7 giây; lần gọi đầu tiên sau khi bật máy bị quá giờ. Photon cho kết quả sai ở "Đại học Bách khoa" và "12 Nguyễn Huệ Quận 1".

## Cách làm đã cân nhắc

| Cách                                                      | Đánh đổi                                                                                                                         |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **A. `Location.geocode` của `expo-location/next` (chọn)** | Đã có trong thư viện đang dùng, không cần khóa, server hay quyền vị trí; không gợi ý khi gõ, không tìm được tên quán chung chung |
| B. Goong qua server                                       | Gợi ý khi gõ, nhưng cần tài khoản, khóa, API mới và giới hạn lượt gọi                                                            |
| C. Photon                                                 | Gợi ý khi gõ, nhưng kết quả ở Việt Nam kém và không cam kết hoạt động                                                            |

Không dùng `geocodeAsync` cũ: hàm này chỉ trả một tọa độ không kèm tên, đòi quyền vị trí, và từ Android 13 thì treo mãi khi dịch vụ báo lỗi.

## Quy tắc

- Mỗi lần tìm gọi hai câu cùng lúc: nguyên văn và thêm ", TP.HCM". Gộp lại, bỏ kết quả cách nhau dưới 50 m, sắp theo khoảng cách tới giữa bản đồ. Một câu lỗi thì vẫn dùng câu kia; cả hai lỗi mới báo lỗi.
- Câu tìm cắt khoảng trắng hai đầu, từ 2 đến 100 ký tự.
- Hiện địa chỉ đầy đủ (`formattedAddress`), không hiện `name` vì hay là "643" hoặc mã kiểu "RQWR+2XC". Địa chỉ không có chữ thì bỏ.
- Kết quả theo ngôn ngữ đang chọn trong app.
- Không lưu câu tìm và kết quả xuống máy.
- Chữ người dùng gõ được gửi cho dịch vụ địa chỉ của điện thoại, trên hầu hết máy Android là Google. Trang Quyền riêng tư (Việt, Anh) và `site/index.html` phải ghi điều này.

## Các bước làm

1. `src/features/items/utils/merge-places.ts`: gộp, bỏ trùng, sắp xếp. Viết test trước.
2. `src/features/items/hooks/use-place-search.ts`: gọi hai câu, thử lại một lần khi lỗi. Test: một câu lỗi, cả hai lỗi.
3. `src/features/items/components/place-search.tsx`: ô tìm và danh sách. Test: chạm kết quả thì trả đúng tọa độ và đóng danh sách.
4. Gắn vào `explore-map.tsx` (dòng trạng thái "Đang tải tin…" dời xuống dưới ô tìm) và `location-picker.tsx` (đã chọn địa chỉ thì không tự bay về vị trí hiện tại nữa).
5. Bản dịch, trang Quyền riêng tư, `site/`, `docs/tien-do.md` (P2-06).
6. `npm run check`, rồi thử trên máy Android thật.

Không sửa server, không migration, không thư viện mới. Bản app đang cài trên máy phải được build với đúng phiên bản `expo-location` trong `package-lock.json`; bản cũ hơn thì phải build lại.

## Không làm

Gợi ý khi đang gõ, lịch sử tìm, ghim đánh dấu chỗ vừa tìm ở Khám phá, tự điền địa chỉ chữ vào tin.
