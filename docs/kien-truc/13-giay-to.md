# 13. Tin giấy tờ: hiện ảnh tùy chọn và nhận diện kín (D15)

Quyết định D15 (`docs/tien-do.md`), lý do ở ADR-19. Áp dụng cho danh mục `sensitive` (thẻ sinh viên, CCCD / hộ chiếu, thẻ ngân hàng). Việc G01–G03 trong `docs/tien-do.md`.

**Vấn đề.** Ảnh giấy tờ bị ẩn (BR-08) nên người mất khó nhận ra món của mình, và tin nhạy cảm chỉ có vector chữ nên đối chiếu nền kém. Che ảnh không giúp được nhiều: thẻ cùng loại in cùng một mẫu, thứ phân biệt được chính là tên, số và ảnh mặt, cũng là thứ phải che.

**Hướng giải.** Người nhặt chọn một trong hai cách cho mỗi tin:

| Cách                     | Mặc định | Người khác thấy                                 | Đối chiếu                                |
| ------------------------ | -------- | ----------------------------------------------- | ---------------------------------------- |
| A. Hiện ảnh (13.2)       | Không    | Ảnh người nhặt đã tự cắt + gợi ý che bớt (13.3) | Như hiện tại + nhận diện kín nếu có nhập |
| B. Ẩn ảnh, nhận diện kín | **Có**   | Chỉ gợi ý che bớt (13.3)                        | Như hiện tại + nhận diện kín (13.4)      |

Hai cách dùng chung phần nhận diện kín; khác nhau chỉ ở việc ảnh có được ký URL cho người khác hay không.

## 13.1 Không đổi

- Ảnh giấy tờ **không bao giờ** gửi cho Gemini, Groq, kể cả khi người nhặt chọn hiện ảnh (vế AI của BR-08 giữ nguyên).
- Tin `lost` nhạy cảm vẫn 0 ảnh (ADR-14).
- Người nhặt vẫn quyết định chấp nhận claim (BR-03), câu hỏi kín vẫn bắt buộc với tin `found`. Hệ thống không tự so câu trả lời.
- Claimant được chấp nhận vẫn thấy ảnh gốc qua `ClaimDto.images` (P1-11).

## 13.2 Cách A: hiện ảnh

- Chỉ cho tin `found`. Cột mới `items.public_images boolean not null default false`.
- App: khi chọn danh mục nhạy cảm, form hiện lựa chọn "Ẩn ảnh (khuyên dùng)" / "Hiện ảnh". Chọn "Hiện ảnh" thì:
  - hiện `Banner` cảnh báo: "Cắt bỏ phần có họ tên, số thẻ, khuôn mặt, mã vạch. Ảnh này ai cũng xem được.";
  - chọn ảnh bằng `expo-image-picker` với `allowsEditing: true` (cắt từng ảnh; trên Android chế độ cắt không đi cùng chọn nhiều ảnh, nên chọn từng ảnh một);
  - nút Đăng chỉ bật khi người dùng tick "Tôi đã cắt bỏ họ tên, số thẻ và khuôn mặt". Tick là việc của app; server chỉ nhận `publicImages`.
- Server: `ItemAccess.imagesVisible` trả `true` khi danh mục không nhạy cảm **hoặc** `public_images = true` (ngoài các trường hợp tác giả, admin như cũ).
- Tác giả tắt được bất cứ lúc nào bằng `PATCH /items/{id}` `{publicImages: false}`. Ảnh lộ thông tin thì người khác báo cáo (FR-ITEM-06), admin gỡ tin như mọi tin vi phạm.
- Đổi danh mục sang không nhạy cảm thì `public_images` không còn ý nghĩa (ảnh vốn hiện); đổi sang nhạy cảm thì đặt lại `false`.

## 13.3 Gợi ý che bớt (công khai)

Người đăng (cả `found` lẫn `lost` nhạy cảm) nhập **họ tên trên thẻ**, không bắt buộc. Server tạo chuỗi `items.id_hint` rồi bỏ họ tên gốc:

- Mỗi chữ của họ tên lấy chữ cái đầu viết hoa, giữ dấu, nối `***`, cách nhau một dấu cách. Độ dài cố định để không lộ số ký tự.
- Ví dụ tính tay (đáp án cho `IdHintTest`):

