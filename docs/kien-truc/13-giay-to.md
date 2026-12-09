# 13. Tin giấy tờ: hiện ảnh tùy chọn và nhận diện kín (D15)

Quyết định D15 (`docs/tien-do.md`), lý do ở ADR-19. Áp dụng cho danh mục `sensitive` (thẻ sinh viên, CCCD / hộ chiếu, thẻ ngân hàng). Việc G01–G04 trong `docs/tien-do.md`.

**Vấn đề.** Ảnh giấy tờ bị ẩn (BR-08) nên người mất khó nhận ra món của mình, và tin nhạy cảm chỉ có vector chữ nên đối chiếu nền kém. Che ảnh không giúp được nhiều: thẻ cùng loại in cùng một mẫu, thứ phân biệt được chính là tên, số và ảnh mặt, cũng là thứ phải che.

**Hướng giải.** Người nhặt chọn một trong hai cách cho mỗi tin:

| Cách                     | Mặc định | Người khác thấy                                     | Đối chiếu                                |
| ------------------------ | -------- | --------------------------------------------------- | ---------------------------------------- |
| A. Hiện ảnh (13.2)       | Không    | Bản ảnh người nhặt đã vẽ che + gợi ý che bớt (13.3) | Như hiện tại + nhận diện kín nếu có nhập |
| B. Ẩn ảnh, nhận diện kín | **Có**   | Chỉ gợi ý che bớt (13.3)                            | Như hiện tại + nhận diện kín (13.4)      |

Hai cách dùng chung phần nhận diện kín; khác nhau ở việc người khác có được xem bản ảnh đã che hay không. Ảnh gốc luôn kín.

## 13.1 Không đổi

- Ảnh giấy tờ **không bao giờ** gửi cho Gemini, Groq, kể cả khi người nhặt chọn hiện ảnh (vế AI của BR-08 giữ nguyên).
- Tin `lost` nhạy cảm vẫn 0 ảnh (ADR-14).
- Người nhặt vẫn quyết định chấp nhận claim (BR-03), câu hỏi kín vẫn bắt buộc với tin `found`. Hệ thống không tự so câu trả lời.
- Claimant được chấp nhận vẫn thấy ảnh gốc qua `ClaimDto.images` (P1-11).

## 13.2 Cách A: hiện ảnh đã vẽ che

Chỉ cho tin `found`, chỉ chọn được **lúc đăng** (sau đó tác giả chỉ tắt được). Mỗi ảnh có hai bản: **gốc** (kín như hiện tại) và **đã che** (công khai). App chỉ vẽ và gửi **nét che**; server tự vẽ các nét lên chính ảnh gốc để ra bản che (sửa 09/12/2026: bỏ Skia vì build EAS gói miễn phí hết RAM khi biên dịch C++ của Skia).

### Màn vẽ che (app)

Không thêm thư viện: ảnh hiện bằng `expo-image`, nét vẽ bằng `react-native-svg` đè lên (`viewBox` theo kích thước ảnh, `preserveAspectRatio` `meet` khớp với `contentFit="contain"`).

- Khi chọn danh mục nhạy cảm, form hiện lựa chọn "Ẩn ảnh (khuyên dùng)" / "Hiện ảnh". Chọn "Hiện ảnh" thì mỗi ảnh đã chọn mở màn vẽ che, kèm `Banner`: "Tô kín họ tên, số thẻ, khuôn mặt, mã vạch. Ảnh này ai cũng xem được."
- Công cụ:

| Công cụ           | Hành vi                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Bút (mặc định)    | Vẽ tay như Messenger: kéo ngón tay thành nét SVG `Path`, màu đen đặc, đầu nét tròn. Độ dày 3 mức, **mỏng nhất 3% cạnh dài ảnh**, mặc định 5% |
| Ô chữ nhật        | Kéo một góc sang góc đối diện thành ô đen đặc, để che nhanh một dòng số                                                                      |
| Hoàn tác, xóa hết | Bỏ nét/ô cuối, bỏ mọi nét                                                                                                                    |