| Vào                  | `id_hint`        |
| -------------------- | ---------------- |
| `Nguyễn Đức Kiên`    | `N*** Đ*** K***` |
| `  trần   thị ánh  ` | `T*** T*** Á***` |
| `Lê`                 | `L***`           |
| (trống)              | `null`           |

- **Không** hiện ký tự nào của MSSV / số CCCD / số thẻ: số chỉ dùng để đối chiếu (13.4). Hiện 2 số cuối thì người mạo nhận chỉ còn đoán 2 số.
- App hiện `id_hint` cạnh tên danh mục ở danh sách, bản đồ, chi tiết, kết quả tìm kiếm: `Thẻ sinh viên · N*** Đ*** K***`.

## 13.4 Nhận diện kín và đối chiếu

### Thu thập

| Danh mục       | Ô 1             | Ô 2 (4 ký tự cuối)        | Không bao giờ hỏi       |
| -------------- | --------------- | ------------------------- | ----------------------- |
| `student_card` | Họ tên trên thẻ | 4 ký tự cuối MSSV         |                         |
| `id_card`      | Họ tên trên thẻ | 4 số cuối CCCD / hộ chiếu | Số đầy đủ               |
| `bank_card`    | Tên in trên thẻ | 4 số cuối số thẻ          | Số thẻ đầy đủ, CVV, hạn |

Cả hai ô không bắt buộc. Người mất nhập cho tin của mình, người nhặt nhập từ thẻ đang cầm. App ghi rõ dưới ô: "Không ai xem được, chỉ dùng để tìm đúng chủ."

### Lưu

- Bảng mới `item_identifiers(item_id PK FK → items ON DELETE CASCADE, name_hmac bytea null, suffix_hmac bytea null)`, index(`suffix_hmac`). Tách bảng như `verification_secrets` để không bị kéo theo `items`.
- Giá trị lưu: `HmacSHA256(IDENTITY_HMAC_KEY, chuỗi đã chuẩn hóa)`. Khóa đọc từ biến môi trường server (thêm vào Render Environment và `docs/setup.md`), không commit. Không lưu chữ gốc ở đâu cả, kể cả log.
- **Không đổi khóa** sau khi chạy thật: không còn chữ gốc để băm lại, tin cũ sẽ mất khả năng đối chiếu. Lộ khóa thì đổi khóa và chấp nhận điều đó.
- Chuẩn hóa (hàm thuần `IdentityNormalizer`, ví dụ tính tay cho test):

| Loại   | Quy tắc                                                                                   | Vào                  | Ra                |
| ------ | ----------------------------------------------------------------------------------------- | -------------------- | ----------------- |
| Họ tên | NFD, bỏ dấu, `Đ/đ → D`, viết hoa, chỉ giữ `A–Z` và một dấu cách giữa các chữ, cắt hai đầu | ` nguyễn   đức KIÊN` | `NGUYEN DUC KIEN` |
| Số     | Viết hoa, bỏ mọi ký tự không phải `A–Z0–9`, lấy 4 ký tự cuối; ít hơn 4 → 400              | `B21DCCN-123`        | `N123`            |
| Số     |                                                                                           | `0790 1234 5678`     | `5678`            |

### Đối chiếu (`IdentityMatcher`, module `matching`)

Chạy sau commit khi tin nhạy cảm được tạo, hoặc khi `PATCH` đổi danh mục / nhận diện (sự kiện riêng, **không** chờ embedding). Tìm tin đối ứng: khác loại, cả hai `open`, cả hai danh mục nhạy cảm, khác tác giả, không chặn nhau (BR-15). **Không** lọc 3 km và thời gian như 4.3: người mất thường nhớ sai chỗ, và hai số khớp đã là bằng chứng mạnh hơn vị trí.

| Trùng                 | Làm gì                                                                                                                                                                                           |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Họ tên **và** 4 ký tự | Upsert `match_candidates` `source='identity'`, `score = 1`, lý do "Trùng họ tên và 4 số cuối trên thẻ"; báo **ngay** cả hai tác giả (`match_found`, `match_found_finder`) nếu `notified_at` null |
| Chỉ 4 ký tự           | Upsert `source='identity'`, điểm tính bằng `MatchScorer` như thường nhưng lưu **bất kể ngưỡng**, lý do "Trùng 4 số cuối, khác họ tên"; không push                                                |
| Chỉ họ tên            | Bỏ qua (họ tên trùng nhau quá phổ biến)                                                                                                                                                          |