- Nét đen **đặc**, không trong suốt, không có làm mờ: chữ bị làm mờ nhẹ vẫn có thể đọc được, nét mảnh để lại khe hở.
- Nét lưu theo tỉ lệ 0–1 của ảnh (không theo tọa độ màn hình), độ dày bút theo cạnh dài ảnh, để cùng một nét vẽ đúng chỗ trên màn hình, trên bản lớn 1024 px và bản nhỏ 512 px.
- Gửi: `data.covers[i]` là danh sách nét của ảnh i (xem 13.5). Server vẽ nét đen đặc (đầu tròn) lên bản lớn và bản nhỏ của chính ảnh đó bằng Java AWT, lưu thành `_cover.jpg`, `_cover_thumb.jpg`. App không tự tạo được một tấm "bản che" khác hẳn ảnh gốc.
- Xem lại "Ảnh mọi người sẽ thấy" ở kích thước thật, rồi nút Đăng chỉ bật khi tick "Tôi đã tô kín họ tên, số thẻ và khuôn mặt". Tick là việc của app; server chỉ nhận `publicImages` và các nét che.
- Không làm: chèn chữ, sticker, bảng màu, làm mờ.

### Server

- Cột mới `items.public_images boolean not null default false`; `item_images` thêm `cover_full_path`, `cover_thumb_path` (null khi không có bản che).
- `ItemAccess` trả **bản nào** được xem thay vì đúng/sai: `ORIGINAL` (tin thường; tác giả, admin; claimant được chấp nhận qua `ClaimDto`), `COVER` (tin nhạy cảm có `public_images = true`, người khác), `NONE` (tin nhạy cảm còn lại, như X5). `ItemViews` ký URL theo bản đó.
- Tác giả tắt được bất cứ lúc nào bằng `PATCH /items/{id}` `{publicImages: false}`; không bật lại được bằng `PATCH` (không có bản che mới). Ảnh lộ thông tin thì người khác báo cáo (FR-ITEM-06), admin gỡ tin như mọi tin vi phạm.
- Đổi danh mục sang không nhạy cảm: ảnh gốc vốn hiện, bản che không dùng nữa. Đổi sang nhạy cảm: đặt `public_images = false`.
- Bản che theo đúng vòng đời ảnh gốc: xóa tin (mềm) hay xóa tài khoản hiện không xóa ảnh gốc khỏi Storage, nên bản che cũng vậy.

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
| Chỉ 4 ký tự           | Upsert `source='identity'`, điểm tính bằng `MatchScorer` như thường nhưng lưu **bất kể ngưỡng**, lý do "Trùng 4 số cuối trên thẻ" (một bên có thể không nhập họ tên); không push                 |
| Chỉ họ tên            | Bỏ qua (họ tên trùng nhau quá phổ biến)                                                                                                                                                          |

Họ tên trên thẻ có thể khác cách người mất gõ (thiếu tên đệm), nên 4 ký tự cuối là chốt chính; hàng "chỉ 4 ký tự" để không bỏ sót. Đối chiếu nền 4.4 vẫn chạy song song cho tin nhạy cảm như cũ; upsert theo Unique(`lost_item_id`,`found_item_id`) nên cặp đã có `source='identity'` giữ nguyên `source` và điểm cao hơn.

Migration: thêm `'identity'` vào giá trị cho phép của `match_candidates.source` (file migration mới, không sửa file cũ).

### Xác minh khi nhận

Không thêm luồng mới. Khi người nhặt chọn danh mục nhạy cảm, app điền sẵn câu hỏi kín "Họ tên đầy đủ và 4 số cuối trên thẻ là gì?" và đáp án "Đối chiếu với thẻ tôi đang giữ". Người nhặt so câu trả lời với thẻ thật trong tay (BR-03). **Không** tự điền họ tên, số vào đáp án, vì đáp án lưu chữ thường (ADR-17).

## 13.5 API

| Thay đổi                                          | Chi tiết                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /items` (`data`)                            | Thêm `publicImages?` (bool, chỉ `found` nhạy cảm, khác → 400), `identity?: {fullName?, suffix?}` (chỉ danh mục nhạy cảm, khác → 400; `suffix` < 4 ký tự → 400)                                                                                                                                           |
| `POST /items` (`data.covers`)                     | Khi `publicImages = true`: mảng đúng bằng số ảnh, phần tử thứ i là nét che của ảnh i (1–200 nét). Nét `{kind: "pen", width, points: [[x, y], …]}` (`width` 0,03–0,2 theo cạnh dài, ≤ 2000 điểm) hoặc `{kind: "rect", x, y, width, height}`; mọi tọa độ trong 0–1. Thiếu, thừa, sai → 400 trường `covers` |
| `PATCH /items/{id}`                               | Thêm `publicImages?` (chỉ nhận `false`), `identity?`. `identity` gửi lên thay toàn bộ giá trị cũ; gửi cả hai ô trống (`{fullName: null, suffix: null}`) là xóa, không gửi `identity` là giữ nguyên. Đổi sang danh mục không nhạy cảm thì xóa dòng `item_identifiers` và `id_hint`                        |
| `ItemSummaryDto`, `ItemPublicDto`, `ItemOwnerDto` | Thêm `idHint` (null nếu không có), `publicImages`. `ItemOwnerDto` thêm `hasIdentity` (bool) để form sửa biết đã nhập chưa                                                                                                                                                                                |

**Không** endpoint nào trả họ tên, số hay HMAC, kể cả cho tác giả và admin.

## 13.6 Quyền và test

| Test                                   | Nội dung                                                                                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `IdentityNormalizerTest`, `IdHintTest` | Các ví dụ tính tay ở 13.3, 13.4                                                                                                                                                                              |
| `ItemAccessRulesTest` (thêm ca)        | Tin nhạy cảm `public_images = true`: người lạ được `COVER`, tác giả `ORIGINAL`; `false`: người lạ `NONE` (X5 giữ nguyên)                                                                                     |
| `CreateItemIT` (thêm ca)               | `identity` với danh mục thường → 400; `publicImages` với tin `lost` → 400; số bản che khác số ảnh → 400; người lạ nhận URL bản che, không bao giờ URL ảnh gốc; response không có trường nào chứa họ tên / số |
| `IdentityMatchIT` (mới)                | Trùng cả hai ở cách nhau 5 km, 10 ngày → báo cả hai; chỉ trùng số → lưu, không push; hai người chặn nhau → không có ứng viên                                                                                 |
| `EmbeddingJobIT` (giữ)                 | Tin nhạy cảm `public_images = true` vẫn không gửi ảnh cho AI                                                                                                                                                 |
| App `item-form-schema.test.ts`         | `identity` chỉ khi nhạy cảm; `suffix` ≥ 4 ký tự; "Hiện ảnh" bắt buộc tick xác nhận và mỗi ảnh có bản che                                                                                                     |
| App `cover-strokes.test.ts` (mới)      | Hàm thuần đổi tọa độ màn hình sang tọa độ ảnh và độ dày nét theo cạnh dài (không nhỏ hơn 3%); ví dụ tính tay                                                                                                 |

Lạm dụng đã xét: người mạo nhận phải biết cả họ tên lẫn 4 số; đoán đúng thì chính họ đã biết chủ thẻ là ai, và vẫn phải qua câu hỏi kín, giới hạn thử (BR-05). Đăng hàng loạt tin mất để dò bị chặn bởi BR-09.

## 13.7 Ngoài phạm vi

- Tự làm mờ bằng AI (gửi ảnh ra ngoài trái BR-08; chạy trên máy cần thư viện native và che sót là lộ).
- Server tô ô che theo tọa độ app gửi lên: vẽ lại nét bằng Java dễ lệch độ dày, khử răng cưa so với lúc người dùng thấy, để lại khe hở.
- Chèn chữ, sticker, bảng màu, làm mờ trong màn vẽ che.
- Người mất tự tra "thẻ của tôi" bằng họ tên + số mà không đăng tin (mở đường dò thông tin).

## 13.8 Việc kèm theo

- Ví, balo (`wallet`, `bag`) không nhạy cảm nên ảnh hiện công khai: form tin `found` của hai danh mục này hiện `Banner` "Không chụp giấy tờ bên trong ví, balo." (G03).
- R07 (Data safety): khai thêm "thông tin nhận diện trên giấy tờ, lưu dạng băm một chiều, không chia sẻ".