Họ tên trên thẻ có thể khác cách người mất gõ (thiếu tên đệm), nên 4 ký tự cuối là chốt chính; hàng "chỉ 4 ký tự" để không bỏ sót. Đối chiếu nền 4.4 vẫn chạy song song cho tin nhạy cảm như cũ; upsert theo Unique(`lost_item_id`,`found_item_id`) nên cặp đã có `source='identity'` giữ nguyên `source` và điểm cao hơn.

Migration: thêm `'identity'` vào giá trị cho phép của `match_candidates.source` (file migration mới, không sửa file cũ).

### Xác minh khi nhận

Không thêm luồng mới. Khi người nhặt chọn danh mục nhạy cảm, app điền sẵn câu hỏi kín "Họ tên đầy đủ và 4 số cuối trên thẻ là gì?" và đáp án "Đối chiếu với thẻ tôi đang giữ". Người nhặt so câu trả lời với thẻ thật trong tay (BR-03). **Không** tự điền họ tên, số vào đáp án, vì đáp án lưu chữ thường (ADR-17).

## 13.5 API

| Thay đổi                                          | Chi tiết                                                                                                                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /items` (`data`)                            | Thêm `publicImages?` (bool, chỉ `found` nhạy cảm, khác → 400), `identity?: {fullName?, suffix?}` (chỉ danh mục nhạy cảm, khác → 400; `suffix` < 4 ký tự → 400)                     |
| `PATCH /items/{id}`                               | Thêm `publicImages?`, `identity?`. `identity` gửi lên thay toàn bộ giá trị cũ; `identity: null` xóa. Đổi sang danh mục không nhạy cảm thì xóa dòng `item_identifiers` và `id_hint` |
| `ItemSummaryDto`, `ItemPublicDto`, `ItemOwnerDto` | Thêm `idHint` (null nếu không có), `publicImages`. `ItemOwnerDto` thêm `hasIdentity` (bool) để form sửa biết đã nhập chưa                                                          |

**Không** endpoint nào trả họ tên, số hay HMAC, kể cả cho tác giả và admin.

## 13.6 Quyền và test

| Test                                   | Nội dung                                                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `IdentityNormalizerTest`, `IdHintTest` | Các ví dụ tính tay ở 13.3, 13.4                                                                                              |
| `ItemAccessRulesTest` (thêm ca)        | Tin nhạy cảm `public_images = true`: người lạ thấy ảnh; `false`: không (X5 giữ nguyên)                                       |
| `CreateItemIT` (thêm ca)               | `identity` với danh mục thường → 400; `publicImages` với tin `lost` → 400; response không có trường nào chứa họ tên / số     |
| `IdentityMatchIT` (mới)                | Trùng cả hai ở cách nhau 5 km, 10 ngày → báo cả hai; chỉ trùng số → lưu, không push; hai người chặn nhau → không có ứng viên |
| `EmbeddingJobIT` (giữ)                 | Tin nhạy cảm `public_images = true` vẫn không gửi ảnh cho AI                                                                 |
| App `item-form-schema.test.ts`         | `identity` chỉ khi nhạy cảm; `suffix` ≥ 4 ký tự; "Hiện ảnh" bắt buộc tick xác nhận                                           |

Lạm dụng đã xét: người mạo nhận phải biết cả họ tên lẫn 4 số; đoán đúng thì chính họ đã biết chủ thẻ là ai, và vẫn phải qua câu hỏi kín, giới hạn thử (BR-05). Đăng hàng loạt tin mất để dò bị chặn bởi BR-09.

## 13.7 Ngoài phạm vi

- Tự làm mờ bằng AI (gửi ảnh ra ngoài trái BR-08; chạy trên máy cần thư viện native và che sót là lộ).
- Công cụ vẽ ô che trên ảnh (cần thư viện mới); chỉ cho cắt ảnh.
- Người mất tự tra "thẻ của tôi" bằng họ tên + số mà không đăng tin (mở đường dò thông tin).

## 13.8 Việc kèm theo

- Ví, balo (`wallet`, `bag`) không nhạy cảm nên ảnh hiện công khai: form tin `found` của hai danh mục này hiện `Banner` "Không chụp giấy tờ bên trong ví, balo." (G03).
- R07 (Data safety): khai thêm "thông tin nhận diện trên giấy tờ, lưu dạng băm một chiều, không chia sẻ".
