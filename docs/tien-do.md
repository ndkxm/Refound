# Tiến độ Refound

> **Người và AI đọc file này đầu tiên** mỗi khi bắt đầu một phiên làm việc. Đây là nơi duy nhất ghi: đã làm đến đâu, ai đang làm gì, việc nào làm được tiếp theo. Thiết kế chi tiết nằm ở `docs/kien-truc/`, yêu cầu ở `docs/yeu-cau-nghiep-vu.md`, quy ước ở `AGENTS.md`.

## Cách dùng

**Ký hiệu trạng thái:** ⬜ Chưa làm · 🔵 Đang làm · 🟡 Code đã gộp `main`, chỉ còn thử trên máy thật · 🔴 Bị chặn · ✅ Xong · ❓ Chờ nhóm quyết · ✂ Cắt

**Chọn việc tiếp theo:**

1. Lấy việc ⬜ có mọi việc ở cột "Cần trước" đã ✅ hoặc 🟡.
2. Cột "File chính" không trùng với việc nào đang 🔵 (tránh hai người sửa cùng file). Việc 🟡 không giữ file: thử trên máy thật thấy lỗi thì sửa trong PR mới và báo người đang làm file đó.
3. Ưu tiên việc nằm trên đường găng: các việc có ◆ ở cột Mã.

**Nhận việc:** đổi trạng thái thành 🔵, điền `Tên · feature/<nhánh>` vào cột cuối, rồi commit **chỉ file này** thẳng lên `main` với message `docs(tien-do): nhận <mã việc>` để cả nhóm thấy ngay. Đây là ngoại lệ duy nhất của quy tắc "gộp qua PR" (quyết định D9) và chỉ áp dụng cho file này, cho việc đổi trạng thái 🔵 / 🔴 / ✂ và cột người nhận. Trước khi commit chạy `git pull --rebase` để không ghi đè việc người khác vừa nhận; nếu xung đột ở cùng một dòng thì người commit sau chọn việc khác. Đánh dấu ✅ vẫn làm trong PR của việc đó.

**Làm xong:** trong chính PR của việc đó:

- đổi trạng thái thành ✅, thêm link PR vào cột cuối;
- nếu có điều người sau cần biết (làm khác thiết kế, còn nợ gì, lệnh cần chạy), thêm mục `### <mã việc>` vào phần **Ghi chú theo việc**;
- thêm một dòng vào **Nhật ký**;
- nếu việc làm thay đổi tình hình chung, sửa mục **Tình hình hiện tại**.

Một việc chỉ được ✅ khi đạt cột "Kết quả cần có" **và** đủ điều kiện "Một việc được coi là xong" trong `AGENTS.md` (chạy trên máy Android thật nếu có UI, `npm run check` qua, `./mvnw verify` qua nếu có sửa server, PR đã gộp).

**Bị chặn:** đổi thành 🔴, ghi lý do ngắn trong ngoặc ở cột cuối, báo nhóm. Kẹt quá 30 phút với AI ở cùng một lỗi thì làm bước này (AGENTS.md).

**Dành cho AI:**

- Trước khi viết code cho một việc: đọc các mục ở cột "Thiết kế" và phần Ghi chú của các việc ở cột "Cần trước".
- Không tự nhận việc khác ngoài việc người dùng giao; không đổi trạng thái việc của người khác.
- Không đánh dấu ✅ khi chưa chạy lệnh kiểm tra và chưa thấy kết quả thật. Nếu làm khác thiết kế, ghi rõ trong Ghi chú và hỏi người dùng có cần sửa tài liệu thiết kế không.
- Ngày tháng ghi dạng `dd/mm/yyyy`.

## Tình hình hiện tại

_Cập nhật: 30/11/2026_

- **Giai đoạn:** tuần 2 (P1). Trên `main` (tới PR #36): server đăng nhập, tin, embedding, tìm kiếm, chống trùng (có dHash), xóa tài khoản; app đăng nhập, đăng tin có ảnh, bản đồ, danh sách, chi tiết, tìm kiếm, cache khi mất mạng. Mốc tuần 1 còn thiếu server trên Render (S07) và số top-5 với ảnh thật (P0-13).
- **🟡 chờ thử trên máy thật:** S06 (camera, U11), P0-03 (banner chờ server), P0-04 (sáng/tối), P0-12, P1-13, P1-15, P1-16.
- **Đang chờ người làm:** deploy Render (S07) rồi đặt biến `SERVER_URL` (S09), **nhớ đặt cả `GEMINI_API_KEY`** (thiếu thì server không khởi động, P0-10); S03 ở các máy còn lại; chụp bộ ảnh mẫu (P0-13, thiếu thì `--seed` của kịch bản demo không có tin); R01 (tài khoản Play Console, phí 25 USD); R02 điền tên nhóm, email.
- **P0 còn thiếu ở app (thêm 30/11/2026):** P0-14 sửa/đóng/xóa/gia hạn tin (FR-ITEM-05), P0-15 lọc danh mục và thời gian (FR-ITEM-03, bước 1 kịch bản demo). Server đã có đủ API.
- **Làm được ngay:** P1-02, P1-03, P1-05, P1-08 (WebSocket), P1-10, P0-14, P0-15. Nên ưu tiên P1-05 (claim): P1-06, P1-07, P1-09, P1-11 đều chờ nó. Mốc tuần 2 cần cả P1-02, P1-03, P1-05, P1-08 mà chưa việc nào bắt đầu: đây là rủi ro lớn nhất.
- **Rủi ro:** mọi giả định U đã được chấp nhận không kiểm (D13), nên lỗi sẽ lộ lúc làm việc: U5, U6 khi deploy Render. U13, U17 đã đúng trên máy thật; Gemini và Groq đã gọi thật được (P0-10).

## Quyết định

| Mã  | Nội dung                                                                                                                                                                                                                                 | Trạng thái                                | Ngày       | Chi tiết                               |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- | ---------- | -------------------------------------- |
| D1  | Đăng nhập bằng Google **hoặc** số điện thoại + OTP qua Firebase Auth (phần SĐT bỏ ở D10); server kiểm tra Firebase ID token rồi phát hành JWT riêng; không lưu email, SĐT, mật khẩu                                                      | ✅ Chốt                                   | 22/11/2026 | ADR-05                                 |
| D2  | Ảnh đọc bằng signed URL 1 giờ do server cấp                                                                                                                                                                                              | ✅ Chốt                                   | 22/11/2026 | ADR-06                                 |
| D3  | Không chia việc cố định theo người; nhận việc theo file này                                                                                                                                                                              | ✅ Chốt                                   | 22/11/2026 | ADR-12                                 |
| D4  | Cắt NFC (FR-TAG-02) và geofence (FR-GEO-01)                                                                                                                                                                                              | ✅ Chốt                                   | 22/11/2026 | van-de V19                             |
| D5  | Model embedding (Q3): Gemini `gemini-embedding-2` 768 chiều; bỏ Jina                                                                                                                                                                     | ✅ Chốt (Kiên)                            | 23/11/2026 | ADR-02                                 |
| D6  | Server Spring chạy được trên Render free (Q7)                                                                                                                                                                                            | ✅ Chốt (Kiên, không chờ đo S07)          | 23/11/2026 | ADR-09                                 |
| D7  | Bật SMS OTP thật hay chỉ dùng số thử khi demo                                                                                                                                                                                            | ✂ Không còn (D10)                         |            | van-de V24                             |
| D9  | Được commit thẳng `docs/tien-do.md` lên `main` khi nhận việc hoặc báo bị chặn (chỉ file này)                                                                                                                                             | ✅ Chốt                                   | 22/11/2026 | Mục "Cách dùng"                        |
| D8  | Các ADR còn ghi "Đề xuất"                                                                                                                                                                                                                | ✅ Chốt (ADR-02, ADR-09 chốt theo D5, D6) | 22/11/2026 | `docs/kien-truc/11-adr.md`             |
| D10 | Bỏ đăng nhập số điện thoại + OTP, chỉ Google; vẫn đi qua Firebase Auth (không chuyển sang kiểm tra thẳng Google ID token)                                                                                                                | ✅ Chốt (Kiên)                            | 22/11/2026 | ADR-05                                 |
| D11 | Mô tả ảnh bằng Groq `qwen/qwen3.8-27b` (vision), ghép vào chữ trước khi embed; không hiện cho người dùng; Groq lỗi thì bỏ qua                                                                                                            | ✅ Chốt (Kiên)                            | 23/11/2026 | ADR-02                                 |
| D12 | Bỏ S08 (không thử nghiệm model trước); bộ mẫu và số top-5 làm ở P0-13                                                                                                                                                                    | ✅ Chốt (Kiên)                            | 23/11/2026 | ADR-02                                 |
| D13 | Chấp nhận mọi giả định U còn lại mà không kiểm trước; sai thì theo phương án dự phòng                                                                                                                                                    | ✅ Chốt (Kiên)                            | 23/11/2026 | `docs/kien-truc/12-dieu-chua-chac.md`  |
| D14 | Phát hành lên CH Play: không cắt P1-15; thêm chặn người dùng (R03) + màn đồng ý điều khoản (R04) ngoài đề cương; làm nhóm việc R01–R07                                                                                                   | ✅ Chốt (Kiên)                            | 23/11/2026 | Mục "Phát hành CH Play" ở dưới         |
| D15 | Tin giấy tờ: mặc định ẩn ảnh; người nhặt được chọn hiện bản ảnh đã vẽ che (app vẽ nét, server vẽ lên ảnh; cảnh báo + tick xác nhận); nhận diện kín bằng họ tên + 4 ký tự cuối đã băm HMAC, trùng thì báo ngay cả hai bên; ngoài đề cương | ✅ Chốt (Kiên)                            | 09/12/2026 | ADR-19, `docs/kien-truc/13-giay-to.md` |
| D16 | Bộ mẫu P0-13 giảm còn 18 cặp (18 found + 18 lost) + 12 tin found nhiễu (ảnh Commons CC0/PD), mỗi tin 1 ảnh; G1 cần ≥ 13/18                                                                                                               | ✅ Chốt (Kiên)                            | 11/12/2026 | 04 §4.6, `eval/huong-dan.md`           |

## Việc

### Chuẩn bị (tuần 1, ngày 1–2)

| Mã    | Việc                                                                                                                                        | Cần trước                             | File chính                                                  | Kết quả cần có                                                                                                                          | Thiết kế         | TT  | Người · nhánh / PR                                                                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S01   | Nhóm đọc thiết kế, quyết các mục ❓ (D4, D8)                                                                                                | —                                     | `docs/kien-truc/*`                                          | Mỗi ADR "Đề xuất" đổi thành "Chốt" hoặc ghi phương án thay thế; bảng Quyết định cập nhật                                                | README kiến trúc | ✅  | AI (Claude) theo yêu cầu của Kiên · đã gộp `main`                                                                                                            |
| S02   | Sửa BRD, `AGENTS.md`, `docs/setup.md` theo quyết định mới                                                                                   | S01                                   | `docs/yeu-cau-nghiep-vu.md`, `AGENTS.md`, `docs/setup.md`   | Hết các mâu thuẫn V1, V2, V9, V21, V23; `AGENTS.md` bỏ cột "Phụ trách" theo TV và thêm module `moderation`                              | van-de           | ✅  | AI (Claude) · đã gộp `main`                                                                                                                                  |
| S03   | Xóa `EXPO_PUBLIC_SUPABASE_*` khỏi `.env` mọi máy                                                                                            | —                                     | `.env` (local)                                              | Mỗi người xác nhận trong nhóm; `npm run check` không còn in hai biến này                                                                | van-de V22       | 🔵  | AI (Claude): xong máy Kiên; chờ các máy khác xác nhận                                                                                                        |
| S04   | Thiết lập Supabase: project, extension `vector` + `postgis`, bucket private `item-images`, schema `refound` không nằm trong exposed schemas | —                                     | `docs/setup.md`                                             | Kết nối bằng chuỗi session pooler từ máy local thành công; ghi kết quả U1, U7                                                           | ADR-10, 12 U1 U7 | ✅  | Kiên                                                                                                                                                         |
| S05   | Thiết lập Firebase Auth: bật Google, khai SHA-1/SHA-256 khóa debug, lấy Web client ID                                                       | —                                     | (console Firebase), `docs/setup.md`                         | Có `google-services.json` mới và Web client ID; ghi kết quả U18                                                                         | ADR-05           | ✅  | Kiên · U18 còn bước giải mã token thật (P0-03)                                                                                                               |
| S06 ◆ | Thêm thư viện một đợt (8.1) + build lại development build; bỏ `/supabase/` trong `jest.testPathIgnorePatterns`                              | S05                                   | `package.json`, `app.config.ts`                             | Development build mới trên máy thật: hiện bản đồ MapLibre, mở camera, đăng nhập Google thử được; `npm run check` qua; ghi U11, U13, U17 | 08 §8.1          | 🟡  | AI (Claude) · development build chạy trên máy thật, đăng nhập Google được (28/11/2026), bản đồ MapLibre hiện được (U13, 29/11/2026); còn thử camera, ghi U11 |
| S07 ◆ | Dựng server Spring rỗng (Maven, Java 21, `GET /api/v1/health`), Dockerfile, deploy Render; đo cold start và RAM                             | S04                                   | `server/pom.xml`, `server/Dockerfile`, `server/.../common/` | URL Render trả `/api/v1/health?db=true` = up; số đo (thời gian thức, RSS, 6 request đồng thời) ghi vào Ghi chú; ghi U4, U5, U6          | ADR-09, 07 §7.5  | 🔵  | AI (Claude) · code đã gộp `main`; còn deploy Render (người làm)                                                                                              |
| S08   | Chụp bộ ảnh mẫu (30 found, 30 lost, có "bẫy") + đo độ chính xác `gemini-embedding-2`                                                        | — (chụp ảnh); S07 nếu chạy bằng JUnit | `server/src/test/resources/eval/`                           | `dataset.json` + ảnh; bảng top-1, top-5, MRR, độ trễ, phân bố cosine (gợi ý `c0`, `c1`); ghi U2, U3, U10                                | 04 §4.6, ADR-02  | ✂   | Kiên bỏ (D12, 23/11/2026)                                                                                                                                    |
| S09   | CI GitHub Actions: `npm run check` + `./mvnw verify`; cron 1 lần/ngày gọi `/api/v1/health?db=true`                                          | S07                                   | `.github/workflows/`                                        | PR hiện check xanh/đỏ; cron chạy thành công một lần                                                                                     | 09 §9.2, 07 §7.5 | 🔵  | AI (Claude) · workflow đã gộp `main`; còn đặt biến `SERVER_URL`, xác nhận check chạy trên PR                                                                 |
| S10   | Nền test server: Testcontainers, fixture `TestUsers`, JWKS giả cho X23                                                                      | S07, P0-01                            | `server/src/test/java/.../support/`                         | Một test IT chạy migration P0 trên container và qua; ghi U9                                                                             | 09 §9.2          | ✅  | AI (Claude) · đã gộp `main`; `TestUsers` chuyển sang P0-02                                                                                                   |

### P0 (tuần 1)

| Mã      | Việc                                                                                                                                                                                                    | Cần trước           | File chính                                                                                             | Kết quả cần có                                                                                                                                                                  | Thiết kế                | TT  | Người · nhánh / PR                                                                                                                                                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0-01 ◆ | Migration P0                                                                                                                                                                                            | S04, S07            | `db/migration/V…__core_p0.sql`                                                                         | Flyway chạy được trên Supabase và Testcontainers; `categories` có 14 dòng                                                                                                       | 02 §2.4                 | ✅  | Kiên · `feature/p0-01-migration`                                                                                                                                                                                                              |
| P0-02 ◆ | Server đăng nhập: `POST /auth/firebase`, `JwtIssuer`, `SecurityConfig`, `UserStatusFilter`, `GET/PATCH /me`, `PUT /me/avatar`, `GET /users/{id}`, xử lý lỗi `ProblemDetail`                             | P0-01, S05          | `server/.../auth/`, `common/SecurityConfig`, `common/ApiExceptionHandler`                              | Test X17, X19, X23 xanh; token hết hạn → 401; fixture `TestUsers` (chuyển từ S10); test X23 dùng `FakeFirebaseIdp`                                                              | ADR-05, 03, 06 §6.2     | ✅  | Kiên · `feature/p0-02-auth`                                                                                                                                                                                                                   |
| P0-03 ◆ | App đăng nhập: nút Google, đặt tên lần đầu, `auth-store`, `api-client`, `query-client` (retry 7.5), banner chờ server thức                                                                              | S06, P0-02          | `src/app/(auth)/*`, `src/features/auth/`, `src/lib/`, `src/stores/auth-store.ts`                       | Đăng nhập bằng Google trên máy thật; giải mã một ID token thật xác nhận `iss`, `aud`, `firebase.sign_in_provider` (U18); `is-retryable.test.ts` qua; banner hiện khi server ngủ | 08 §8.1, 07 §7.5        | 🟡  | AI (Claude) · [#21](https://github.com/ndkxm/Refound/pull/21); đăng nhập trên máy thật được, U18 đúng (29/11/2026); còn thử banner chờ server; giao diện mới [#28](https://github.com/ndkxm/Refound/pull/28)                                  |
| P0-04   | Design system tối thiểu: `Button`, `TextField`, `Screen` (đang tải / lỗi có nút thử lại / rỗng), `Card`; màu, cỡ chữ trong `tailwind.config.js`                                                         | S06                 | `src/components/ui/`, `tailwind.config.js`                                                             | Màn khác dùng được; vùng chạm ≥ 44dp; đủ tương phản sáng/tối                                                                                                                    | AGENTS.md               | 🟡  | AI (Claude) · [#20](https://github.com/ndkxm/Refound/pull/20), [#26](https://github.com/ndkxm/Refound/pull/26); còn xem sáng/tối trên máy thật, [#28](https://github.com/ndkxm/Refound/pull/28)                                               |
| P0-05 ◆ | Server tạo tin: `POST /items` multipart, `SupabaseStorageClient`, `LocationRounding`, giới hạn BR-09, validation                                                                                        | P0-01, P0-02        | `server/.../item/`                                                                                     | `LocationRoundingTest` dùng ví dụ 2.3; ảnh lên Storage thật; tin thứ 11 trong 24h → 429                                                                                         | 02 §2.3, ADR-06, ADR-14 | ✅  | AI (Claude) · [#12](https://github.com/ndkxm/Refound/pull/12) đã vào `main` qua [#16](https://github.com/ndkxm/Refound/pull/16); ảnh lên Storage thật 29/11/2026                                                                              |
| P0-06 ◆ | Server đọc/sửa tin: `GET /items` (bbox, lọc), `GET /items/{id}`, `/me/items`, `PATCH`, `close`, `mark-found`, `renew`, `DELETE`, `/items/{id}/secret`, ký signed URL theo lô, DTO theo người xem        | P0-05, P0-09        | `server/.../item/`                                                                                     | Test X1–X6 xanh                                                                                                                                                                 | 03, 05 §5.1, 06         | ✅  | AI (Claude) · [#13](https://github.com/ndkxm/Refound/pull/13), vào `main` qua [#16](https://github.com/ndkxm/Refound/pull/16)                                                                                                                 |
| P0-07   | App đăng tin: form found/lost, chụp/chọn ảnh, resize 1024/512, vị trí + bán kính, câu hỏi kín, lưu bản nháp                                                                                             | P0-03, P0-04, P0-05 | `src/features/items/`, `src/app/items/new.tsx`, `src/app/(tabs)/post.tsx`, `src/stores/draft-store.ts` | Đăng tin nhặt được dưới 1 phút trên máy thật; `item-form-schema.test.ts`, `resize-plan.test.ts` qua                                                                             | 01 luồng 1, ADR-14      | ✅  | AI (Claude) · [#30](https://github.com/ndkxm/Refound/pull/30); đăng tin có ảnh trên máy thật 29/11/2026                                                                                                                                       |
| P0-08   | App bản đồ + danh sách + chi tiết + tin của tôi                                                                                                                                                         | P0-04, P0-06        | `src/app/(tabs)/index.tsx`, `src/app/items/[id]/`, `src/features/items/`                               | Đủ ba trạng thái; tin `found` hiện vị trí làm tròn; `format-distance.test.ts` qua                                                                                               | FR-ITEM-03, 04          | ✅  | AI (Claude) · [#31](https://github.com/ndkxm/Refound/pull/31); chạy trên máy thật 29/11/2026                                                                                                                                                  |
| P0-09   | Hàm thuần nghiệp vụ: `ItemStateMachine`, `ClaimStateMachine`, `ItemAccess`, `ClaimAccess`, `AttemptPolicy`, `HandoverCode`                                                                              | S07                 | `server/.../{item,claim}/domain/`                                                                      | JUnit phủ mọi dòng bảng 5.1, 5.2, 5.3 và vài chuyển trạng thái sai                                                                                                              | 05, 03 §3.3             | ✅  | AI (Claude) · [#10](https://github.com/ndkxm/Refound/pull/10)                                                                                                                                                                                 |
| P0-10 ◆ | Embedding: `EmbeddingClient` + `GeminiEmbeddingClient`, `VisionClient` + `GroqVisionClient` (`ai_caption`), `EmbeddingJob` (hàng đợi trên `items`, lùi dần, tạm dừng 5 phút khi 429), `embedding_cache` | P0-05               | `server/.../matching/`                                                                                 | Tin mới → `embedding_status=done` trong dưới 1 phút khi server thức; giả lập Gemini lỗi → `pending` và thử lại; giả lập Groq lỗi → vẫn `done`, `ai_caption` null                | 04 §4.1, 4.4, ADR-01    | ✅  | AI (Claude) · [#14](https://github.com/ndkxm/Refound/pull/14) đã vào `main` qua [#16](https://github.com/ndkxm/Refound/pull/16); chạy trên server thật 29/11/2026                                                                             |
| P0-11   | `MatchScorer` + `MatchReasons`                                                                                                                                                                          | S07                 | `server/.../matching/domain/`                                                                          | `MatchScorerTest` có 2 ví dụ tính tay ở 4.2 (0,776 và 0,320) + các ca biên                                                                                                      | 04 §4.2                 | ✅  | AI (Claude) · [#11](https://github.com/ndkxm/Refound/pull/11), vào `main` qua [#16](https://github.com/ndkxm/Refound/pull/16)                                                                                                                 |
| P0-12 ◆ | Tìm kiếm: `POST /search` + màn tìm kiếm (chữ, ảnh)                                                                                                                                                      | P0-08, P0-10, P0-11 | `server/.../matching/`, `src/app/(tabs)/search.tsx`, `src/features/matching/`                          | Kết quả có điểm + lý do; Gemini lỗi → `degraded=true` và app báo; `score-label.test.ts` qua                                                                                     | 04 §4.3                 | 🟡  | AI (Claude): phần server [#15](https://github.com/ndkxm/Refound/pull/15) đã vào `main` qua [#16](https://github.com/ndkxm/Refound/pull/16); màn tìm kiếm [#32](https://github.com/ndkxm/Refound/pull/32) đã vào `main`, chờ thử trên máy thật |
| P0-13   | Chụp bộ ảnh mẫu (30 found, 18 lost, có "bẫy", 4.6) + bộ đánh giá + lệnh seed                                                                                                                            | P0-10, P0-11        | `server/src/test/resources/eval/`, lệnh `--seed`                                                       | `./mvnw test -Dgroups=eval` in top-1, top-5, MRR; `--seed` nạp 48 tin kèm vector có sẵn                                                                                         | 04 §4.6, 09 §9.3        | 🔵  | AI (Claude) · [#23](https://github.com/ndkxm/Refound/pull/23); còn chụp bộ ảnh mẫu (người làm)                                                                                                                                                |
| P0-14   | App quản lý tin của mình (FR-ITEM-05): sửa, đóng, xóa, báo đã tìm thấy (tin mất), gia hạn                                                                                                               | P0-06, P0-08        | `src/app/items/[id]/edit.tsx`, `src/features/items/`                                                   | Trên máy thật chủ tin làm được mọi hành động hợp lệ của bảng 5.1; nút ẩn khi trạng thái không cho phép; 409 báo rõ cho người dùng                                               | FR-ITEM-05, 05 §5.1, 06 | 🟡  | Kiên · [#38](https://github.com/ndkxm/Refound/pull/38) đã vào `main`; chờ thử trên máy thật                                                                                                                                                   |
| P0-15   | Lọc danh mục và thời gian ở "Khám phá" (FR-ITEM-03)                                                                                                                                                     | P0-08               | `src/app/(tabs)/index.tsx`, `src/features/items/hooks/`                                                | Lọc "Tai nghe" trên bản đồ và danh sách được (bước 1 kịch bản 9.3); server đã nhận `category`, `from`, `to`                                                                     | FR-ITEM-03, 06          | 🟡  | Kiên · [#39](https://github.com/ndkxm/Refound/pull/39) đã vào `main`; chờ thử trên máy thật                                                                                                                                                   |

**Mốc tuần 1:** đăng nhập → đăng tin có ảnh → thấy trên bản đồ → tìm bằng chữ ra đúng món, trên máy thật qua server Render; có số top-5 đầu tiên.

### P1 (tuần 2)

| Mã      | Việc                                                                                                                                     | Cần trước           | File chính                                                                                      | Kết quả cần có                                                                             | Thiết kế         | TT  | Người · nhánh / PR                                                                                                                                       |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------------- | --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1-01 ◆ | Migration P1: `match_candidates`, `claims`, `handovers`, `chat_messages`, `notifications`, `push_tokens`, `reports`, `reputation_events` | P0-01               | `db/migration/`                                                                                 | Có hai partial unique index của `claims` như 2.4                                           | 02 §2.2          | ✅  | AI (Claude) · [#22](https://github.com/ndkxm/Refound/pull/22); đã chạy trên Supabase 28/11/2026                                                          |
| P1-02 ◆ | Đối chiếu nền: chấm cặp, upsert `match_candidates`, `GET /items/{id}/matches`, `dismiss`, màn "Món có thể khớp"                          | P0-10, P0-11, P1-01 | `server/.../matching/`, `src/app/items/[id]/matches.tsx`                                        | Ứng viên ≥ 0,45 được lưu; test X7 xanh                                                     | 04 §4.4          | 🔵  | Kiên · `feature/p1-02-doi-chieu`                                                                                                                         |
| P1-03 ◆ | Server thông báo: bảng `notifications`, listener `AFTER_COMMIT`, `ExpoPushClient`, push token, cài đặt từng loại, API đọc/đánh dấu       | P1-01               | `server/.../notification/`                                                                      | Test X16 xanh; transaction rollback thì không push                                         | ADR-08           | ✅  | Kiên · [#43](https://github.com/ndkxm/Refound/pull/43)                                                                                                   |
| P1-04   | App thông báo: đăng ký push token, hộp thư, chạm thông báo mở đúng màn, màn cài đặt thông báo                                            | P0-03, P1-03        | `src/features/notifications/`, `src/app/(tabs)/inbox.tsx`, `src/app/settings/notifications.tsx` | Push đến máy thật khi app đóng (U14); `notification-route.test.ts` qua                     | FR-NOTI-01..03   | 🔵  | Kiên · `feature/p1-04-app-thong-bao`                                                                                                                     |
| P1-05 ◆ | Server claim: `question`, `submit`, `accept`, `reject`, `withdraw`, `cancel`, `dispute`, `GET /claims`, `GET /claims/{id}`               | P0-06, P0-09, P1-01 | `server/.../claim/`                                                                             | Test X9–X12 xanh; hai luồng cùng `accept` → chỉ một thành công                             | 05 §5.2          | ✅  | Kiên · [#40](https://github.com/ndkxm/Refound/pull/40), [#41](https://github.com/ndkxm/Refound/pull/41), [#42](https://github.com/ndkxm/Refound/pull/42) |
| P1-06   | Server bàn giao: `handover-code`, `handover` (quét QR), `manual-complete`, `ReputationService` (+10 khi quét QR)                         | P1-05               | `server/.../claim/`, `server/.../moderation/ReputationService`                                  | Test X13 xanh; mã dùng lần 2 hoặc quá 10 phút → 409                                        | 05 C5b–C6b       | 🔵  | Kiên · `feature/p1-06-ban-giao`                                                                                                                          |
| P1-07   | App claim: nút "Đây là đồ của tôi", danh sách và chi tiết claim, chấp nhận/từ chối, hiện QR, quét QR                                     | P0-08, P1-05, P1-06 | `src/features/claims/` (trừ chat), `src/app/claims/`                                            | `claim-actions.test.ts`, `parse-handover-qr.test.ts` qua; chạy được bước 6–9 kịch bản demo | 09 §9.3          | 🔵  | Kiên · `feature/p1-07-app-claim`                                                                                                                         |
| P1-08   | WebSocket: `WebSocketConfig`, xác thực `CONNECT`, `WsEventPublisher`, `ws-client` ở app                                                  | P0-02               | `server/.../chat/`, `common/WebSocketConfig`, `src/lib/ws-client.ts`                            | Test X20, X21 xanh; chạy qua Render (U6)                                                   | 06 §6.3, ADR-07  | 🔵  | Kiên · `feature/p1-08-websocket`                                                                                                                         |
| P1-09   | Chat: `GET/POST /claims/{id}/messages` + giao diện chat                                                                                  | P1-05, P1-08        | `server/.../chat/`, `src/features/claims/components/chat-*`                                     | Test X14, X15 xanh; tin đến dưới 2 giây khi hai máy online                                 | FR-CLAIM-03      | 🔵  | Kiên · `feature/p1-09-chat`                                                                                                                              |
| P1-10   | Kiểm duyệt: báo cáo, tự chuyển `under_review`, admin khôi phục/gỡ/xử lý tranh chấp/khóa tài khoản, màn admin                             | P0-06, P1-01        | `server/.../moderation/`, `src/app/admin/`                                                      | Test X18, X22 xanh; 3 báo cáo từ 3 người → tin bị ẩn                                       | 05 I10–I12, C8   | 🔵  | Kiên · `feature/p1-10-kiem-duyet`                                                                                                                        |
| P1-11   | Ảnh nhạy cảm (FR-ITEM-07, BR-08): không ký URL cho người không có quyền, job bỏ ảnh, tin `lost` nhạy cảm không có ảnh                    | P0-06, P0-10, P1-05 | `server/.../item/`, `server/.../matching/`                                                      | Test X5 xanh (phần job không gửi ảnh nhạy cảm cho AI đã làm, có test ở P0-10)              | 03 §3.2, 04 §4.1 | 🔵  | Kiên · `feature/p1-11-anh-nhay-cam`                                                                                                                      |
| P1-12   | Báo khớp chủ động (FR-MATCH-06)                                                                                                          | P1-02, P1-03        | `server/.../matching/`, `src/app/items/[id]/index.tsx`                                          | Test X8 xanh; chủ tin mất nhận thông báo                                                   | 04 §4.4          | 🔵  | Kiên · `feature/p1-12-bao-khop`                                                                                                                          |
| P1-13   | Chống trùng (FR-MATCH-04)                                                                                                                | P0-05, P0-07        | `server/.../item/domain/DuplicateRule`, form đăng tin                                           | `DuplicateRuleTest` qua; app hỏi "Vẫn đăng?" và gửi lại với `force=true`                   | 04 §4.5          | 🟡  | AI (Claude) · [#33](https://github.com/ndkxm/Refound/pull/33) đã vào `main`; chờ thử trên máy thật                                                       |
| P1-14   | Hết hạn tin và claim (BR-07, C9) + chạy khi khởi động                                                                                    | P1-03, P1-05, S09   | `server/.../item/`, `server/.../claim/`                                                         | Test tích hợp với `Clock` giả: cảnh báo trước 3 ngày, hết hạn sau 30 ngày                  | 05 I8, I8a, C9   | 🔵  | Kiên · `feature/p1-14-het-han`                                                                                                                           |
| P1-15   | Xóa tài khoản (FR-AUTH-04)                                                                                                               | P0-02, P1-01        | `server/.../auth/`, `src/app/(tabs)/profile.tsx`                                                | Như van-de V16                                                                             | 06 §6.2          | 🟡  | AI (Claude) · [#34](https://github.com/ndkxm/Refound/pull/34) đã vào `main`; chờ thử trên máy thật                                                       |
| P1-16   | Offline nhẹ (NFR-08): persist cache, giữ bản nháp                                                                                        | P0-08               | `src/lib/query-client.ts`                                                                       | Tắt mạng vẫn xem được danh sách đã tải; gửi lỗi không mất nội dung                         | 08 §8.1          | 🟡  | AI (Claude) · [#35](https://github.com/ndkxm/Refound/pull/35) đã vào `main`; chờ thử tắt mạng trên máy thật                                              |

**Mốc tuần 2:** chạy trọn kịch bản demo 9.3 trên 2 máy; mọi test X1–X23 xanh.

**Điểm cắt P2:** Thứ Hai tuần 3, 12:00. Chưa đạt mốc tuần 2 → mọi việc P2 chuyển ✂.

### P2 (tuần 3, chỉ khi qua điểm cắt)

| Mã    | Việc                                   | Cần trước             | File chính                                 | Kết quả cần có                                    | Thiết kế   | TT  | Người · nhánh / PR |
| ----- | -------------------------------------- | --------------------- | ------------------------------------------ | ------------------------------------------------- | ---------- | --- | ------------------ |
| P2-01 | Bản đồ nhiệt (FR-HEAT-01)              | Điểm cắt              | `GET /stats/heatmap`, lớp heatmap MapLibre | Chỉ hiện ô có ≥ 3 tin                             | 06 §6.2 P2 | ⬜  |                    |
| P2-02 | Nhãn QR dán đồ (FR-TAG-01)             | P2-01 hoặc người rảnh | bảng `tags`, `/tags/*`                     | Quét nhãn → chủ nhận tin nhắn, không lộ danh tính | 10 §10.4   | ⬜  |                    |
| P2-03 | Nhãn NFC (FR-TAG-02)                   | D4                    |                                            |                                                   | van-de V19 | ✂   |                    |
| P2-04 | Nhắc quên đồ bằng geofence (FR-GEO-01) | D4                    |                                            |                                                   | van-de V19 | ✂   |                    |
| P2-06 | Tìm địa chỉ trên bản đồ (ngoài đề cương, Kiên yêu cầu) | P1 | `src/features/items/components/place-search.tsx`, `explore-map.tsx`, `location-picker.tsx` | Gõ địa chỉ, chọn kết quả thì bản đồ bay tới đó, ở Khám phá và màn chọn vị trí | `docs/superpowers/specs/2026-12-13-tim-dia-chi-ban-do-design.md` | 🔵 | Kiên + AI · `feature/tim-dia-chi-ban-do` |
| Mã    | Việc                                                               | Cần trước             | File chính                                                             | Kết quả cần có                                                                         | Thiết kế                                               | TT  | Người · nhánh / PR             |
| ----- | ------------------------------------------------------------------ | --------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------ | --- | ------------------------------ |
| P2-01 | Bản đồ nhiệt (FR-HEAT-01)                                          | Điểm cắt              | `GET /stats/heatmap`, lớp heatmap MapLibre                             | Chỉ hiện ô có ≥ 3 tin                                                                  | 06 §6.2 P2                                             | ⬜  |                                |
| P2-02 | Nhãn QR dán đồ (FR-TAG-01)                                         | P2-01 hoặc người rảnh | bảng `tags`, `/tags/*`                                                 | Quét nhãn → chủ nhận tin nhắn, không lộ danh tính                                      | 10 §10.4                                               | ⬜  |                                |
| P2-03 | Nhãn NFC (FR-TAG-02)                                               | D4                    |                                                                        |                                                                                        | van-de V19                                             | ✂   |                                |
| P2-04 | Nhắc quên đồ bằng geofence (FR-GEO-01)                             | D4                    |                                                                        |                                                                                        | van-de V19                                             | ✂   |                                |
| P2-05 | Tab Chat: danh sách cuộc trò chuyện (ngoài đề cương, Kiên yêu cầu) | P1-09, P2-02          | `server/.../chat/`, `src/app/(tabs)/chats.tsx`, `src/features/claims/` | Mở lại được mọi cuộc chat, kể cả chat nhãn QR sau khi xóa hết thông báo; test X30 xanh | `docs/superpowers/specs/2026-12-13-tab-chat-design.md` | 🔵  | Kiên + AI · `feature/tab-chat` |
| P2-07 | Thông báo từng tin nhắn kèm tên người gửi (ngoài đề cương, Kiên yêu cầu) | P2-05 | `server/.../notification/`, `server/.../chat/`, `src/features/notifications/` | Rời app hay vuốt tắt app vẫn có popup cho mỗi tin nhắn tới, không lộ nội dung | ADR-08 | 🔵 | Kiên + AI · `feature/thong-bao-tin-nhan` |

### Hoàn thiện (tuần 3)

| Mã  | Việc                                                                                        | Cần trước | File chính                    | Kết quả cần có                                       | Thiết kế         | TT  | Người · nhánh / PR |
| --- | ------------------------------------------------------------------------------------------- | --------- | ----------------------------- | ---------------------------------------------------- | ---------------- | --- | ------------------ |
| H01 | Hiệu chỉnh `c0`, `c1`, trọng số trên bộ mẫu                                                 | P0-13     | `MatchWeights`                | Số top-5 cuối ≥ 70% (G1) hoặc ghi rõ vì sao chưa đạt | 04 §4.6          | ⬜  |                    |
| H02 | Rà quyền theo ma trận 3.2 (người **không** viết endpoint đọc lại từng endpoint)             | P1 xong   | toàn server                   | Danh sách endpoint đã rà + lỗi tìm được              | 03               | ⬜  |                    |
| H03 | APK phát hành: khóa ký, SHA của khóa release vào Firebase, `EXPO_PUBLIC_API_URL` trỏ Render | P0-03     | `app.config.ts`, `eas.json`   | APK cài trên 2 máy, đăng nhập Google được            | ADR-05           | ⬜  |                    |
| H04 | Phương án dự phòng demo: màn đổi URL server ẩn, chạy server trên laptop cùng Wi-Fi          | P0-03     | `src/app/settings/server.tsx` | Chuyển sang server laptop trong dưới 1 phút          | 07 §7.5          | ⬜  |                    |
| H05 | Tập kịch bản demo 2 lần; `pg_dump --schema=refound` trước buổi demo                         | H03, H04  |                               | Hai lần liền không lỗi, mỗi lần 5–7 phút             | 09 §9.3, 07 §7.6 | ⬜  |                    |
| H06 | Báo cáo đồ án + khai báo dùng AI                                                            | —         |                               | Theo quy định môn                                    | AGENTS.md        | ⬜  |                    |

### Phát hành CH Play (D14)

Thiếu mục nào trong nhóm này thì Google Play không duyệt hoặc gỡ app (theo chính sách Google Play nhóm biết đến 23/11/2026, **đọc lại trang chính sách hiện hành trước khi làm**). Vì D14, **P1-15 không được cắt** (mục "Hạ ưu tiên" ở 10-ke-hoach-3-tuan.md). Ngoài các việc này, server trên Render free ngủ sau 15 phút (lần gọi đầu > 1 phút) và hạn mức miễn phí của Gemini, Groq, Supabase chỉ đủ vài chục người: không chặn duyệt nhưng nhóm phải chấp nhận hoặc trả phí.

| Mã    | Việc                                                                                                                                                      | Cần trước         | File chính                                                                                      | Kết quả cần có                                                                                                                                                          | Thiết kế          | TT  | Người · nhánh / PR                                                                                 |
| ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | --- | -------------------------------------------------------------------------------------------------- |
| R01 ◆ | Tài khoản Google Play Console (cá nhân hoặc tổ chức), xác minh danh tính, phí 25 USD                                                                      | D14               | (Play Console)                                                                                  | Tạo được app trong Console                                                                                                                                              | —                 | ⬜  |                                                                                                    |
| R02   | Chính sách quyền riêng tư + trang web xóa tài khoản (URL công khai)                                                                                       | D14               | trang web tĩnh (GitHub Pages)                                                                   | Khai: ảnh, mô tả gửi Gemini/Groq (gói miễn phí của Gemini cho Google dùng dữ liệu để cải thiện sản phẩm), vị trí, Firebase; trang xóa tài khoản dẫn người dùng xóa được | BR-04, FR-AUTH-04 | 🔵  | AI (Claude) · [#24](https://github.com/ndkxm/Refound/pull/24); còn điền tên nhóm, email, bật Pages |
| R03   | Chặn người dùng (FR mới): không thấy tin, không nhận claim, không chat với người đã chặn                                                                  | D14, P1-05, P1-09 | `server/.../moderation/`, lọc ở `item`, `matching`, `claim`; app (nút chặn, màn danh sách chặn) | Test truy cập chéo: người bị chặn không claim, không chat được                                                                                                          | 03 §3.5, 05 C10   | ⬜  |                                                                                                    |
| R04   | Màn đồng ý điều khoản sử dụng lần đầu đăng nhập (cấm nội dung vi phạm, có kiểm duyệt)                                                                     | D14, P0-03        | `UserStatusFilter`, `POST /me/terms`, `src/app/(auth)/*`                                        | Chưa đồng ý thì không vào app được                                                                                                                                      | 03 §3.5           | ⬜  |                                                                                                    |
| R05   | Bản build AAB: profile `production` trong `eas.json`, Play App Signing, thêm **SHA-1 của khóa Play** vào Firebase, kiểm `targetSdk` đạt yêu cầu hiện hành | H03, R01          | `eas.json`, `app.config.ts`, (console Firebase)                                                 | Bản tải từ Play đăng nhập Google được                                                                                                                                   | ADR-05            | ⬜  |                                                                                                    |
| R06 ◆ | Thử nghiệm kín: ≥ 12 người tham gia liên tục 14 ngày (bắt buộc với tài khoản cá nhân mới), rồi xin lên bản chính thức                                     | R05               | (Play Console)                                                                                  | Google cho phép phát hành bản chính thức                                                                                                                                | —                 | ⬜  |                                                                                                    |
| R07   | Điền Play Console: An toàn dữ liệu (Data safety), xếp hạng nội dung, quyền vị trí/máy ảnh, ảnh chụp màn hình, mô tả tiếng Việt                            | R02, R05          | (Play Console)                                                                                  | Không còn mục báo thiếu trong Console                                                                                                                                   | —                 | ⬜  |                                                                                                    |

### Tin giấy tờ (D15)

Ngoài đề cương, chốt theo D15. Thiết kế ở `docs/kien-truc/13-giay-to.md`. G01 sửa `ItemAccess` (đang ở P1-11) và G02 sửa `matching`: báo người đang giữ các file đó trước khi nhận. G04 thêm thư viện native: báo nhóm trước, cả nhóm build lại development build sau khi gộp.

| Mã  | Việc                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Cần trước                       | File chính                                                                                                    | Kết quả cần có                                                                                                                                                                          | Thiết kế            | TT  | Người · nhánh / PR                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- | --- | ----------------------------------- |
| G01 | Server: migration (`items.public_images`, `items.id_hint`, bảng `item_identifiers`, `match_candidates.source = 'identity'`, `item_images.cover_full_path`/`cover_thumb_path`), nhận phần `coverFull`/`coverThumb`, `IdentityNormalizer`, `IdHint`, `POST`/`PATCH /items` nhận `publicImages` + `identity`, DTO thêm `idHint`, `publicImages`, `hasIdentity`, `ItemAccess` trả bản ảnh được xem (`ORIGINAL`/`COVER`/`NONE`), `ItemViews` ký URL theo đó | D15, P1-11                      | `db/migration/`, `server/.../item/`, `docs/setup.md`                                                          | `IdentityNormalizerTest`, `IdHintTest`, ca mới ở `ItemAccessRulesTest`, `CreateItemIT` xanh; biến `IDENTITY_HMAC_KEY` ghi trong `docs/setup.md` và đã đặt trên Render                   | 13 §13.2–13.5       | 🔵  | Kiên · `feature/g01-giay-to-server` |
| G02 | Đối chiếu theo nhận diện kín: `IdentityMatcher` chạy sau commit khi tạo/sửa tin nhạy cảm, bỏ lọc khoảng cách và thời gian, trùng cả hai thì báo ngay                                                                                                                                                                                                                                                                                                   | G01, P1-02, P1-12               | `server/.../matching/`                                                                                        | `IdentityMatchIT` xanh (trùng cả hai cách 5 km, 10 ngày vẫn báo; chỉ trùng số thì lưu, không push; chặn nhau thì không có ứng viên)                                                     | 13 §13.4            | 🔵  | Kiên · `feature/g01-giay-to-server` |
| G03 | App: chọn Ẩn/Hiện ảnh (cảnh báo, màn vẽ che của G04, xem lại, tick xác nhận), gửi bản che, ô họ tên + 4 ký tự cuối, câu hỏi kín điền sẵn, hiện `idHint` ở danh sách/chi tiết/tìm kiếm, cảnh báo khi đăng ví, balo                                                                                                                                                                                                                                      | G01, G04, P0-07, P0-08          | `src/features/items/` (`photo-picker.tsx`, `item-form-schema.ts`, form, thẻ tin), `src/app/items/new.tsx`     | `item-form-schema.test.ts` có ca mới; trên máy thật: đăng thẻ SV ẩn ảnh, rồi máy khác đăng tin mất cùng họ tên + số và nhận được thông báo                                              | 13 §13.2–13.4, 13.8 | 🔵  | Kiên · `feature/g01-giay-to-server` |
| G04 | Màn vẽ che bằng `react-native-svg` (không thêm thư viện); bút vẽ tay (3 độ dày, mỏng nhất 3% cạnh ảnh), ô chữ nhật, hoàn tác, xóa hết; gửi nét che, server vẽ bản che 1024/512 px                                                                                                                                                                                                                                                                      | D15, báo nhóm (thư viện native) | `package.json`, `src/features/items/components/cover-editor.tsx`, `src/features/items/utils/cover-strokes.ts` | `cover-strokes.test.ts` qua; trên máy thật vẽ mượt, bản xuất đúng 1024 px và khớp với lúc vẽ; ghi vào Ghi chú cách mã hóa JPEG (có tham số chất lượng không) và APK nặng thêm bao nhiêu | 13 §13.2            | 🔵  | Kiên · `feature/g01-giay-to-server` |

## Ghi chú theo việc

Thêm mục `### <mã việc>` khi xong việc: đã làm khác thiết kế ở đâu, số đo, lệnh cần chạy, nợ kỹ thuật. Giữ ngắn.

### S01

- Kiên giao AI chốt thay nhóm theo hướng tối ưu: ADR-01, 03, 04, 07, 10, 11, 13, 14, 16, 17, 18 giữ nguyên như đề xuất. ADR-09 vẫn chờ số đo (D6); ADR-02 Kiên chốt riêng ngày 23/11/2026 (D5); ADR-15 là giả định, nhóm trưởng xin duyệt đề tài trước P1.
- **Đổi so với đề xuất:** ADR-08 luôn gửi Expo Push (nếu loại thông báo đang bật) kể cả khi người nhận đang nối WS; app đang mở thì tự ẩn banner. Lý do: Android giữ socket vài phút sau khi chuyển nền nên cách cũ làm mất thông báo. Đã sửa theo: `06-api.md` 6.3, sơ đồ trong `01-tong-the.md`. Ảnh hưởng P1-03 (server bớt tra `SimpUserRegistry`) và P1-04 (app thêm handler ẩn banner khi đang mở).
- BRD mục 9 sửa theo ADR-11.
- Cả nhóm nên đọc lại `11-adr.md` khi duyệt PR; ai phản đối ADR nào thì mở lại trong PR.

### S02

- Làm trước S01 theo yêu cầu của nhóm. Đã sửa: `docs/yeu-cau-nghiep-vu.md` (v0.2: FR-AUTH-01, 5.1, 5.2, 7.6, BR-04, NFR-09, mục 12, A1, R4, R11, Q3/Q5/Q6/Q7), `docs/ke-hoach.md`, `AGENTS.md` (bỏ cột phụ trách, thêm module `moderation`, `./mvnw verify`, thay "sheet" bằng file này), `docs/setup.md` (session pooler, Firebase Auth, `FIREBASE_PROJECT_ID`, health path).
- Vòng đời trạng thái mục 9 của BRD đã sửa theo ADR-11 trong S01.

### S03

- 22/11/2026: đã xóa hai biến `EXPO_PUBLIC_SUPABASE_*` khỏi `.env` máy Kiên. Các máy khác tự xóa rồi báo trong nhóm.

### S04

- 22/11/2026: project region `ap-south-1` (Mumbai, không phải Singapore; chậm hơn vài chục ms mỗi truy vấn, chấp nhận). Postgres 17.11, `vector` 0.8.2 và `postgis` 3.3.7 ở schema `extensions`, bucket `item-images` private, `max_connections` = 60.
- Server trên máy local nối qua session pooler thành công: `/api/v1/health?db=true` → `{"status":"up","db":"up"}`; Flyway đã tạo schema `refound` + `flyway_schema_history` trên Supabase.
- `anon` và `authenticated` không có quyền `USAGE` trên `refound` (lớp phòng thủ thứ hai của ADR-10 có sẵn, không cần `revoke`).
- Bí mật của server khi chạy local để trong `server/.env` (mẫu `server/.env.example`), xem `docs/setup.md`.
- Render nên chọn region Singapore (gần Mumbai nhất).

### S05

- 22/11/2026 (Kiên): bật Google trong Firebase Auth, khai SHA-1 (khóa debug local và khóa EAS), tải `google-services.json` mới, có Web client ID. Project EAS `@kiennd711/refound`, `projectId` điền tay trong `app.config.ts`.
- U18 mới đối chiếu tài liệu (xem `12-dieu-chua-chac.md`). Hai điểm P0-02 cần biết:
  - Tài liệu Firebase chỉ ghi URL khóa dạng X.509; URL dạng JWK mà ADR-05 dùng không có trong tài liệu nhưng chạy được và trả **cùng các khóa** (đã so `kid` ngày 22/11/2026). Giữ JWK vì `NimbusJwtDecoder.withJwkSetUri` đọc thẳng được.
  - Claim `firebase.sign_in_provider` **không** nằm trong danh sách claim bắt buộc của tài liệu. Chỉ bắt buộc claim này sau khi P0-03 giải mã token thật thấy nó; nếu thiếu thì bỏ kiểm tra (chỉ bật mỗi Google nên vẫn an toàn).

### S06

- 23/11/2026: cài bằng `npx expo install` mọi gói ở 8.1, thêm `@tanstack/react-query-persist-client` (cần cho persist cache). `npx expo install --check` báo khớp SDK 58; `npx expo config --type prebuild` nhận đủ plugin.
- 23/11/2026 (sau): thêm `expo-device`, `@react-native-community/netinfo`, `react-native-keyboard-controller` (rà P0–P2 thấy còn thiếu, tránh build lại). `react-native-view-shot` + `expo-sharing` cho FR-TAG-01 (P2) chưa cài.
- 23/11/2026: build EAS đầu tiên lỗi `:react-native-firebase_auth:compileDebugKotlin`: `firebase-auth` 25 (BOM 35.0.2 của `@react-native-firebase` 27.1.1) biên dịch bằng Kotlin 2.4, SDK 58 mặc định Kotlin 2.2. Sửa bằng `expo-build-properties` đặt `android.kotlinVersion: '2.3.21'` (Expo hỗ trợ Kotlin ≥ 2.3).
- 23/11/2026: `eas.json` thêm `environment` (biến môi trường EAS) cho cả ba profile; `preview` và `production` build APK để cài thẳng lên máy (R05 sẽ đổi `production` sang AAB cho CH Play). `server/.gitignore` thêm `.env`.
- Plugin trong `app.config.ts`: MapLibre, secure-store, `@react-native-firebase/app` + `auth`, google-signin, `expo-location` / `expo-camera` / `expo-image-picker` (chuỗi xin quyền tiếng Việt, tắt micro).
- **Chưa cài `openapi-typescript`**: bản 7.13 đòi peer `typescript@^5`, repo dùng TypeScript 6. Khi cần sinh `src/types/api.d.ts` thì chạy `npx openapi-typescript@7 …` không cài vào repo.
- npm chặn script postinstall của `@firebase/util`, `protobufjs` (chính sách install-scripts mới của npm); chưa thấy ảnh hưởng, nếu build lỗi thì `npm install-scripts approve <gói>`.
- Còn lại (người làm): `npx expo run:android` (hoặc EAS development build) trên máy thật, mở được app; báo cả nhóm `git pull` + `npm ci` + build lại. Lúc đó biết U13, U17 có đúng không.
- 28/11/2026: development build chạy trên máy thật, đăng nhập Google qua `@react-native-firebase` + google-signin được mà không sửa `android/` (U17 đúng). Còn thử bản đồ (U13), camera, `Intl` múi giờ (U11).

### S07

- Spring Boot **3.5.16** (bản 3.x cuối; start.spring.io giờ chỉ tạo 4.x nên `pom.xml` viết tay). Có sẵn web, security, websocket, validation, jdbc, flyway, postgresql để số đo U5 sát thực tế.
- `GET /api/v1/health` không chạm DB (dùng cho health check của Render); `?db=true` chạy `select 1`, DB lỗi → 503 `{"status":"up","db":"down"}`.
- `SecurityConfig` tối thiểu: chỉ mở `/health`, còn lại trả 403. P0-02 thay bằng cấu hình JWT.
- Số đo local (`docker run -m 512m --cpus=0.1`, Postgres 16 cạnh bên): sẵn sàng sau **77 s** (Spring báo 65 s), RSS **120 MiB**, 6 request `?db=true` đồng thời đều 200, không OOM. Trên 60 s nên khi đo Render nếu sát 90 s thì thử `spring.main.lazy-initialization=true` (7.5).
- Còn lại (người làm): tạo Web Service trên Render theo `docs/setup.md`, để ngủ 20 phút rồi đo `curl -w '%{time_total}'` 3 lần, ghi U4, U6, cập nhật U5 và D6.
- Lệnh: `cd server && ./mvnw spring-boot:run` cần Postgres ở `localhost:5432` hoặc `DATABASE_URL`; `docker build -t refound-server server`.

### S08

- 23/11/2026: Kiên bỏ việc này (D12). Không thử model trước; chụp bộ ảnh mẫu chuyển sang P0-13, ngưỡng `c0`, `c1` hiệu chỉnh lúc đó.

### S09

- `.github/workflows/ci.yml`: job `app` (Node 24, `npm ci`, `npm run check`) và `server` (Java 21, `./mvnw -B verify`).
- `.github/workflows/health-cron.yml`: 01:00 UTC mỗi ngày gọi `$SERVER_URL/api/v1/health?db=true`, chờ tối đa 120 s, thử 3 lần; chạy tay được (workflow_dispatch). Cần đặt biến repo `SERVER_URL` sau S07.
- Workflow đã gộp `main`; 30/11/2026 chưa xác nhận được check đã chạy trên PR. Đủ ✅ khi một PR hiện check xanh và cron chạy thành công một lần.

### S10

- `server/src/test/java/com/refound/support/TestDatabase.java`: container `supabase/postgres:17.12.0.002` cho test `*IT`, dùng bằng `@Import(TestDatabase.class)`. `TestDatabaseIT` kiểm Flyway chạy và có `vector`, `postgis` (U9 đúng). `./mvnw verify` qua: 4 unit + 1 IT.
- Test kết nối bằng `supabase_admin` (superuser), production dùng `postgres` qua pooler: migration cần quyền superuser thì sẽ qua test nhưng có thể lỗi trên Supabase, P0-01 phải chạy thử trên Supabase thật.
- Máy dùng engine không phải Docker Desktop (ví dụ Kiri, báo version 0.2.0): chạy `TESTCONTAINERS_RYUK_DISABLED=true TESTCONTAINERS_CHECKS_DISABLE=true ./mvnw verify`, và `DOCKER_HOST` trỏ đúng engine. CI Ubuntu không cần.
- `FakeFirebaseIdp` (23/11/2026): sinh khóa RSA, phục vụ JWKS ở `http://127.0.0.1:<cổng>/jwks`, ký ID token RS256 với claim giống Firebase; có `tokenSignedByOtherKey` cho ca sai khóa. Không thêm thư viện (JDK `HttpServer` + `Signature`). `FakeFirebaseIdpTest` kiểm chính nó. `./mvnw verify` qua: 5 unit + 1 IT.
- `TestUsers` cần `JwtIssuer` nên chuyển sang P0-02; chạy migration P0 trong test thuộc P0-01.

### P0-01

- `V202611230900__core_p0.sql` lấy nguyên SQL ở 02 §2.4, **sửa một lỗi**: `items_radius_ck` cũ cho qua tin `lost` có `radius_m = null` (`NULL OR false` = `NULL`, CHECK coi là đạt). Thêm `radius_m is not null`; 02 §2.4 đã sửa theo.
- Thêm 3 ràng buộc ngoài thiết kế (02 §2.4 đã sửa theo): `items_claimed_found_ck` (chỉ tin `found` được `claimed`, I3), `items_closed_reason_ck` (`closed` phải có `closed_reason`, I7/I12: admin gỡ tin cũng phải ghi lý do), unique `nulls not distinct (item_id, source, image_id)` trên `item_embeddings` (job chạy lại không sinh vector trùng; job phải xóa vector cũ trước khi ghi, như I2).
- `CoreP0MigrationIT`: 14 danh mục (3 nhạy cảm), chèn tin + vector 768 được, ràng buộc bán kính, 3 ràng buộc trên, vector sai số chiều bị từ chối. `./mvnw verify` qua: 5 unit + 14 IT.
- Cho P0-05/P0-06: lọc `bbox` của `GET /items` theo `public_location`, không theo `location` (lọc theo vị trí chính xác thì thu nhỏ khung dần là dò ra điểm thật, trái BR-11). Sửa tin sang danh mục nhạy cảm: xóa cả `ai_caption` (BR-08) và đặt `embedding_attempts = 0`.
- 23/11/2026: đã chạy trên Supabase thật bằng `./mvnw spring-boot:run` (user `postgres` qua session pooler, không cần superuser): Flyway áp `202611230900` thành công, `categories` 14 dòng (3 nhạy cảm), đủ CHECK mới. **Từ giờ không sửa file migration này**, cần đổi thì thêm migration mới.

### P0-02

- Nhánh tách từ `feature/p0-01-migration` (cần bảng `users`): gộp PR P0-01 trước.
- **Thêm thư viện** `spring-boot-starter-oauth2-resource-server` (ADR-05, 3.3 đã chỉ định `NimbusJwtDecoder`). Không thêm gì khác.
- Đúng thiết kế: `POST /auth/firebase`, `GET/PATCH /me`, `PUT /me/avatar`, `GET /users/{id}`; JWT HS256 7 ngày; lỗi là `ProblemDetail` + `code` (06 §6.1), cả lỗi 401/403 từ filter.
- Khác / thêm so với thiết kế:
  - `UserStatusFilter` đọc `status` **và `role`** trong cùng một truy vấn theo khóa chính; quyền lấy từ DB chứ không từ claim `role` của JWT, nên khóa hoặc hạ quyền admin có tác dụng ngay.
  - `firebase.sign_in_provider`: thiếu thì cho qua, có mà khác `google.com` thì 401 (ghi chú S05). P0-03 giải mã token thật rồi quyết có bắt buộc không.
  - `/auth/**` bỏ qua header `Authorization` (app còn giữ JWT hết hạn vẫn đăng nhập lại được).
  - `StorageClient` + `SupabaseStorageClient` đặt ở `common/storage` (không phải `item/infrastructure` như 8.2) vì ảnh đại diện cần trước; **P0-05 dùng lại**, có sẵn `upload` và `signedUrls` (ký theo lô, U12 đúng).
  - Ảnh đại diện ở `avatars/{userId}.jpg` trong bucket `item-images`, ghi đè ảnh cũ. Kiểm JPEG bằng byte đầu (`FF D8 FF`), không tin `Content-Type`. Storage lỗi khi ký URL thì `avatarUrl = null`, không làm hỏng request.
  - `MeDto`: `id, displayName, avatarUrl, role, reputation, authProvider ("google"), notificationPrefs` (thiếu khóa trong jsonb thì coi là bật). Không trả `firebaseUid` cho ai cả.
- Test (`./mvnw verify` qua: 23 unit + 41 IT): `FirebaseTokenVerifierTest` (X23 mức hàm), `JwtIssuerTest`, `AuthAccessTest` (X23 qua HTTP với `FirebaseTokenVerifier` thật + `FakeFirebaseIdp`), `MeAccessTest` (X17, X19, JWT hết hạn/sai khóa, `/admin/**`). Đã thử phá `UserStatusFilter` thì X19 đỏ.
- **Mọi test `*IT` / `*AccessTest` dùng `@IntegrationTest`** (`support/`): cùng một bộ cấu hình nên dùng chung một context và một container. Có sẵn `TestUsers` (`a()`, `b()`, `c()`, `admin()`, `setStatus`, `setRole`), `FakeStorage`, `FakeFirebase.IDP`. Giá trị cấu hình test ở `src/test/resources/config/application.yml`.
- Đã chạy server thật với `server/.env`: khởi động được, `/me` không token và `/auth/firebase` token rác đều trả 401 đúng định dạng. **Chưa thử token Google thật** (cần app, P0-03).
- Windows: dừng `./mvnw spring-boot:run` chạy nền có thể để sót tiến trình java giữ cổng 8080; kiểm `netstat -ano | findstr :8080`.

### P0-09

- 23/11/2026 (AI): `item/domain` (`ItemType`, `ItemStatus`, `ItemAction`, `ItemStateMachine`, `ItemAccess`), `claim/domain` (`ClaimStatus`, `ClaimAction`, `ClaimStateMachine`, `ClaimAccess`, `AttemptPolicy`, `HandoverCode`), `common/InvalidTransitionException` (409 `INVALID_STATE`, kèm `from`, `action`), `common/Viewer` + `CurrentUser.viewer(...)` (quyền admin lấy từ authority do `UserStatusFilter` gán theo DB).
- Test kiểm **mọi tổ hợp** (trạng thái × hành động × loại): tổ hợp có trong bảng 5.1/5.2 ra đúng đích, còn lại đều ném. Unit test của `*Access` đặt tên `*AccessRulesTest` vì `*AccessTest` được Failsafe coi là test tích hợp.
- Khác / thêm so với thiết kế:
  - C4b tách thành `AUTO_CANCEL` (tin hết hạn → `cancelled`) và `AUTO_REJECT` (tin bị đóng/gỡ, hoặc claim khác đã bàn giao → `rejected`), vì bảng 5.1 ghi hai đích khác nhau.
  - I5 dùng chung `HANDOVER_DONE` cho tin `lost` liên kết (`open → returned`).
  - Điều kiện "không có claim accepted" của I2, I7, I13 không cần tham số: có claim accepted thì tin là `claimed` mà `claimed` không có trong ba dòng đó.
  - `ItemAccess.view`: tin đã xóa mềm ẩn cả với tác giả (chỉ admin thấy). Claimant được chấp nhận xem vị trí chính xác và ảnh nhạy cảm qua `ClaimDto` (P1-05), nên `ItemAccess` không có tham số claim.
  - `ClaimAccess.requireCanSubmit`: thứ tự lỗi 404 (tin không được thấy) → 403 (tin của mình X9, admin, tin lost của người khác X10) → 409 (tin không `found`/`open`). Phần cần DB (claim mở trùng, BR-05, chặn) để cho P1-05.
  - `HandoverCode`: 16 byte ngẫu nhiên base64url (22 ký tự), DB lưu sha256 hex, so bằng `MessageDigest.isEqual`, hết hạn tính cả đúng thời điểm `expiresAt`.
- `ApiException` thêm `properties` (đưa vào ProblemDetail, ví dụ `errors`, `retryAfterSeconds`) và các hàm `forbidden`, `invalidState`, `validation(List<FieldError>)`.

### P0-11

- 23/11/2026 (AI): `matching/domain` (`MatchWeights`, `MatchScorer`, `MatchReasons`), `matching/application/MatchingConfig` (tạo `MatchWeights` lúc khởi động: tổng trọng số ≠ 1, `c0 ≥ c1`, λ/τ ≤ 0 hoặc ngưỡng lưu > ngưỡng thông báo thì server không lên).
- `MatchScorerTest`: ví dụ 1 (0,776) và 2 (0,320) của 4.2 khớp tới 3 chữ số, cùng các biên `cos ≤ c0`, `cos ≥ c1`, `d = r`, `Δh = 0`, thiếu dữ liệu (null, NaN) cho thành phần bằng 0.
- Khác / thêm so với thiết kế:
  - `MatchScorer.Input` nhận Δh có dấu; lý do thời gian khi Δh ≤ 0 ghi "Nhặt gần thời điểm mất" thay vì "Nhặt -10 giờ sau khi mất" (lọc cứng cho phép nhặt trước giờ mất tới 24 h).
  - Bán kính null coi là 0 (tìm kiếm không chọn bán kính).
  - Lý do vị trí dùng đúng câu ở 4.2 ("Trong khu vực bạn mất", "Cách khu vực mất … m"), kể cả khi người nhặt tìm tin mất; nếu cần câu trung tính cho chiều đó thì sửa ở `MatchReasons`.

### P0-05

- 23/11/2026 (AI): `POST /items` (multipart), `GET /categories`; `item/domain` (`Item`, `ItemImage`, `Category`, `ItemRules`, `LocationRounding`, `PostingLimit`), `item/infrastructure` (`ItemRepository`, `CategoryRepository` đọc một lần rồi giữ trong bộ nhớ), `item/application` (`ItemService`, `ItemViews`, `ItemDtos`). Dùng lại `StorageClient` của P0-02.
- Luồng: kiểm dữ liệu (trả mọi lỗi một lượt trong `errors`) → kiểm BR-09 → upload ảnh → một transaction: khóa dòng `users` của người đăng (`for update`), đếm lại BR-09, ghi `items`, `item_images`, `verification_secrets`. Storage lỗi → 503 `STORAGE_UNAVAILABLE`, DB không có gì.
- **Hợp đồng cho app (P0-07), đã sửa 06 §6.2:** phần `data` là chuỗi JSON, không cần Content-Type (FormData của React Native gửi chuỗi không kèm header); ảnh gửi bằng phần tên `full` và `thumb` lặp lại (không phải `full[]`), cặp thứ i là ảnh vị trí i. Thời điểm phải có múi giờ (`2026-11-20T09:00:00+07:00`), thiếu múi giờ → 400. Response 201 `ItemOwnerDto`: `exactLocation`, `publicLocation`, `images[{id, position, fullUrl, thumbUrl}]`, `sensitive`, `embeddingStatus`, thời điểm dạng `+07:00`.
- Khác / thêm so với thiết kế:
  - Mã lỗi mới 503 `STORAGE_UNAVAILABLE` (đã thêm vào bảng 06 §6.1).
  - Độ dài chữ đếm theo code point như `char_length` (emoji là 1 ký tự), bỏ ký tự NUL (Postgres từ chối `U+0000`), chuỗi chỉ có khoảng trắng coi như không gửi.
  - `happenedAt` không được sau thời điểm hiện tại quá 10 phút (lệch đồng hồ máy). Thiếu `lat` hoặc `lng` coi như không có vị trí (không âm thầm thành 0).
  - BR-09 đếm cả tin đã xóa; 429 kèm `retryAfterSeconds` = thời gian tới khi đủ tin cũ ra khỏi cửa sổ 24 giờ.
  - Ảnh > 1 MB → 413 ở cả Tomcat lẫn service; không phải JPEG (đọc byte đầu) → 400 với `field` = `full[i]`/`thumb[i]`.
  - Đường dẫn ảnh: `items/{itemId}/{vị trí}.jpg` và `items/{itemId}/{vị trí}_thumb.jpg`. id tin sinh ở server trước khi upload.
  - `spring.datasource.hikari.connection-init-sql: set search_path to refound, extensions` để gọi PostGIS/pgvector không cần tiền tố, kể cả với kết nối Testcontainers (không có `currentSchema`).
  - Chưa làm `?force=` và luật chống trùng: thuộc P1-13.
- Nợ: thua cuộc đua BR-09 sau khi đã upload thì ảnh thành rác trên Storage (rất hiếm, có comment `shortcut` trong `ItemService`). Chưa chạy `POST /items` với Supabase Storage thật (upload thật đã thử ở P0-02, U12); thử khi P0-07 có màn đăng tin.
- Test: `ItemRulesTest`, `LocationRoundingTest` (ví dụ 2.3), `PostingLimitTest`, `CreateItemIT` (12 ca: tin found/lost, kinh độ/vĩ độ không bị đảo, phần `data` không Content-Type có tiếng Việt, liệt kê mọi lỗi, JSON hỏng, tin mất thẻ có ảnh, ảnh không phải JPEG/thiếu cặp/quá 4 ảnh, ảnh > 1 MB → 413, tin thứ 11 → 429, Storage lỗi → 503 không ghi DB, `/categories`).

### P0-06

- 23/11/2026 (AI): `GET /items`, `GET /items/{id}`, `GET /me/items`, `PATCH /items/{id}`, `POST /items/{id}/close`, `/mark-found`, `/renew`, `DELETE /items/{id}`, `GET /items/{id}/secret`. Đọc ở `ItemQueryService`, ghi ở `ItemService`; mọi hành động: tải tin → `ItemAccess` (404/403) → `ItemStateMachine` (409) → `UPDATE ... WHERE status = :cũ` (0 dòng → 409).
- **Hợp đồng cho app (P0-07, P0-08):**
  - Chi tiết: tác giả và admin nhận `ItemOwnerDto` (có `exactLocation`, `embeddingStatus`, `closedReason`), người khác nhận `ItemPublicDto` (chỉ `publicLocation`; tin nhạy cảm `images: []`). Phân biệt bằng `authorId` hoặc có `exactLocation` hay không.
  - Danh sách: `{items, nextCursor}`; `nextCursor` là chuỗi mờ (mã hóa thời điểm + id), null là hết. `limit` 1–50, mặc định 20. `from`/`to` là ISO-8601 có múi giờ, dấu `+` phải viết `%2B` trong URL. `bbox=minLng,minLat,maxLng,maxLat`.
  - `GET /items` chỉ trả tin `open` (FR-ITEM-03 "tin đang mở"); tin `claimed` vẫn xem được chi tiết. Sắp theo `happenedAt` mới nhất. `GET /me/items` sắp theo `createdAt`, mọi trạng thái trừ tin đã xóa, lọc `?status=`.
  - `PATCH`: trường không gửi là giữ nguyên; không đổi được loại tin và ảnh. `POST /close` cần `{reason}` 1–200 ký tự.
- Khác / thêm so với thiết kế:
  - Tin đã xóa: 404 cả với tác giả (chỉ admin thấy). Admin xem được mọi tin nhưng sửa/đóng/xóa → 403 (admin chỉ có restore/remove ở P1-10).
  - Sửa mô tả hoặc danh mục: `embedding_status = pending`, `embedding_attempts = 0`, xóa vector cũ; đổi sang danh mục nhạy cảm thì `ai_caption = null`. Đổi vị trí/thời gian không embed lại (điểm tính lúc chấm). Tin mất có ảnh không đổi được sang danh mục nhạy cảm (400).
  - Sửa và gia hạn là "hoạt động": `last_activity_at = now`, `expiry_warned_at = null` (để lần sắp hết hạn sau còn được báo).
  - Chưa có các tác dụng phụ cần bảng P1: đóng tin chưa từ chối claim (P1-05), báo đã tìm thấy chưa đóng `match_candidates` (P1-02), chưa lọc người bị chặn (R03).
- Test: `ItemAccessTest` (18 ca: X1–X6, admin, sửa/đóng/gia hạn/xóa/báo đã tìm thấy, 409 khi sai trạng thái), `ItemListIT` (7 ca: chỉ tin open trong khung, khung lọc theo vị trí công khai, lọc thời gian, phân trang không lặp kể cả hai tin cùng thời điểm, tham số sai → 400, `/me/items`). Đã thử bỏ kiểm tra tác giả trong `ItemAccess` thì X1, X2 đỏ. Fixture mới `TestItems` (ghi thẳng DB, mỗi tin một tọa độ ngẫu nhiên để test danh sách tự cô lập bằng `bbox`).

### P0-10

- 23/11/2026 (AI): `matching/infrastructure` (`EmbeddingClient` + `GeminiEmbeddingClient`, `VisionClient` + `GroqVisionClient`, `EmbeddingRepository`), `matching/application` (`EmbeddingJob`, `AiCircuit`), `matching/domain` (`EmbeddingText`, `EmbeddingBackoff`); `StorageClient.download`; sự kiện `item/application/ItemContentChanged` (tạo tin, sửa mô tả/danh mục) để job chạy ngay sau commit.
- Gọi thật ngày 23/11/2026 qua chính hai client: `batchEmbedContents` nhận chữ + ảnh JPEG trong một lô, mỗi phần một vector 768 chiều độ dài 1; Groq mô tả ảnh thử "Ví da màu nâu có một chi tiết tròn màu xám ở góc." Chạy lại: `REFOUND_LIVE_AI=true GEMINI_API_KEY=… GROQ_API_KEY=… ./mvnw test -Dtest=AiClientsLiveTest` (tốn 2 request; không đặt biến thì test bỏ qua).
- Cách chạy job: luồng riêng, một lượt chạy + tối đa một lượt chờ (yêu cầu dư bị bỏ, lượt chờ nhặt luôn việc của chúng); `@Scheduled` vét mỗi 30 s, chạy luôn lúc khởi động. Mỗi lô ≤ 5 tin `open` đến hạn (`FOR UPDATE SKIP LOCKED`).
- Khác / thêm so với thiết kế:
  - **Thuê việc thay vì giữ khóa:** nhận việc bằng cách đẩy `next_embed_at` thêm 5 phút rồi commit ngay; gọi AI ngoài transaction (pool chỉ 3 kết nối). Server chết giữa chừng thì hết thuê, lượt sau làm lại.
  - **Kết quả cũ bị bỏ:** chỉ ghi khi `updated_at` chưa đổi và tin chưa xóa; tin bị sửa trong lúc chờ AI thì giữ `pending` cho lần sau.
  - Không nhận tin `closed`, `expired`, `returned`, đã xóa (không cần vector; gia hạn lại thì vẫn còn `pending`).
  - Lùi dần: lỗi lần 1–6 thử lại sau 1, 2, 4, 8, 16, 32 phút; lỗi lần 7 → `failed`. 429 → tạm dừng mọi lời gọi Gemini 5 phút (`AiCircuit`, dùng chung với `/search`), các tin còn lại trong lô trả về hàng đợi không tính lỗi. Không đọc được ảnh từ Storage cũng tính là một lần lỗi.
  - Groq chỉ gọi khi tin có ảnh, không nhạy cảm và chưa có `ai_caption` (sửa mô tả không gọi lại Groq vì ảnh không đổi); mô tả cắt còn 40 từ. Mô tả vừa tạo vẫn lưu khi Gemini lỗi để lần sau khỏi gọi Groq lại.
  - Tin nhạy cảm: không gửi ảnh cho Groq lẫn Gemini, chỉ có vector chữ (BR-08; test này vốn ghi ở P1-11, làm luôn ở đây).
  - Thiếu `GEMINI_API_KEY` thì server không khởi động; `GROQ_API_KEY` hoặc `GROQ_VISION_MODEL` trống thì tắt mô tả ảnh. Client có timeout (5 s kết nối, 30 s đọc).
  - `refound.embedding.enabled=false` trong cấu hình test: luồng nền không chạy, test gọi `EmbeddingJob.runOnce()`.
- Test: `EmbeddingJobIT` (13 ca), `GeminiEmbeddingClientTest`, `GroqVisionClientTest` (MockRestServiceServer), `EmbeddingBackoffTest`, `EmbeddingTextTest`. Bản giả `FakeEmbeddingClient` (vector từ băm nội dung, `define` để đặt trước vector cho một chuỗi, `withCosine` để dựng cosine mong muốn) và `FakeVisionClient` ở `support/`. Sửa `CoreP0MigrationIT` chỉ đếm vector của tin nó tạo (trước đây giả định bảng rỗng).

### P0-12

- 23/11/2026 (AI), **chỉ phần server**: `POST /search` (`matching/presentation/SearchController`, `application/SearchService`, `infrastructure/SearchRepository`, `domain/KeywordFilter`), `ItemQueryService.summaries(ids)`. Còn lại cho người làm app: màn `src/app/(tabs)/search.tsx`, `src/features/matching/`, `score-label.test.ts`, báo khi `degraded=true`.
- **Hợp đồng cho app:** multipart như `POST /items`: phần `data` là chuỗi JSON `{type, text?, location?, radiusM?, happenedAt?, category?}` (`type` là loại tin cần tìm: người mất tìm `found`, người nhặt tìm `lost`), phần `image` là JPEG ≤ 1 MB. Trả `{results: [{item: ItemSummaryDto, score, components: {v, d, t, c}, reasons: [...]}], degraded}`, tối đa 20 kết quả, điểm làm tròn 3 chữ số. Chỉ có ảnh mà Gemini lỗi → 503 `AI_UNAVAILABLE`; có chữ thì hạ cấp, `degraded=true`.
- Luồng: vector câu truy vấn (chữ `task: search result | query: …`, ảnh) lấy từ `embedding_cache` trước, phần thiếu embed trong một lần gọi rồi lưu cache → SQL lọc cứng + max cosine (chỉ vector của model đang dùng) lấy 50 → `MatchScorer` → 20 kết quả kèm `MatchReasons`.
- Khác / thêm so với thiết kế:
  - **Khoảng cách tính tới `public_location`**, không phải vị trí chính xác như công thức 4.2: lý do "Cách khu vực mất … m" và `components.d` hiện cho người tìm, đo tới vị trí thật thì đổi vị trí tìm vài lần là dò ra điểm nhặt (BR-11). Sai số ≤ ~80 m. P1-02 (đối chiếu nền) nên làm giống vậy.
  - Áp lọc cứng của 4.2 cho tìm kiếm khi có dữ liệu: cách ≤ 3 km (khi gửi `location`); tìm `found` thì tin nhặt không sớm hơn lúc mất quá 24 giờ, tìm `lost` thì ngược lại (khi gửi `happenedAt`). `category` chỉ dùng để chấm `s_c`, không lọc.
  - Hạ cấp: tách chữ thành tối đa 8 từ (≥ 2 ký tự), giữ tin có mô tả chứa ít nhất một từ (`ILIKE`, đã thoát `%`, `_`). Gemini 429 → tạm dừng 5 phút (`AiCircuit` chung với job). Câu đã có trong cache thì không hạ cấp dù Gemini đang lỗi.
  - Giới hạn: `text` ≤ 500 ký tự, `radiusM` 0–2000, `happenedAt` không ở tương lai.
- Test: `SearchIT` (11 ca: xếp hạng + lý do, chỉ tin open đúng loại và đúng model, lọc 3 km và 24 giờ, khoảng cách tới vị trí công khai, tin nhạy cảm không có ảnh nhỏ, cache, hạ cấp khi Gemini lỗi, 429 tạm dừng, chỉ ảnh mà AI lỗi → 503, chữ + ảnh, dữ liệu sai → 400, chưa đăng nhập → 401), `KeywordFilterTest`.
- Chưa chạy với Gemini thật qua `/search` (client đã gọi thật ở P0-10). Trạng thái tiếng Việt có dấu với `ILIKE`: phân biệt hoa/thường của chữ có dấu tùy collation của DB, chữ không dấu không khớp chữ có dấu.
- 29/11/2026 (AI), **màn app** ở `feature/p0-12-tim-kiem`: tab "Tìm kiếm" (`src/app/(tabs)/search.tsx`), `src/features/matching/` (`api/search-api.ts`, `hooks/use-search.ts`, `components/search-result.tsx`, `utils/score-label.ts` + test).
  - Chọn "Tôi bị mất đồ" (tìm `found`) hoặc "Tôi nhặt được đồ" (tìm `lost`), nhập mô tả và/hoặc một ảnh (thu về 1024 px như ảnh đăng tin). Chip "quanh chỗ tôi đang đứng" gửi vị trí hiện tại; tìm `found` thì kèm bán kính 300 m.
  - Mức khớp hiện bằng chữ + vạch, không hiện số: ≥ 0,65 "Rất giống", ≥ 0,45 "Có thể", còn lại "Ít khả năng" (đúng hai ngưỡng thông báo và lưu ứng viên của 4.1). Dưới nhãn là `reasons` của server, rồi dòng tin như ở Khám phá.
  - `degraded=true` → khung vàng "Tìm kiếm ảnh tạm thời không khả dụng". Không có kết quả → gợi ý đăng tin ngược lại. Lỗi → nút thử lại.
  - Dùng mutation, không cache kết quả: tin mới đăng phải hiện ở lần tìm sau. `PhotoPicker` thêm tham số `max`.
  - Chưa làm: chọn thời điểm mất / danh mục khi tìm (server đã nhận `happenedAt`, `category`). Chưa thử trên máy thật.

### P0-04

- 28/11/2026 (AI): `src/components/ui/` có `Button` (primary/secondary/ghost/danger, đang tải), `TextField` (nhãn, lỗi, gợi ý; dùng với `Controller` của react-hook-form), `Screen` (đang tải / lỗi + "Thử lại" / rỗng, tự chừa safe area), `Card`, `Banner`; `src/utils/cn.ts`.
- Màu ở `src/components/ui/tokens.js` (một nguồn cho `tailwind.config.js` và cho chỗ cần giá trị màu như `ActivityIndicator`): `brand` (emerald), `danger`, `warn`; chữ phụ dùng `neutral-500` (sáng) / `neutral-400` (tối). Cặp chữ/nền tính ≥ 4,5:1. Cỡ chữ `text-display/title/body/label/caption`; vùng chạm `min-h-touch` (44dp).
- `Screen` hiện `error.message`: lỗi từ `api-client` (P0-03) đã mang câu tiếng Việt của server.
- Chưa xem trên máy thật (sáng/tối).

### P0-03

- 28/11/2026 (AI), nhánh tách từ P0-04: `(auth)/login.tsx`, `(auth)/profile-setup.tsx`, `index.tsx` tạm (chào + đăng xuất, P0-08 thay bằng tab); điều hướng bằng `Stack.Protected` theo `auth-store`, giữ splash tới khi đọc xong token.
- `lib/api-client.ts`: gắn JWT, hết giờ 30 s, `ProblemDetail` → `ApiError` (`status`, `code`, `errors`, `message` = `detail`); lỗi mạng/hết giờ là `status 0`; 401 ngoài `/auth/*` thì đăng xuất. `lib/query-client.ts`: query thử lại theo `is-retryable.ts` (3 lần, 2/4/8 s, chỉ mạng/502/503/504), mutation không thử lại. `lib/server-warmup.ts`: gọi `/health` (90 s) khi mở app, quá 3 s hiện banner.
- `POST /auth/firebase` chờ tới 90 s (đăng nhập là tìm-hoặc-tạo nên gửi lại không sinh trùng).
- **Biến mới `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`** (OAuth client loại 3 trong `google-services.json`, không phải bí mật): đã thêm `.env.example`; mỗi máy thêm vào `.env`, và đặt trong biến môi trường EAS trước khi build.
- U18: bản dev in `[U18] Firebase ID token {iss, aud, sign_in_provider}` ra console sau khi đăng nhập; ai chạy trên máy thật thì ghi kết quả vào `12-dieu-chua-chac.md` và quyết có bắt buộc `sign_in_provider` ở server không (ghi chú P0-02).
- Kiểu `src/types/api.ts` viết tay (`Me`, `LoginResult`, `Health`) cho tới khi sinh từ OpenAPI.
- `npm run check` qua (2 bộ test, 19 test); `npx expo export --platform android` đóng gói được.
- 28/11/2026: Kiên đăng nhập Google trên máy Android thật, server local (nối Supabase) tạo user, thấy log `[U18]`. Token thật qua được bộ kiểm RS256/JWKS, `iss`, `aud`, `sub` của server. Log `[U18]`: `iss`, `aud` đúng project, `sign_in_provider = google.com` (claim có mặt, U18 đúng). Server hiện cho qua khi thiếu claim (ghi chú P0-02); bắt buộc claim hay không là việc nhóm quyết. Còn thử banner (để server ngủ hoặc tắt server rồi mở app).
- Chưa làm: màn ẩn đổi URL server (H04), persist cache (P1-16), `onlineManager` với NetInfo.
- 29/11/2026: màn đăng nhập báo "Đã có lỗi xảy ra. Thử lại sau." do máy tính đổi IP LAN, `EXPO_PUBLIC_API_URL` trỏ vào thiết bị khác (trả 404 HTML). Sửa `.env` rồi `npx expo start -c` (biến `EXPO_PUBLIC_*` gắn lúc bundle). Tránh lặp: giữ chỗ IP trên router, hoặc cắm USB + `adb reverse tcp:8080 tcp:8080` và dùng `http://localhost:8080`.

### P0-07, P0-08 (và làm lại giao diện P0-03, P0-04)

- 29/11/2026 (AI), ba PR xếp chồng: `feature/p0-04-giao-dien` (design system + đăng nhập), `feature/p0-08-ban-do`, `feature/p0-07-dang-tin`; gộp theo thứ tự đó. Kiên đã đăng tin nhặt được và tin mất có ảnh trên máy Android thật. Không thêm thư viện.
- **Hướng giao diện:** nền và chữ thang `stone` (xám ấm), `brand` xanh ngọc (teal) cũng là màu tin "nhặt được", `lost` cam đất cho tin "bị mất"; nút bo tròn hẳn, thẻ bo 16, viền mảnh thay bóng (bóng chỉ cho phần nổi trên bản đồ). Font hệ thống. Màu một nguồn ở `src/components/ui/tokens.js`, màu cho SVG/bản đồ qua `useThemeColors()`. Vùng chạm 48dp (`min-h-touch`), trước là 44.
- **Design system thêm:** `Icon` (nét Lucide vẽ bằng `react-native-svg`, không thêm gói icon), `IconButton`, `Chip`, `Segmented`, `Header` + `SectionLabel`, `Wordmark`; `Screen` có `LoadingState`/`ErrorState`/`EmptyState` dùng lại được trong danh sách. Banner "máy chủ đang khởi động" chuyển lên đầu màn để không che thanh tab và nút chính. `cn` không gộp lớp xung đột: muốn đổi kiểu thì thêm biến thể (ví dụ nút `ghost-danger`), đừng truyền lớp đè. **Không thêm/bớt lớp đặt biến CSS (`shadow-*`, `bg-*` khi nhánh kia không có `bg-*`, `translate-*`…) theo điều kiện sau lần render đầu**: NativeWind phải dựng lại component và văng `Couldn't find a LinkingContext` khi in cảnh báo (gặp ở `Segmented`, 29/11/2026). Giữ hai nhánh cùng loại lớp, hoặc đổi bằng `style`.
- **Điều hướng:** `(tabs)` có "Khám phá" (`index`: bản đồ/danh sách, lọc Tất cả/Nhặt được/Bị mất), "Đăng tin" (`post`), "Của tôi" (`profile`: tin của tôi mọi trạng thái + đăng xuất). Tab tìm kiếm (P0-12) và hộp thư (P1-04) thêm vào `(tabs)/_layout.tsx` khi làm. Thêm `KeyboardProvider` ở layout gốc.
- **Bản đồ:** kiểu vector OpenFreeMap `positron` (dữ liệu OSM, không cần khóa) ở `src/lib/map.ts`; tâm mặc định khu ĐHQG (10.8703, 106.8031). Bản đồ "Khám phá" gọi `GET /items?bbox=` theo khung đang xem (50 tin), chạm ghim hiện thẻ xem nhanh. Bản đồ nhỏ ở chi tiết và form không kéo được (tránh tranh cử chỉ với màn cuộn). Tin nhặt được của người khác vẽ vòng ~80 m quanh vị trí công khai; tin mất vẽ bán kính người đăng chọn.
- **Đăng tin:** `items/new?type=`, chọn vị trí ở màn riêng `items/location` (ghim cố định giữa, kéo bản đồ), kết quả ghi vào `draft-store` (Zustand persist AsyncStorage, mỗi loại một bản nháp). Thời điểm chọn bằng mốc nhanh (Vừa xong, 30 phút, 2 giờ, 6 giờ, Hôm qua) vì chưa có thư viện chọn ngày giờ. Ảnh thu về 1024/512 bằng `expo-image-manipulator` (`features/items/api/prepare-upload.ts`). **SDK 58 thay `fetch` toàn cục bằng `expo/fetch`, không nhận phần FormData `{ uri, name, type }`** (ném lỗi trước khi gửi, app báo nhầm "không kết nối được"): ảnh gửi dạng byte qua đối tượng `{ name, type, bytes() }` (`items-api.ts`). `api-client` in lỗi gốc của fetch ở bản dev. Lỗi từng trường của server (`full[i]` → ô ảnh) hiện cạnh ô và tóm tắt trên nút "Đăng tin".
- **Giờ:** `src/lib/format-time.ts` cộng tay +7 giờ thay vì `Intl` với `timeZone` (tránh phụ thuộc U11).
- Test: `format-time`, `format-distance`, `resize-plan`, `item-form-schema` (khớp `ItemRules` của server, đếm code point), `time-presets`, `circle-polygon`, `initials`.
- Chưa làm (thuộc việc khác): sửa/đóng/xóa tin ở app (`items/[id]/edit`), nút "Đây là đồ của tôi" (P1-07), cảnh báo trùng `409 DUPLICATE_SUSPECTED` (P1-13), persist cache (P1-16).
- Đã thử 29/11/2026: hai tin đăng từ máy thật có ảnh trên Storage (P0-05), `embedding_status = done` và có `ai_caption` (P0-10, Groq chạy thật), bản đồ MapLibre hiện được (U13). Còn xem: sáng/tối, cỡ chữ lớn.

### P1-01

- 28/11/2026 (AI): `V202611281000__core_p1.sql`, 8 bảng theo 02 §2.2. Hai partial unique index của `claims` (một claim mở mỗi người mỗi tin; một claim `accepted` mỗi tin).
- Thêm ngoài thiết kế: CHECK không tự claim tin mình, `rejected` phải có `reject_reason`, `handovers` (mã và hạn đi cùng nhau, `method` và `completed_at` đi cùng nhau, bàn giao tay phải có `note` 10–200), `reports` đúng một đích (tin hoặc claim) và unique(`claim_id`, `reporter_id`), chỉ mục cho C9, hộp thư, đếm chưa đọc, màn admin. `notifications` không lưu tiêu đề/nội dung: P1-03 dựng chữ từ `type` + `payload` lúc đọc.
- `CoreP1MigrationIT` (11 ca). `./mvnw verify` qua: 297 test.
- 28/11/2026: đã chạy trên Supabase (`flyway_schema_history` có `202611281000`, thành công), có đủ hai partial unique index của `claims`. Đã gộp, không sửa file này nữa.

### P1-13

- 29/11/2026 (AI) ở `feature/p1-13-chong-trung`: luật 04 §4.5 là hàm thuần `item/domain/DuplicateRule` (`DuplicateRuleTest` 6 ca: biên 200 m và 48 giờ tính là trùng, 201 m hay 49 giờ thì không, khác loại hay danh mục, chỉ tin chưa đóng, nhiều tin trùng thì lấy tin gần nhất). SQL (`ItemRepository.ofAuthorAround`) chỉ lấy tin chưa xóa của cùng tác giả trong ±48 giờ, kèm khoảng cách bằng PostGIS.
- "Tin cũ chưa đóng" hiểu là `open`, `claimed`, `under_review`; `returned`, `closed`, `expired` không tính.
- `POST /items?force=true` bỏ qua kiểm trùng. Kiểm sau giới hạn BR-09 và **trước khi upload ảnh**, nên 409 không để lại ảnh rác. 409 `DUPLICATE_SUSPECTED` có `existingItemId`.
- App: form đăng tin gặp 409 thì hỏi "Bạn đã đăng tin tương tự", có ba nút: Hủy, Xem tin cũ, Vẫn đăng (gửi lại với `force=true`, ảnh thu nhỏ lại từ đầu). `ApiError` có thêm `existingItemId`.
- Test tích hợp trong `CreateItemIT`: đăng lại cách ~78 m, sau 23 giờ → 409 đúng id, không ghi; `force=true` → 201. Người khác hoặc danh mục khác → 201.
- 29/11/2026 (AI) ở `feature/p1-13-dhash`: luật cũ lách được bằng cách đổi danh mục hoặc kéo ghim, nên thêm điều kiện **ảnh gần giống** (04 §4.5 và ADR-18 đã sửa). `item/domain/ImageHash` tính dHash 64 bit của bản 512px bằng `javax.imageio` (`ImageHashTest`: ví dụ tính tay, ảnh thu nhỏ và nén lại vẫn lệch ≤ 10 bit, ảnh khác lệch > 10, ảnh hỏng → `null`). Migration mới thêm cột `item_images.dhash`; ảnh cũ và ảnh của `--seed` để `null`. `ItemRepository.ofAuthor` thay `ofAuthorAround`: bỏ lọc ±48 giờ ở SQL, lấy kèm hash ảnh. `CreateItemIT`: cùng ảnh nhưng khác danh mục, cách ~1 km, sau 5 ngày → 409; ảnh khác → 201.
- Ngưỡng 10 bit chưa đo trên ảnh thật: khi có bộ ảnh mẫu (P0-13) cần xem các cặp "bẫy" (3 tai nghe đen…) có bị lệch ≤ 10 không.
- Migration `V202611291400__item_image_dhash.sql` đã gộp `main`, không sửa nữa. Chưa ghi đã chạy trên Supabase (Flyway tự áp khi server khởi động): ai chạy server nối Supabase thì kiểm `flyway_schema_history` có `202611291400` rồi ghi vào đây.

### P0-13

- 28/11/2026 (AI), **chưa có ảnh** (người chụp): `matching/seed/` (`EvalDataset`, `VectorCache`, `JpegResize`, `DemoSeeder`), test `MatchingEvalTest` (`@Tag("eval")`, chỉ chạy với `-Dgroups=eval`), `RankingMetrics` + test tính tay. Định dạng `dataset.json` và cách chạy: `server/src/test/resources/eval/README.md`.
- Đánh giá in top-1, top-5, MRR cho chữ↔chữ, chữ↔ảnh, ảnh↔ảnh và kết hợp (max cosine như `/search`), phân bố cosine cặp đúng/sai, p50 thời gian gọi Gemini. Chữ tin lost dùng `EmbeddingText.forQuery`, tin found `forItem`.
- `--seed`: hai tài khoản mẫu (`seed:finder`, `seed:owner`, không đăng nhập được), id tin suy ra từ id trong bộ mẫu (chạy lại không trùng), ảnh thu về 1024/512 rồi lên Storage, vector lấy từ cache; thiếu vector thì để `pending` cho job.
- Khác thiết kế: chưa đưa `ai_caption` (Groq) vào chữ khi đo, nên số đo là cận dưới. `EmbeddingRepository.literal` chuyển sang `public`.
- Đã thử trọn `-Dgroups=eval` bằng bộ 4 tin và vector giả rồi xóa. `DemoSeederIT` (2 ca). `./mvnw verify` qua: 304 test (3 bỏ qua: 2 test gọi AI thật, 1 test eval).
- 11/12/2026 (D16): chỉ gom được 18 món có cặp. `dataset.json` bỏ 12 tin lost (cặp 12, 16, 18, 20, 21, 23–26, 28–30); tin found của các cặp đó thành nhiễu. Mỗi tin 1 ảnh, kể cả 18 tin lost (bỏ ảnh `b`): 48 ảnh, khoảng 140 phần đầu vào Gemini. Vì tin lost nào cũng có ảnh nên dòng "kết hợp" lạc quan; báo cáo kèm dòng chữ↔ảnh. Code không đổi.
- 11/12/2026: ảnh 12 tin nhiễu lấy từ Wikimedia Commons (chỉ CC0 / public domain, nguồn ở `eval/nguon-anh-nhieu.md`), đã điền `category`, mô tả, câu hỏi. Ngoại lệ của quy ước "không lấy ảnh mạng", chỉ cho tin nhiễu; vài ảnh là ảnh sản phẩm/bảo tàng nên nhiễu có thể yếu hơn ảnh chụp thật.
- 11/12/2026: chép 36 ảnh nhóm chụp vào `eval/images/` và điền xong `dataset.json` (không còn `ĐIỀN:`). Món chụp khác danh sách cũ nên đánh số lại: cặp là 01–18 theo tên file ảnh, tin nhiễu dời sang 19–30 (`nguon-anh-nhieu.md` đổi theo). Mỗi cặp giữ một kiểu lệch cũ (chuẩn, hôm sau, sai chỗ, nhầm danh mục…). Bẫy mới: 2 ví da đen, 2 hộp tai nghe đen, 2 chuột gaming. Không còn tin danh mục nhạy cảm nên cả 4 dòng đo đều n = 18. 16 ảnh có dải chữ camera ("NOTE 12 PRO", ngày giờ) ở đáy đã cắt bỏ dải đó; ảnh không có EXIF/GPS. Chạy đo ở ghi chú dưới.
- 11/12/2026: chạy `./mvnw test -Dgroups=eval` lần đầu, đã lưu `eval/cache-gemini-embedding-2.json` (144 vector). Kết quả:
  - Cả 4 dòng (chữ↔chữ, chữ↔ảnh, ảnh↔ảnh, kết hợp) đều n = 18, top-1 94,4% (17/18), top-5 100%, MRR 0,972. Tin trượt duy nhất ở cả 4 cách đo là `l13` (hộp tai nghe QCY) đứng hạng 2 sau `f09` (hộp Redmi), đúng cặp bẫy. Đã tính lại độc lập từ cache (node + `JpegResize`), ra cùng số.
  - Cosine cặp đúng: min 0,817 · p10 0,842 · p50 0,896 · p90 0,958 · max 0,966. Cặp sai: min 0,649 · p10 0,681 · p50 0,715 · p90 0,754 · max 0,870. p50 đúng > p90 sai nên tách được; theo `huong-dan.md` bước 5 thì `c0` = 0,70, `c1` = 0,95 (đã đặt, xem H01).
  - Số này **lạc quan**: mô tả tin mất do AI viết sau khi đã xem cả hai ảnh (trái quy ước B không xem ảnh của A), nhiều tin nêu đúng hiệu (Vivo, DaYan, QCY, Honda, Wacom, Casio, Yamaha); tin nhiễu là ảnh Commons khác hẳn ảnh chụp thật. Muốn số sát thực tế thì nhờ người chưa xem ảnh viết lại 18 mô tả tin mất rồi chạy lại (chỉ phần chữ tính lại).
  - Gói free Gemini giới hạn 100 phần nhúng/phút, bộ này 144 phần: lô thứ ba bị 429 và trước đây mất cả cache. `MatchingEvalTest` sửa lưu cache trong `finally`, chạy lại sau 1 phút là xong phần còn thiếu. `DemoSeeder` (`--seed`) dùng cùng `VectorCache` nên nạp demo từ đầu không có cache cũng sẽ gặp 429; giờ đã có cache thì không gọi Gemini nữa.

### H01

- 11/12/2026: `MatchWeights.DEFAULT` đổi `c0` 0,15 → 0,70, `c1` 0,60 → 0,95 theo phân bố cosine ở P0-13 (p50 cặp sai 0,715, p90 cặp đúng 0,958, làm tròn 0,05). Điều kiện báo `s_v ≥ 0,5` giờ là `cos ≥ 0,825`: cặp đúng thấp nhất trong bộ mẫu (0,817) chỉ được lưu, không báo. Số top-5 không đổi (đo chỉ xếp theo cosine). **Chỉ đúng cho tìm kiếm**, xem ghi chú 12/12 dưới.
- `c1` lấy từ 18 cặp nên p90 gần như là giá trị cao thứ hai, dễ dao động; mô tả tin mất do AI viết sau khi xem ảnh nên cosine thật có thể thấp hơn. Khi có bộ mô tả viết mù thì đo lại và đặt lại.
- 12/12/2026: bộ mẫu dùng tọa độ thật các tòa UIT (OpenStreetMap, bảng ở `huong-dan.md` bước 3), giờ đặt lại trong khoảng 7–18 h, `radiusM` 100; "dãy H" / "H201" ở cặp 10 đổi thành C vì UIT không có tòa H. `category` giữ nguyên, kể cả 3 tin mất cố ý chọn nhầm (04, 07, 14). `MatchingEvalTest` chấm thêm đủ bốn thành phần bằng `MatchScorer`:
  - Đọc dè dặt: chỉ vị trí + giờ + danh mục đã cho top-1 50–72% (tùy trọng số), vì các tin rải trong 2 tuần nên giờ tự đặt lộ bớt đáp án. `l13` lên hạng 1 là nhờ `f09` nhặt trước đó 3 ngày nên bị lọc cứng; nếu cùng ngày thì `f09` vẫn đứng trên.
  - Trường chỉ rộng vài trăm mét và vị trí tin nhặt làm tròn ~110 m, nên vị trí gần như không phân biệt được các tin trong cùng trường.
- 12/12/2026, **hiệu chỉnh báo khớp**: bài đo trước đây embed tin mất dạng câu truy vấn, còn `EmbeddingJob` embed cả hai tin dạng tài liệu, và kèm mô tả ảnh của Groq. Đo lại đúng như server (48 mô tả lấy bằng `GroqVisionClient`, lưu ở `aiCaption` trong `dataset.json`) thì bộ `c0` 0,70 / `c1` 0,95 / báo 0,65 báo nhầm quá nhiều. Tách hai bộ:
  - `MatchWeights.DEFAULT` (đối chiếu nền, báo khớp): trọng số 0,50 · 0,20 · 0,25 · 0,05, `c0` 0,80, `c1` 0,95, ngưỡng lưu 0,50, báo 0,70.
  - `MatchWeights.SEARCH` (`/search`): giữ nguyên bộ cũ, kết quả tìm kiếm không đổi.
  - Trên bộ mẫu: lưu 18/18 cặp đúng. Tin mất có ảnh: báo 17/18 cặp đúng, 1 cặp sai (`l14`–`f28`, cáp trắng với củ sạc đen). Chỉ có chữ: báo 16/18, 0 cặp sai. Bỏ sót `l01`–`f01` (hai ảnh chụp mặt trước và mặt lưng, Groq mô tả khác nhau) và `l13`–`f13` khi chỉ có chữ; cả hai vẫn nằm trong "Món có thể khớp".
  - Cách chọn (mô phỏng 8 kịch bản) và số trước/sau ở 04 §4.6. Kịch bản mô phỏng là giả định của nhóm, không phải dữ liệu thật; có dữ liệu dùng thật thì đo lại.
  - `--seed` giờ nạp kèm `ai_caption`, vector lấy từ cache như cũ.
  - Gói free của Groq chặn 429 khi lấy liên tiếp nhiều ảnh (48 ảnh mất khoảng 20 phút). Nhiều người đăng cùng lúc thì một số tin sẽ thiếu mô tả ảnh; báo khớp vẫn chạy (kịch bản "Groq lỗi hết").
  - Còn nợ: cặp đã lưu trong DB chỉ được chấm lại khi một trong hai tin embed lại.
- Test: `MatchScorerTest` giữ ví dụ 1, 2 bằng bộ số thiết kế, thêm ví dụ 3 cho `DEFAULT` (04 §4.2); `MatchReasonsTest` dùng bộ số thiết kế; `MatchIT`, `SearchIT` đổi cosine giả vào thang mới (0,35 → 0,80; 0,6/0,2 → 0,96/0,75; 0,5 → 0,9; 0,4/0,3 → 0,85/0,75). 12/12: ví dụ 3 đổi theo `DEFAULT` mới, `MatchIT` 0,80 → 0,87.

### P1-15

- 29/11/2026 (AI) ở `feature/p1-15-xoa-tai-khoan`: `DELETE /me` với body `{idToken}` (`auth/application/AccountDeletionService`, `UserRepository.deleteAccount`), làm theo van-de V16 trong một transaction. Không xóa dòng `users`: đổi tên thành "Người dùng đã xóa", `firebase_uid` thành `deleted:<uuid ngẫu nhiên>`, bỏ ảnh đại diện, `status = deleted` (JWT cũ bị `UserStatusFilter` chặn). Xóa push token, hộp thông báo, tin nhắn người đó gửi; xóa mềm mọi tin. Claim, bàn giao, tin nhắn của người kia giữ nguyên.
- `idToken` phải là của đúng tài khoản Google đang đăng nhập; sai, giả hay hết hạn đều trả **403** (không phải 401, vì app gặp 401 thì tự đăng xuất). Thiếu thì 400.
- App: tab "Của tôi" có liên kết "Xóa tài khoản" dưới nút đăng xuất, hộp xác nhận nói rõ mất gì. Bấm xóa thì chọn lại tài khoản Google, gọi `DELETE /me`, xóa tài khoản Firebase (`deleteUser`), rồi đăng xuất. Đăng nhập lại bằng Google đó sẽ tạo tài khoản mới.
- `DeleteAccountIT` (5 ca: ẩn danh hóa và giữ phía người kia, JWT cũ thành 401, đăng nhập lại là người mới, **truy cập chéo**: token Google của B kèm JWT của A → 403 và không đổi gì, token giả → 403, thiếu token → 400, không JWT → 401). Theo `AGENTS.md`, người mở PR tự đọc lại và chịu trách nhiệm ca truy cập chéo này.
- Chưa làm: xóa file ảnh đại diện và ảnh tin trên Storage (chưa có `StorageClient.delete`, cùng shortcut ở P0-05); không kiểm `auth_time` (app vừa chọn lại tài khoản nên token luôn mới).
- 30/11/2026: trang `site/xoa-tai-khoan.html` ghi "Mọi tin bạn đăng" trong mục dữ liệu bị xóa, nhưng ở đây chỉ xóa mềm: mô tả, câu hỏi kín và đáp án, vector, ảnh trên Storage vẫn còn. Trước R07 (Data safety) phải xóa thật hoặc sửa trang cho đúng.

### R02

- 28/11/2026 (AI): `site/index.html` (chính sách quyền riêng tư), `site/xoa-tai-khoan.html`, `.github/workflows/pages.yml` đăng `site/` lên GitHub Pages khi push `main`.
- **Trước khi công khai:** điền `[TÊN NHÓM / NGƯỜI PHÁT TRIỂN]`, `[EMAIL LIÊN HỆ]`; bật Settings → Pages → Source: GitHub Actions; cả nhóm đọc lại từng câu (trang mô tả cả P1-15 xóa tài khoản theo van-de V16 và cam kết xóa qua email trong 30 ngày).
- 30/11/2026: trang xóa tài khoản ghi "chọn tab Hồ sơ" nhưng tab trong app tên "Của tôi"; mục "Dữ liệu bị xóa" hứa nhiều hơn P1-15 làm (xem ghi chú P1-15).
- 12/12/2026 (AI): app có ba trang Về Refound, Quyền riêng tư, Điều khoản sử dụng (Việt / Anh, nội dung ở `src/i18n/legal.ts`), mở từ Hồ sơ và màn đăng nhập. Hai trang trong `site/` đã sửa cho khớp code hiện tại (che ảnh giấy tờ, nhãn QR, ảnh tìm kiếm gửi Gemini, xóa tài khoản). Đổi cách thu thập, gửi hay xóa dữ liệu thì sửa cả hai nơi.
- Còn thiếu: email liên hệ (`CONTACT_EMAIL` trong `legal.ts` và chỗ trống trong `site/`), tên nhóm trong `site/`, bật Pages, người đọc lại nội dung pháp lý. Chưa ghi nhận việc đồng ý điều khoản ở server: đó là R04.

### R03, R04

- 23/11/2026: thiết kế ở 03 §3.5 (BRD thêm FR-AUTH-05, FR-AUTH-06, BR-15; 05 thêm C10; 06 thêm 4 endpoint và mã `TERMS_NOT_ACCEPTED`; test X24–X29). Migration `V202611231130__moderation_blocks_terms.sql` (bảng `user_blocks`, cột `users.terms_version`, `terms_accepted_at`) **đã chạy trên Supabase**, không sửa file này nữa. Còn lại: code server, app, test X24–X29.
- Chặn hai chiều, người bị chặn không được báo; `POST /users/{id}/block` luôn 204 để không dò được trạng thái chặn.
- Khi R04 xong, mọi user hiện có (chưa đồng ý) sẽ bị 403 `TERMS_NOT_ACCEPTED` cho tới khi đồng ý: app phải có màn điều khoản cùng lúc.

### P1-16

- 29/11/2026 (AI) ở `feature/p1-16-offline`: `PersistQueryClientProvider` + `createAsyncStoragePersister` (khóa `refound.query-cache`, giữ 1 ngày; `gcTime` mặc định nâng lên 1 ngày cho khớp). Không thêm thư viện: hai gói persist và AsyncStorage đã cài ở S06.
- Chỉ lưu `items/feed`, `items/detail`, `items/mine`, `categories` (`shouldPersist` + test). Không lưu câu hỏi kín và đáp án, tin theo khung bản đồ, vị trí hiện tại.
- Danh sách và "Tin của tôi" gọi lại bị lỗi mà đã có dữ liệu thì vẫn hiện dữ liệu cũ, không thay bằng màn lỗi. Chi tiết tin vốn đã vậy.
- Đăng xuất bằng mọi đường (cả JWT hết hạn) đều xóa cache và bản lưu trên máy. Nội dung đang soạn khi gửi lỗi đã được giữ bằng `draft-store` từ P0-07.
- Chưa làm: `onlineManager` với NetInfo (mất mạng thì query vẫn thử 3 lần rồi thôi, dữ liệu cũ vẫn hiện); báo "đang xem dữ liệu đã lưu". Ảnh dùng URL ký hạn 1 giờ: ảnh đã tải nằm trong cache đĩa của `expo-image` nên thường vẫn hiện, ảnh chưa tải thì không.
- 30/11/2026: `auth-store.signOut` xóa luôn bản nháp đăng tin (`draft-store`); trước đó người sau trên cùng máy thấy ảnh, câu hỏi kín và đáp án của người trước. Đổi lại, bị đăng xuất vì JWT hết hạn cũng mất bản nháp đang soạn. Test `src/stores/auth-store.test.ts`.
- 22/12/2026: dải mất mạng nằm trong bố cục, đẩy nội dung xuống thay vì đè lên đầu màn; khi dải hiện thì `insets.top` của các màn bằng 0, nên nội dung trong `Modal` phải lấy `initialWindowMetrics`. Mất mạng thì `LoadingState`, `InlineLoading` báo "Không có kết nối mạng" thay vì xoay (query tạm dừng chứ không lỗi). Chờ server quá 5 giây thì hiện dải "Mạng yếu hoặc máy chủ phản hồi chậm" (`use-slow-request.ts`). Lấy vị trí chạy được khi mất mạng.

### P0-14

- 01/12/2026 (AI) ở `feature/p0-14-quan-ly-tin`: nút của chủ tin nằm cuối màn chi tiết (`features/items/components/owner-actions.tsx`). Nút nào hiện là do hàm thuần `utils/item-actions.ts` `ownerActions` quyết, chép bảng `ItemStateMachine` (05 §5.1), có test từng trạng thái. Tin `claimed`, `under_review` không hiện nút nào, chỉ có dòng giải thích.
- Đóng tin chọn một lý do có sẵn (`CLOSE_REASONS`), không dùng `Alert.prompt` vì Android không có. "Tôi đã tìm thấy đồ" (tin mất) và "Xóa tin" hỏi xác nhận trước khi gọi. Xóa xong thì quay lại màn trước, không tải lại chi tiết tin vừa xóa (sẽ 404).
- Gặp 409 thì báo bằng câu tiếng Việt của server và tải lại chi tiết tin để các nút hiện đúng trạng thái mới.
- Màn sửa `items/[id]/edit` sửa được loại đồ, mô tả, bán kính (tin mất), câu hỏi và đáp án (tin nhặt được). Chỉ gửi những ô đã đổi (`toEditPayload`). Luật kiểm `editFormSchema` có test.
- Chưa làm: sửa ảnh (server chưa có API), vị trí (màn `items/location` đang ghi thẳng vào bản nháp đăng tin) và thời điểm (chỉ có các mốc tính từ lúc này). Màn sửa ghi rõ: sai mấy thứ này thì xóa tin rồi đăng lại.
- `.expo/types/router.d.ts` (sinh tự động, không commit) cũ sẽ báo lỗi typecheck với route mới: chạy `npm start` một lần, hoặc xóa file này.

### P0-15

- 01/12/2026 (AI) ở `feature/p0-15-loc-kham-pha`, tách từ nhánh P0-14 (sửa chung `use-items.ts`, `items-api.ts`), gộp sau P0-14. Nút bộ lọc nằm cạnh thanh "Tất cả / Nhặt được / Bị mất" và mở bảng chọn thời gian (Mọi lúc, 24 giờ, 7 ngày, 30 ngày) và loại đồ. Đổi là lọc ngay. Khi đang lọc, dưới thanh có dòng tóm tắt (ví dụ "Tai nghe · 7 ngày qua"), chạm vào để mở lại bảng.
- Thời gian lọc theo `happened_at` (lúc nhặt được / làm mất), chỉ gửi `from`, không gửi `to`. `from` tính lúc gọi API nên khóa cache giữ mã khoảng (`24h`), không giữ giờ cụ thể (`utils/explore-filter.ts`, có test).
- Bản đồ và danh sách dùng chung một bộ lọc. Danh sách rỗng vì lọc thì có nút "Bỏ lọc".
- Thêm icon `sliders` (nét Lucide) vào `components/ui/icon.tsx`.

### P1-02

- `EmbeddingJob` lưu vector xong thì gọi `MatchService.matchItem` trên luồng của job. Lỗi đối chiếu chỉ ghi log, không làm hỏng embedding; cặp đó được chấm lại khi một trong hai tin embed lại (shortcut, ghi trong code).
- Cặp đối ứng lấy bằng một SQL: cả hai `open`, đã `done`, khác tác giả, không chặn nhau, cách ≤ 3 km (theo `public_location`), nhặt không trước lúc mất quá 24 h; cosine là max trên mọi cặp vector của hai tin. Ngưỡng lưu và báo lấy từ `MatchWeights` (0,45 và 0,65).
- **Khác thiết kế:** `components` lưu thêm giá trị thô `distanceM`, `radiusM`, `deltaHours` để dựng lại lý do khớp khi đọc. Ứng viên `auto` không còn qua ngưỡng sau khi chấm lại thì bị xóa; ứng viên đã `dismissed` giữ nguyên.
- Thông báo `match_found` (nhóm MATCH, mở màn tin) gửi cho chủ tin mất, một lần mỗi cặp (`notified_at`).
- 07/12/2026 (AI): báo **cả hai** chủ tin (thêm `match_found_finder` cho chủ tin nhặt, mở "Món có thể khớp" của tin nhặt), không phụ thuộc ai đăng trước. Siết điều kiện báo bằng `MatchScorer.shouldNotify`: ngoài `S ≥ 0,65` cần `s_v ≥ 0,5` và 2/3 tín hiệu vị trí (≤ ~208 m ngoài vùng mất), thời gian (nhặt ≤ 72 giờ sau), danh mục (cùng nhóm) (04 §4.4). Ngưỡng lưu không đổi. Test: `MatchScorerTest` (4 ca tính tay + biên), `MatchIT` (báo hai bên, đăng trước/sau, cùng danh mục chỗ giờ nhưng nội dung khác thì không báo).
- `GET /items/{id}/matches` trả `[{matchId, otherItem, score, reasons, source}]`, chỉ tác giả tin (khác → 404, X7), bỏ tin của người chặn/bị chặn (X25). `POST /matches/{id}/dismiss` cho tác giả một trong hai tin, ẩn với cả hai.
- App: nút "Xem món có thể khớp" ở chi tiết tin của mình (khi tin `open`), màn `src/app/items/[id]/matches.tsx` dùng lại `SearchResult`, có nút "Không phải đồ này".
- Chấm lại chỉ xóa ứng viên `auto` khi tin bên kia cũng vừa được chấm (đang `open`, có vector). Tin bên kia tạm `claimed`, chờ duyệt hay đang embed lại thì giữ dòng, để không mất `notified_at` rồi báo lần hai khi nó mở lại.
- Test: `MatchIT` 7 ca (lưu và báo một lần, giữ cặp khi tin kia tạm đóng, xóa cặp yếu đi, đi qua job embedding, hai bên cùng thấy và ẩn, X7, X25).
- 20/12/2026 (AI): tin quay về `open` (claim bị trả I4, admin khôi phục I11, gia hạn I9) phát `ItemReopened`; `ReopenedMatcher` chấm lại đối chiếu nền và nhận diện kín sau commit. Trước đó tin đối ứng đăng trong lúc tin bị khóa không bao giờ được so với nó, nên chủ thật bị lỡ thông báo khi có người nhận nhầm. Test: `MatchIT.reopenedItemIsMatchedAgainstItemsPostedWhileItWasLocked` (cả ba đường mở lại).

### P1-03

- Module `notification`: `NotificationService.notify(userId, type, targetId)` ghi một dòng `notifications` trong transaction của người gọi (gọi ngoài transaction thì ném lỗi ngay), rồi `@TransactionalEventListener` (sau commit) gửi Expo Push nếu nhóm của loại đó đang bật. Rollback thì không có dòng, không push (ADR-08).
- `NotificationType`: mã (`claim_submitted`, `claim_accepted`, `claim_rejected`, `claim_withdrawn`), nhóm bật/tắt, tiêu đề, nội dung, màn mở khi chạm. Chữ cố định, không chép nội dung tin hay tên người để màn khóa không lộ gì. P1-02/P1-12, P1-09, P1-14 thêm loại của mình vào enum này rồi gọi `notify` trong transaction.
- Claim đã gọi `notify`: C1 → Finder, C2, C3, C4b → Owner, C4 → Finder (đúng cột "Tác dụng phụ" của 05 §5.2). C5, C7, C10 chưa báo (05 không ghi; C10 làm ở R03).
- API: `GET /notifications?cursor&limit` → `{items: [{id, type, title, body, payload: {screen, id}, readAt, createdAt}], nextCursor, unreadCount}` (con trỏ là id thông báo), `POST /notifications/{id}/read`, `POST /notifications/read-all` (204), `PUT`/`DELETE /me/push-token` `{token}` (204; chỉ nhận `ExponentPushToken[...]` hoặc `ExpoPushToken[...]`; token chuyển chủ khi máy đổi tài khoản; xóa chỉ gỡ token của chính mình), `PUT /me/notification-prefs` `{match, claim, chat, expiry}` (đủ bốn ô, thiếu → 400) → `MeDto`.
- Push data cho app (P1-04): `{screen: "claim" | "item", id, notificationId}`.
- `ExpoPushClient` gọi HTTP trên luồng riêng (2 luồng, hàng chờ 200, đầy thì bỏ push): listener sau commit của Spring chạy khi kết nối DB chưa trả về pool, chờ Expo ngay đó sẽ giữ một trong 3 kết nối.
- **Shortcut:** không đọc receipt, không thử lại, không tự xóa token hỏng (`DeviceNotRegistered`). Sự kiện WebSocket `notification.created` thêm ở P1-08.
- Test: `NotificationAccessTest` (X16: đọc, đánh dấu, gỡ token của người khác), `NotificationIT` 8 ca (commit rồi mới push, rollback, gọi ngoài transaction, tắt loại thì vẫn có hộp thư, prefs thiếu ô, luồng claim, phân trang và đọc hết, token), `NotificationTypeTest`.

### P1-05

- 01/12/2026 (AI) ở `feature/p1-05-claim`, tách từ `main`: `claim/application/ClaimService`, `claim/infrastructure/ClaimRepository`, `claim/presentation/ClaimController`. Domain (`ClaimStateMachine`, `ClaimAccess`, `AttemptPolicy`) đã có sẵn từ trước, không sửa. Không có migration mới: bảng `claims`, `handovers`, `reports` có từ P1-01.
- Endpoint: `GET /items/{id}/question`, `POST /items/{id}/claims`, `GET /claims?role&status&cursor&limit`, `GET /claims/{id}`, `POST /claims/{id}/accept | reject | withdraw | cancel | dispute`.
- Đổi trạng thái tin đi qua `ItemService.applyClaimEvent` (I3, I4) trong cùng transaction, đúng quy tắc 08 "gọi service của module kia". Đọc tin qua `ItemQueryService.find`, `question`, `fullView`.
- C1 ghi claim bằng `insert ... select ... where exists (tin found, open, chưa xóa)`, nên tin vừa đổi trạng thái thì không lọt claim. Claim mở trùng → 409 `CLAIM_ALREADY_OPEN`. Quá BR-05 → 429 `ATTEMPT_LIMIT`. Hai người chặn nhau → 404 (X26).
- C2: hai luồng cùng chấp nhận hai claim của một tin thì luồng sau vỡ unique index `claims_one_accepted_per_item_ux` → 409 `INVALID_STATE` (`ClaimFlowIT.concurrentAcceptsOnlyOneWins`).
- `ClaimDto` có `role` (`claimant` / `finder`, null với admin), `item` (`ItemSummaryDto`), `question`, `answer` (null với admin), `otherParty` (`UserPublicDto`). `exactLocation` và `images` (cả ảnh nhạy cảm) chỉ có khi claim `accepted` hoặc `completed`.
- `ClaimFlowIT` 10 ca: luồng chấp nhận, claim trùng, BR-05 (rút không đếm), lý do từ chối, hủy và tranh chấp đưa tin về `open` kèm báo cáo, chuyển sai trạng thái → 409, tin đã đóng → 404, danh sách theo vai trò, hai luồng cùng chấp nhận.
- Test truy cập chéo `ClaimAccessTest` 8 ca: X9, X10, X11 (cả claim đã chấp nhận), X12, X26 (chặn hai chiều), admin chỉ xem siêu dữ liệu, Finder không rút thay. `handover-code`, `manual-complete` của X12 và X13 thêm ở P1-06. Thông báo cho bên kia có từ P1-03.
- 01/12/2026 (AI) C4b phần đóng (I7) và xóa (I13): `ItemService` phát `ItemWithdrawn` trong transaction đổi tin, `ClaimService.onItemWithdrawn` (`@EventListener`, đồng bộ, cùng transaction) chuyển mọi claim `submitted` của tin sang `rejected` kèm lý do. Dùng sự kiện để module `item` không phụ thuộc `claim` (chiều ngược lại đã có). C1 thêm `for share` vào câu kiểm tin để claim gửi đúng lúc tin đang bị đóng không lọt qua. Test: `ClaimFlowIT.closingOrDeletingItemRejectsPendingClaims`. **Còn lại:** hết hạn (I8 → `AUTO_CANCEL`) làm ở P1-14, admin gỡ (I12) ở P1-10, chỉ cần thêm `Reason` mới. Xóa tài khoản (V16) vẫn giữ nguyên claim của người kia như thiết kế.
- `blockedEitherWay` đọc thẳng bảng `user_blocks` (shortcut, chuyển sang service khi làm R03).
- **Chạy test trên máy dùng Docker Kiri** (engine báo phiên bản 0.2.0): đặt `TESTCONTAINERS_RYUK_DISABLED=true` và `TESTCONTAINERS_CHECKS_DISABLE=true` trước `./mvnw verify`. Docker Desktop thì không cần. Đặt biến trong PowerShell (`$env:...`) rồi chạy `.\mvnw.cmd verify`; đặt kiểu `VAR=true ./mvnw` trong Git Bash thì Testcontainers không nhận.

### P1-11

- Phần lớn đã làm ở các việc trước, P1-11 rà lại và thêm test cho đường còn thiếu:
  - Không ký URL ảnh nhạy cảm cho người không có quyền: `ItemViews` (chi tiết, danh sách, tìm kiếm, món có thể khớp, dòng tóm tắt trong claim) dùng `ItemAccess.imagesVisible`; test X5 (`ItemAccessTest`), `ItemListIT.sensitiveItemsHaveNoThumbInList`, `SearchIT.sensitiveResultHasNoThumb`.
  - Claimant chỉ thấy ảnh nhạy cảm qua `ClaimDto.images` khi claim `accepted`/`completed` (03 §3.2); `GET /items/{id}` vẫn không có ảnh. Test mới `ClaimFlowIT.sensitiveImagesOnlyAfterAccept`.
  - Job embedding không gửi ảnh nhạy cảm cho Groq/Gemini: `EmbeddingJobIT.sensitiveItemSendsNoImagesToAnyAi` (P0-10). Đổi sang danh mục nhạy cảm thì xóa `ai_caption` (P0-06).
  - Tin `lost` nhạy cảm không kèm ảnh: `ItemRules` (P0-05), sửa sang danh mục nhạy cảm khi có ảnh → 400.
- Admin vẫn xem được ảnh nhạy cảm (đúng ma trận 03, để kiểm duyệt).

### P1-06

- Endpoint: `POST /claims/{id}/handover-code` (Finder, trả `{code, expiresAt}`), `POST /claims/{id}/handover {code}` (chủ quét), `POST /claims/{id}/manual-complete {reason}` (Finder, 10–200 ký tự).
- Mã sai, hết hạn hoặc đã bị mã mới thay → 409 `HANDOVER_CODE_INVALID`; quét lại sau khi xong → 409 `INVALID_STATE` (máy trạng thái chặn). Xong thì mã bị xóa khỏi `handovers`.
- C6, C6b trong một transaction: claim `completed`, tin found → `returned` (I5), tin lost gắn kèm → `returned` nếu còn `open`, các claim `submitted` khác của tin → `rejected` ("Món đồ đã được trả cho người khác.") kèm thông báo, hai bên nhận thông báo `handover_done`.
- `moderation/ReputationService.handoverByQr`: +10 cho Finder, ghi `reputation_events` và cộng `users.reputation`. C6b không cộng.
- Test: `ClaimFlowIT` thêm 3 ca (QR đủ tác dụng phụ, mã sai/cũ/hết hạn, tự xác nhận); `ClaimAccessTest` thêm X12 (claimant tạo mã, tự xác nhận → 403) và X13 (Finder tự quét → 403, người ngoài quét mã đúng → 404).

### P1-12

- Nhánh tách từ `feature/p1-02-doi-chieu`: gộp P1-02 trước.
- `POST /items/{lostId}/found-reports {foundItemId}` → 201 `{matchId}`. Chấm cặp bằng `MatchScorer` không qua lọc cứng, ghi `match_candidates` với `source='finder_report'` bất kể điểm; không cần vector (Gemini hỏng vẫn chạy, kịch bản dự phòng 09). Cặp đã bị ẩn thì hiện lại.
- Quyền: tin `foundItemId` của người khác → 403 (X8); tin mất của chính mình → 403; tin mất không thấy được hoặc hai người chặn nhau → 404; một trong hai tin không `open` → 409.
- Thông báo `found_reported` (nhóm MATCH) cho chủ tin mất, chỉ lần đầu Finder báo cặp đó; báo lại trả cùng `matchId`.
- Chấm lại tự động (P1-02) không hạ `finder_report` về `auto` và không xóa cặp này.
- App: nút "Tôi nhặt được món này" ở chi tiết tin mất của người khác → `src/app/items/[id]/report.tsx` chọn tin nhặt được đang mở của mình (hoặc đăng tin mới). `ItemRow` thêm `onPress` tùy chọn.
- Test: `MatchIT` thêm 3 ca (báo không cần điểm, báo một lần; X8; tin của mình và chặn nhau).

### P1-08

- Nhánh tách từ `feature/p1-06-ban-giao` (tránh xung đột ở `ClaimService`): gộp P1-06 trước.
- `common/WebSocketConfig`: STOMP ở `/ws` (không SockJS), simple broker `/queue`, heartbeat 20 s/20 s. Frame `CONNECT` phải có `Authorization: Bearer <JWT>` hợp lệ và tài khoản `active` (X20, như X19 ở REST); Principal là `userId`. Chỉ cho SUBSCRIBE `/user/queue/events`, SEND bị từ chối. `SecurityConfig` cho `/ws` đi qua (xác thực ở CONNECT).
- `common/WsEventPublisher.send(userId, event)`. Sự kiện hiện có: `notification.created` (sau commit, trong `NotificationService.push`), `claim.updated` (mọi lần đổi trạng thái claim, gửi cả hai bên sau commit, kể cả C4b và claim bị từ chối khi bàn giao xong). `message.created` thêm ở P1-09.
- `@IntegrationTest` chạy cổng thật ngẫu nhiên (`RANDOM_PORT`) để test nối STOMP thật; vẫn một context cho mọi test.
- Test: `WebSocketAccessTest` 4 ca: X20 (không JWT, JWT sai, tài khoản bị khóa), X21 (C không nhận sự kiện claim A–B; A, B nhận `claim.updated`, B nhận `notification.created`), SEND bị đóng phiên.
- App: `src/lib/ws-client.ts` (`useLiveEvents` gắn ở `_layout`), nhận sự kiện thì `invalidateQueries` theo `src/lib/ws-events.ts` (`notifications`, `claims`, `claims/<id>`). Nối lại sau 5 s, nối lại xong thì tải lại hộp thư và claim. Dùng `forceBinaryWSFrames` + `appendMissingNULLonIncoming` cho React Native.
- Chưa thử qua Render (U6: Render có giữ WebSocket không).

### P1-09

- Nhánh tách từ `feature/p1-08-websocket`: gộp P1-06, P1-08 trước.
- Module `chat/`: `GET /claims/{id}/messages?after&limit` (1–100, mặc định 50, cũ trước) trả `[{id, mine, body, createdAt}]`; `POST /claims/{id}/messages {body}` (1–1000 ký tự sau khi bỏ khoảng trắng) → 201.
- Quyền đi qua `ClaimService.forParticipant`: người ngoài và admin → 404 (X14). Gửi khi claim không `accepted` → 409 (X15); câu INSERT kiểm lại `status='accepted'` lúc ghi. Đọc: claim chưa từng được chấp nhận trả `[]`, sau khi xong/hủy vẫn đọc được.
- Gửi xong: sự kiện `message.created` cho hai bên sau commit; bên kia nhận thông báo `chat_message` (nhóm CHAT) **chỉ khi chưa có thông báo chat chưa đọc cho claim đó** (`NotificationService.notifyOnce`), để hộp thư không ngập. **Sửa ở P2-07:** push từng tin, chỉ hộp thư còn gộp.
- App: `src/features/claims/` (`claims-api.ts`, `use-claims.ts` với `claimKeys`, `use-chat.ts`, `chat-thread.tsx`), màn `src/app/claims/[id]/chat.tsx`. Tin tải lại theo sự kiện WebSocket, dự phòng tải lại mỗi 15 s khi đang mở màn. Icon `send` thêm vào `Icon`.
- Chưa có nút mở chat từ chi tiết claim: màn chi tiết claim làm ở P1-07.
- Mỗi tin nhắn đặt lại `last_activity_at` của tin nhặt được (05 §5.1), để claim hủy sau thời gian dài chat thì tin không hết hạn ngay mà không được báo.
- Test: `ChatIT` 3 ca, `ChatAccessTest` 2 ca (X14 người ngoài và admin; X15 trước khi chấp nhận và sau khi xong).
- 08/12/2026 (AI) ở `feature/chat-anh-vi-tri-xoa-thong-bao` (ngoài đề cương, Kiên yêu cầu): chat (claim và nhãn QR) gửi được **ảnh** và **vị trí**; hộp thư có nút **xóa hết thông báo**.
  - Migration `V202612101000__chat_attachments.sql`: `chat_messages` thêm `image_path`, `location geography(Point, 4326)`; `body` thành không bắt buộc, ràng buộc mỗi tin đúng một trong chữ, ảnh, vị trí. Cần người khác đọc SQL.
  - API: `POST .../messages {location: {lat, lng}}`, `POST .../messages/image` (multipart `image`, JPEG ≤ 1 MB); tin trả thêm `imageUrl` (signed URL 1 giờ) và `location`. `DELETE /notifications` (204). Đã ghi ở 06 §6.2.
  - Ảnh lưu `chat/claims/<claimId>/<uuid>.jpg`, `chat/scans/<scanId>/<uuid>.jpg`. Xóa khỏi Storage (`StorageClient.delete`, lỗi chỉ ghi log) khi: ghi tin lỗi sau khi đã tải ảnh, xóa nhãn QR, xóa tài khoản (kèm ảnh đại diện; sau commit). Chưa gọi thử API xóa của Supabase thật.
  - App: nút gửi ảnh (chụp hoặc thư viện, thu về 1024 px), gửi vị trí hiện tại (hỏi xác nhận); thẻ vị trí mở Google Maps, ghi khoảng cách nếu đã có quyền vị trí (không tự hỏi quyền). Ảnh chạm để xem toàn màn hình: chụm hai ngón phóng 1–4× quanh chỗ ngón tay, kéo một ngón, chạm đúp, không trượt quá mép ảnh (`zoomable-image.tsx`, công thức ở `utils/zoom.ts` có test). Lần đầu dùng `react-native-gesture-handler` + `react-native-reanimated` (có sẵn từ đầu dự án); development build cũ báo thiếu module thì build lại.
  - Test: `ChatIT` (+2 ca ảnh/vị trí), `ChatAccessTest` (X14 với tin ảnh), `TagIT` (xóa nhãn, xóa tài khoản xóa ảnh), `DeleteAccountIT` (ảnh đại diện, ảnh chat), `NotificationAccessTest` (xóa hết chỉ của mình), `ChatImageTest`, `zoom.test.ts`, `maps-url.test.ts`. Test truy cập chéo do AI viết: người làm cần đọc lại (AGENTS.md).

### P1-07

- Nhánh tách từ `feature/p1-09-chat`: gộp P1-06, P1-08, P1-09 trước.
- Màn: `src/app/items/[id]/claim.tsx` ("Đây là đồ của tôi": câu hỏi kín + câu trả lời), `src/app/claims/index.tsx` (danh sách theo vai trò "Tôi gửi" / "Trên đồ tôi nhặt"), `src/app/claims/[id]/index.tsx` (chi tiết, câu hỏi và câu trả lời, vị trí chính xác khi đã chấp nhận, mọi nút của bảng 5.2), `src/app/claims/[id]/handover.tsx` (người nhặt hiện QR `refound:handover:{claimId}:{code}` bằng `react-native-qrcode-svg`, chủ quét bằng `CameraView` của `expo-camera`).
- Lối vào: nút "Đây là đồ của tôi" ở chi tiết tin nhặt được của người khác (tin `open`); nút "Yêu cầu nhận đồ" ở tab "Của tôi".
- Hành động cần lý do (từ chối, hủy, tranh chấp, tự xác nhận) nhập ngay trong màn vì `Alert.prompt` chỉ có trên iOS. Hủy có ô "Báo người kia vi phạm".
- Hàm thuần có test: `claim-actions.ts` (vai trò + trạng thái → nút, bản sao chỉ để hiển thị của bảng 5.2), `parse-handover-qr.ts`.
- Màn QR của người nhặt tải lại claim mỗi 3 s (ngoài sự kiện WebSocket) để chuyển sang "Đã trả đồ xong" khi chủ quét.
- Claim không còn `accepted` (bị hủy, tranh chấp) thì màn QR báo "Không thể bàn giao" thay vì giữ mã cũ. Mã vừa bị server từ chối thì màn quét bỏ qua khi camera đọc lại đúng mã đó, tránh gọi server liên tục.
- `ItemRow` thêm `onPress` tùy chọn (giống nhánh P1-12, cùng một thay đổi).
- Chưa làm: gửi claim kèm `lostItemId` từ app (server đã nhận); khi có thì tin mất cũng chuyển `returned` lúc bàn giao.
- Lưu ý typecheck: `.expo/types/router.d.ts` sinh ở máy (không commit). Route mới mà file cũ thì `tsc` báo lỗi đường dẫn; chạy `npx expo start` một lần để sinh lại.

### P1-10

- Nhánh tách từ `feature/p1-07-app-claim`: gộp các nhánh trước theo thứ tự P1-06 → P1-08 → P1-09 → P1-07 → P1-10.
- `POST /items/{id}/reports {reason}` (1–500 ký tự) → 201; tác giả tự báo → 403; báo lại → 409 `ALREADY_REPORTED`. Đủ 3 người khác nhau có báo cáo `open` và tin đang `open` → `under_review` (I10); tin `claimed` vẫn ghi báo cáo, không ẩn.
- Admin: `GET /admin/reports?status=open|valid|invalid` (200 dòng, kèm `authorId` hoặc `claimantId`/`finderId`), `POST /admin/items/{id}/restore` (I11, báo cáo → `invalid`), `/remove` (I12: `closed`, báo cáo → `valid`, tác giả −10, claim chờ → `rejected` qua `ItemWithdrawn(REMOVED)`), `POST /admin/claims/{id}/resolve {faultUserId?}` (C8: `cancelled`, bên vi phạm −10, báo cáo claim → `valid`/`invalid`; người không phải một bên → 400), `POST /admin/users/{id}/lock`, `/unlock` (không khóa admin).
- `GET /reputation-events?userId=`: chỉ của mình (khác → 403, X22), admin xem được mọi người.
- `ItemService.applyModeration` là chỗ duy nhất đổi tin cho I10–I12. `MeAccessTest` sửa kỳ vọng `/admin/reports` của admin từ 404 sang 200 vì endpoint đã có.
- Chưa làm: chặn người dùng (R03: `POST/DELETE /users/{id}/block`, `GET /me/blocks`, C10), không nằm trong mô tả P1-10.
- App: nút "Báo cáo tin vi phạm" ở chi tiết tin của người khác → `src/app/items/[id]/flag.tsx`; `src/app/admin/index.tsx` (hàng chờ, khôi phục/gỡ tin, xử lý tranh chấp, khóa tác giả), lối vào ở tab "Của tôi" khi `role = admin`. API, hook ở `src/features/moderation/`.
- Test: `ModerationIT` 5 ca, `ModerationAccessTest` (X18 mọi đường admin, X22).

### P1-14

- Nhánh tách từ `feature/p1-10-kiem-duyet` (cùng sửa `ItemWithdrawn`, `ClaimService`): gộp sau P1-10.
- `item/application/ItemExpiryJob` (mỗi giờ, phút 0) và `claim/application/ClaimExpiryJob` (mỗi giờ, phút 5), cả hai chạy thêm một lần khi server khởi động (`ApplicationReadyEvent`), vì Render cho server ngủ và GitHub Actions đánh thức mỗi ngày. Lỗi chỉ ghi log, lượt sau chạy lại.
- I8: tin `open` có `last_activity_at` cũ hơn 30 ngày → `expired`, báo tác giả `item_expired`; phát `ItemWithdrawn(EXPIRED)` nên claim `submitted` của tin → `cancelled` (C4b, khác với đóng/xóa/gỡ là `rejected`), báo người gửi `claim_expired`.
- I8a: còn ≤ 3 ngày (không hoạt động 27 ngày) và chưa báo → đặt `expiry_warned_at`, báo `item_expiring` một lần. Có hoạt động thì `touchActivity` xóa `expiry_warned_at`, nên lần im lặng sau được báo lại.
- C9: claim `submitted`/`accepted` có `updated_at` cũ hơn 7 ngày và không có tin nhắn trong 7 ngày → `cancelled` ("Tự hủy sau 7 ngày không có hoạt động."); claim đã chấp nhận thì tin về `open` (I4), xóa mã QR. Báo hai bên `claim_expired`, gửi `claim.updated` qua WebSocket.
- Tin về `open` vì claim nhả tin (I4) hoặc admin khôi phục (I11) được đặt lại `last_activity_at`: nếu không, tin claimed hay chờ duyệt quá 30 ngày sẽ hết hạn ngay lượt job sau mà không được báo trước. Tài liệu 05 không ghi điểm này.
- Test `ExpiryIT` 4 ca: truyền thẳng "bây giờ" vào job và lùi mốc hoạt động bằng SQL, thay cho `Clock` giả (dựng `Clock` giả phải có context Spring riêng, tốn thêm một container).

### P1-04

- Nhánh tách từ `feature/p1-14-het-han` (cuối chuỗi P1-06 → P1-08 → P1-09 → P1-07 → P1-10 → P1-14): gộp sau cùng. Chạm thông báo đối chiếu mở `/items/{id}/matches` của P1-02, nên cần cả nhánh P1-02.
- `src/features/notifications/hooks/use-push.ts`: sau khi đăng nhập (và đặt tên xong) xin quyền, tạo kênh Android `default`, lấy Expo push token bằng `projectId` trong `app.config.ts`, gửi `PUT /me/push-token`. Máy ảo bỏ qua. Không cho quyền thì vẫn còn hộp thư.
- App đang mở: không hiện banner, chỉ tải lại hộp thư (`setNotificationHandler`, ADR-08). Chạm thông báo (kể cả lúc app đóng, `useLastNotificationResponse`): đánh dấu đã đọc và mở màn theo `notification-route.ts` (claim → `/claims/{id}`; `match_found`, `found_reported` → `/items/{id}/matches`; tin khác → `/items/{id}`; dữ liệu lạ → hộp thư).
- Server thêm `type` vào `data` của push (cần để chọn màn).
- Đăng xuất gọi `unregisterPush` trước khi xóa JWT (`DELETE /me/push-token`), để máy này thôi nhận push của tài khoản cũ.
- Tab mới "Thông báo" (`src/app/(tabs)/inbox.tsx`) có số chưa đọc trên tab, "Đã đọc hết", cuộn tải thêm. Màn `src/app/settings/notifications.tsx` bật/tắt bốn nhóm (`PUT /me/notification-prefs`), lối vào ở tab "Của tôi".
- Test: `notification-route.test.ts`. Chưa thử push thật (cần `google-services.json` và development build có FCM).

### G01

- Migration `V202612091600__item_identity_cover.sql`: `items.public_images` (CHECK chỉ tin `found`), `items.id_hint`, `item_images.cover_full_path`/`cover_thumb_path` (có đủ cặp hoặc không), bảng `item_identifiers` (HMAC 32 byte, index `suffix_hmac`), thêm `'identity'` vào `match_candidates.source`. **Chưa chạy trên Supabase thật.**
- **Biến môi trường mới `IDENTITY_HMAC_KEY`** (≥ 32 byte, ghi ở `docs/setup.md`): thiếu thì server không khởi động, mọi người chạy server phải thêm vào `server/.env`; đặt trên Render trước khi deploy bản có G01.
- `ItemAccess.imagesVisible` đổi thành `ItemAccess.images` trả `ORIGINAL`/`COVER`/`NONE`; `ItemViews` ký URL đúng bản, ảnh thiếu bản che thì bỏ hẳn chứ không trả ảnh gốc thay. `ClaimDto` (claimant được chấp nhận) vẫn dùng ảnh gốc qua `fullView`.
- PATCH: `identity` không gửi là giữ, gửi cả hai ô trống là xóa (khác bản đầu của 13.5 ghi `identity: null`, đã sửa tài liệu). `publicImages` chỉ tắt được.
- Test: `IdentityNormalizerTest`, `IdHintTest`, `IdentityHasherTest`, ca mới ở `ItemRulesTest`, `ItemAccessRulesTest`; `CreateItemIT` thêm 4 ca (lưu bản che + chỉ HMAC, gõ khác cách cùng HMAC, PATCH, lỗi 400).
- **Còn nợ, người làm tự viết (AGENTS.md):** test truy cập chéo cho bản che: người lạ `GET /items/{id}`, `GET /items`, tìm kiếm với tin giấy tờ `publicImages = true` chỉ nhận URL `_cover`, không bao giờ URL ảnh gốc; `publicImages = false` thì không có ảnh (X5).

### G02

- Làm chung nhánh với G01. `ItemService` phát `IdentityChanged` khi tạo tin có nhận diện, sửa nhận diện, hoặc đổi danh mục của tin đang có nhận diện; `IdentityMatcher` nghe sau commit, chạy `MatchService.matchIdentity` trong transaction riêng (`REQUIRES_NEW`, vì sau commit transaction cũ vẫn gắn với luồng), lỗi chỉ ghi log.
- Lý do khớp lưu ở `components.identity` (`full` / `suffix`); `GET /items/{id}/matches` thêm lý do đầu tiên "Trùng họ tên và 4 số cuối trên thẻ" hoặc "Trùng 4 số cuối trên thẻ" (13.4 sửa chữ cho trường hợp một bên không nhập họ tên).
- Đối chiếu nền gặp cặp `identity` thì giữ nguồn, lý do và lấy điểm cao hơn; sửa nhận diện mà không còn trùng thì cặp `identity` bị xóa.
- `IdentityMatchIT` (4 ca): trùng cả hai cách 5 km, 10 ngày → báo cả hai, sửa lại không báo lần hai; chỉ trùng số → lưu không báo, chỉ trùng tên → bỏ; chặn nhau → không có; sửa số hoặc đổi sang ví → mất ứng viên. DB dùng chung giữa các IT nên test dùng họ tên, số ngẫu nhiên.

### G03

- Form đăng tin nhặt được giấy tờ: `CoverSection` (`cover-section.tsx`) chọn "Ẩn ảnh (khuyên dùng)" / "Hiện ảnh đã che"; hiện thì mỗi ảnh mở `CoverEditor` trong `Modal`, xem lại bản che ở cỡ thật, tick "Tôi đã tô kín…". Bản che giữ trong bộ nhớ theo `uri` ảnh, **không vào nháp**: thoát form là phải vẽ lại; vẽ lại thì bỏ tick.
- Ô "Họ tên trên thẻ" + "4 ký tự cuối" (nhãn theo danh mục) cho cả tin mất lẫn nhặt được, không lưu vào nháp. Luật khớp server: ô số cần ≥ 4 chữ cái không dấu hoặc chữ số (`Đ123` bị từ chối vì server bỏ chữ có dấu).
- Chọn danh mục giấy tờ khi câu hỏi kín còn trống thì điền sẵn câu hỏi và đáp án của 13.4. Ví, balo nhặt được hiện nhắc "Không chụp giấy tờ bên trong ví, balo" (chữ ngay trong mục Ảnh, không dùng `Banner` vì `Banner` là dải nổi đầu màn).
- Màn sửa: nhập lại cả hai ô để thay (server không trả chữ cũ), nút xóa thông tin trên thẻ, nút ẩn ảnh đã che (không bật lại được).
- `idHint` hiện sau tên danh mục ở `ItemRow` (danh sách, bản đồ, tìm kiếm, hồ sơ) và dưới tiêu đề ở chi tiết.
- **Chưa thử trên máy thật** (cần development build có Skia của G04); chưa có ảnh chụp màn.

### G04

- `@shopify/react-native-skia` 2.14.0 (cài bằng `npx expo install`): **thư viện native, cả nhóm phải build lại development build** sau khi gộp.
- `cover-editor.tsx` (`CoverEditor`): bút 3 độ dày 3/5/8% cạnh dài ảnh, ô chữ nhật đen đặc, hoàn tác, xóa hết, Hủy/Xong; trả `{ full, thumb }` JPEG 1024/512 px (≤ 1 MB, quá thì hạ chất lượng một lần) để gửi phần `coverFull`/`coverThumb`. Nét lưu theo tọa độ ảnh gốc, cùng một cảnh Skia vẽ cho màn hình và bản xuất.
- Hàm thuần `utils/cover-strokes.ts` có test. Chưa nối vào form (G03); **chưa thử trên máy thật**, nhất là xuất JPEG bằng `encodeToBytes` trên Android.
- **Sửa 09/12/2026: bỏ Skia.** Build EAS development (gói miễn phí, 4 vCPU, 15,6 GB) chết 4 lần liền ở bước biên dịch C++ (`shopify_react-native-skia:buildCMakeDebug`), kể cả khi chỉ build `arm64-v8a` và tắt Gradle song song; một lần treo đến hết giới hạn 45 phút. Thay bằng: `CoveredImage` (`covered-image.tsx`) hiện ảnh `expo-image` + nét SVG; `CoverEditor` chỉ trả danh sách nét (tỉ lệ 0–1); form gửi `data.covers`; server `CoverPainter` vẽ nét lên bản lớn/nhỏ của ảnh gốc (`CoverPainterTest` tính tay trên ảnh 100×50, `CreateItemIT` kiểm điểm ảnh bản che). Gỡ `@shopify/react-native-skia` khỏi `package.json`; vẫn phải build lại development build một lần vì `expo-haptics` có sau bản build EAS thành công gần nhất (23/11).

### P2-06

- `PlaceSearch` gọi `Location.geocode` của `expo-location/next` (có từ 58.0.22, development build cũ hơn phải build lại). Không dùng `geocodeAsync`: hàm cũ đòi quyền vị trí, chỉ trả một tọa độ không kèm tên.
- Mỗi lần tìm gọi hai câu, nguyên văn và thêm "TP.HCM": tìm "Đại học Bách khoa" một mình chỉ ra Hà Nội.
- Chữ người dùng gõ gửi cho dịch vụ địa chỉ của điện thoại (thường là Google), đã ghi vào trang Quyền riêng tư và `site/`.
- Còn thiếu: thử trên máy thật (bàn phím, danh sách che bản đồ, máy 360 dp).
### P2-05

- API: `GET /chats`, `POST /chats/{kind}/{id}/read` (06 §6.2). Một câu SQL gộp chat của claim và của lượt quét nhãn (`ChatRepository.threads`), không migration. Người quét nhận `title` null: không được biết tên nhãn.
- "Chưa đọc" lấy từ thông báo chat, nên "Đã đọc hết" hay "Xóa hết" ở Thông báo cũng làm mất chấm. Lời nhắn đầu khi quét nhãn là thông báo `tag_scanned` nên chưa có chấm.
- `ChatThread` gọi `/read` khi mở và khi có tin mới của người kia. Trước đây vào chat không qua thông báo thì thông báo cũ vẫn chưa đọc và các tin sau không báo nữa.
- Còn thiếu: test truy cập chéo X30 (người làm tự viết); thử trên máy thật (nhãn 6 tab ở máy 360 dp và cỡ chữ lớn, hai tài khoản nhắn nhau).

### P2-07

- Server push từng tin (`NotificationService.notifyChat`, `notifyTagChat`); hộp thư vẫn một dòng chưa đọc cho mỗi cuộc. Tiêu đề "Tin nhắn mới từ <tên>"; chat nhãn QR không có tên vì hai bên ẩn danh. Không gửi nội dung tin.
- Android: kênh riêng `messages` ưu tiên cao để bật popup, `priority: high` để tới nhanh khi máy ngủ, `tag` để mỗi cuộc chat chỉ chiếm một dòng trên khay. App đang mở thì không hiện gì.
- Sửa kèm: rời app khi đang mở cuộc chat thì tin tới không còn bị tự đánh dấu đã đọc.
- **Thứ tự phát hành: cả nhóm cài app mới trước, rồi mới deploy server.** Máy chưa có kênh `messages` sẽ không hiện thông báo chat.
- Còn thiếu: thử trên hai máy thật (app chạy nền, vuốt tắt, màn khóa; máy Xiaomi, Oppo có thể chặn để tiết kiệm pin).

## Nhật ký

| Ngày       | Ai                 | Việc                                                                                                                                                                                                                              |
| ---------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 22/11/2026 | Nhóm               | Khởi tạo project Expo (commit `aea9c46`)                                                                                                                                                                                          |
| 22/11/2026 | AI kiến trúc       | Viết thiết kế kiến trúc v0.1 trong `docs/kien-truc/`                                                                                                                                                                              |
| 22/11/2026 | Nhóm               | Chốt D1 (đăng nhập Google / SĐT), D2 (signed URL), D3 (không chia việc cố định); tạo file tiến độ này                                                                                                                             |
| 22/11/2026 | Nhóm               | Chốt D9 (commit thẳng file tiến độ khi nhận việc)                                                                                                                                                                                 |
| 22/11/2026 | AI (Claude)        | S02: sửa BRD v0.2, đề cương, `AGENTS.md`, `docs/setup.md`; chốt D4 (cắt NFC, geofence)                                                                                                                                            |
| 22/11/2026 | AI (Claude)        | S01: chốt các ADR còn đề xuất theo ủy quyền của Kiên; ADR-08 đổi sang luôn push; BRD mục 9 theo ADR-11                                                                                                                            |
| 23/11/2026 | Kiên               | D5: chỉ dùng Gemini API (`gemini-embedding-2`), bỏ Groq, Jina; sửa ADR-02, 04 §4.6, BRD, `AGENTS.md`, `setup.md`                                                                                                                  |
| 23/11/2026 | AI (Claude)        | Kiểm `server/.env`: đủ biến; Storage, Gemini (U3), Groq (U8) gọi thật thành công                                                                                                                                                  |
| 23/11/2026 | AI (Claude)        | S06: thêm thư viện 8.1 + plugin; S10: `FakeFirebaseIdp` cho X23                                                                                                                                                                   |
| 23/11/2026 | Kiên               | D11 (Groq `qwen/qwen3.8-27b` mô tả ảnh), D12 (bỏ S08), D13 (chấp nhận các giả định U), D6 (ADR-09 chốt); sửa ADR-02, 04, 07, 01, 02, BRD, `setup.md`                                                                              |
| 22/11/2026 | Kiên               | S05: Firebase Auth (Google), SHA-1, `google-services.json`, project EAS; U18 đối chiếu tài liệu                                                                                                                                   |
| 22/11/2026 | Kiên               | D10: bỏ đăng nhập SĐT + OTP, chỉ Google; sửa ADR-05, BRD v0.3 và tài liệu liên quan                                                                                                                                               |
| 22/11/2026 | Kiên + AI          | S04: Supabase xong, server local nối pooler thành công; ghi U1, U7                                                                                                                                                                |
| 23/11/2026 | AI (Claude)        | R03, R04: thiết kế (03 §3.5) + migration chặn người dùng, điều khoản; đã chạy trên Supabase                                                                                                                                       |
| 23/11/2026 | Kiên               | Chốt D14: phát hành lên CH Play                                                                                                                                                                                                   |
| 23/11/2026 | AI (Claude)        | Thêm D14 (chờ nhóm quyết lên CH Play) và nhóm việc R01–R07                                                                                                                                                                        |
| 23/11/2026 | AI (Claude)        | P0-02: đăng nhập Firebase → JWT, `/me`, `/users/{id}`, `UserStatusFilter`, `ProblemDetail`; test X17, X19, X23                                                                                                                    |
| 23/11/2026 | AI (Claude)        | P0-01: migration P0 + `CoreP0MigrationIT` (sửa CHECK `radius_m`, thêm 3 ràng buộc); đã chạy trên Supabase                                                                                                                         |
| 28/11/2026 | Nhóm               | Gộp P0-09, P0-11, P0-05, P0-06, P0-10, P0-12 (server) vào `main` (PR #10–#16); ✅ P0-06, P0-09, P0-11                                                                                                                             |
| 23/11/2026 | AI (Claude)        | P0-12 (server): `POST /search`, cache vector truy vấn, hạ cấp khi Gemini lỗi, khoảng cách tới vị trí công khai                                                                                                                    |
| 23/11/2026 | AI (Claude)        | P0-10: job embedding (Gemini + Groq, thuê việc, lùi dần, tạm dừng khi 429), gọi thật hai dịch vụ qua client của server                                                                                                            |
| 23/11/2026 | AI (Claude)        | P0-06: đọc/sửa/đóng/gia hạn/xóa tin, `/secret`, danh sách có con trỏ; test X1–X6                                                                                                                                                  |
| 23/11/2026 | AI (Claude)        | P0-05: `POST /items` (multipart, BR-09 có khóa, ảnh lên Storage trước transaction), `GET /categories`                                                                                                                             |
| 23/11/2026 | AI (Claude)        | P0-11: `MatchScorer`, `MatchReasons`, `MatchWeights` (kiểm lúc khởi động) + ví dụ tính tay 4.2                                                                                                                                    |
| 23/11/2026 | AI (Claude)        | P0-09: máy trạng thái tin/claim, `ItemAccess`, `ClaimAccess`, `AttemptPolicy`, `HandoverCode` + test mọi tổ hợp                                                                                                                   |
| 22/11/2026 | AI (Claude)        | S03 (máy Kiên), S07 phần code + đo local, S09 workflow, S10 phần Testcontainers (U9 đúng); chưa commit                                                                                                                            |
| 28/11/2026 | AI (Claude)        | P0-04 design system, P0-03 đăng nhập ở app, P1-01 migration P1, P0-13 bộ đánh giá + `--seed`, R02 trang chính sách; ở nhánh, chưa push                                                                                            |
| 29/11/2026 | AI (Claude)        | Kiểm Supabase thật: 4 migration đã chạy, P1-01 ✅; ghi kết quả đăng nhập trên máy thật (S06, P0-03, U17, U18); sửa các dòng "chưa push" đã gộp qua #20–#26                                                                        |
| 29/11/2026 | AI (Claude)        | P0-07 đăng tin, P0-08 bản đồ + danh sách + chi tiết + tin của tôi; làm lại giao diện P0-03, P0-04 (ba PR xếp chồng); P0-05, P0-10 ✅ sau khi đăng tin thật                                                                        |
| 29/11/2026 | AI (Claude)        | P0-12 màn tìm kiếm ở app; P1-13 chống trùng, P1-15 xóa tài khoản, P1-16 lưu cache khi mất mạng (mỗi việc một nhánh); chạy test tích hợp bằng Kiri cần `TESTCONTAINERS_RYUK_DISABLED=true` và `TESTCONTAINERS_CHECKS_DISABLE=true` |
| 29/11/2026 | AI (Claude)        | Sửa tiến độ sau khi gộp #32–#35: bỏ dòng P1-15, P1-16 bị lặp, ghi PR cho P0-12, P1-13, P1-15, P1-16, cập nhật Tình hình hiện tại                                                                                                  |
| 29/11/2026 | AI (Claude)        | P1-13: nghi trùng theo ảnh gần giống (dHash), [#36](https://github.com/ndkxm/Refound/pull/36)                                                                                                                                     |
| 30/11/2026 | AI (Claude)        | Rà tiến độ với code: thêm trạng thái 🟡 (không giữ file), thêm P0-14, P0-15 (FR-ITEM-03, 05 chưa có ở app), sửa dòng D6, D8 và các ghi chú "chưa commit" cũ; đăng xuất xóa bản nháp đăng tin                                      |
| 01/12/2026 | AI (Claude)        | P0-14: app sửa, đóng, xóa, báo đã tìm thấy, gia hạn tin của mình (`feature/p0-14-quan-ly-tin`), chờ thử trên máy thật                                                                                                             |
| 01/12/2026 | AI (Claude)        | P0-15: lọc danh mục và thời gian ở "Khám phá" (`feature/p0-15-loc-kham-pha`, tách từ P0-14), chờ thử trên máy thật                                                                                                                |
| 01/12/2026 | AI (Claude)        | P1-05: server claim (`feature/p1-05-claim`): gửi, chấp nhận, từ chối, rút, hủy, tranh chấp, xem; còn test X9–X12 do người làm viết                                                                                                |
| 08/12/2026 | AI (Claude)        | Chat gửi ảnh, vị trí; xóa hết thông báo; dọn ảnh chat khỏi Storage (`feature/chat-anh-vi-tri-xoa-thong-bao`), chờ thử trên máy thật                                                                                               |
| 09/12/2026 | Kiên + AI (Claude) | D15: thiết kế tin giấy tờ (`13-giay-to.md`, ADR-19); BRD thêm FR-ITEM-08, FR-ITEM-09, FR-MATCH-07, BR-16, sửa FR-ITEM-07, BR-08; thêm việc G01–G03                                                                                |
| 09/12/2026 | AI (Claude)        | G01: server tin giấy tờ (bản che, gợi ý che bớt, HMAC nhận diện), `feature/g01-giay-to-server`; còn test truy cập chéo do người làm viết                                                                                          |
| 09/12/2026 | AI (Claude)        | G02: đối chiếu theo nhận diện kín (`IdentityMatcher`, `IdentityMatchIT`), cùng nhánh G01                                                                                                                                          |
| 09/12/2026 | AI (Claude)        | G04: màn vẽ che bằng Skia (`cover-editor.tsx`), gộp vào nhánh G01; chưa thử trên máy thật                                                                                                                                         |
| 09/12/2026 | AI (Claude)        | G03: form tin giấy tờ (ẩn/hiện ảnh đã che, ô nhận diện, câu hỏi kín điền sẵn, `idHint`), cùng nhánh G01; chưa thử trên máy thật                                                                                                   |
| 09/12/2026 | AI (Claude)        | G04: bỏ Skia (build EAS hết RAM), vẽ che bằng SVG, server vẽ bản che từ nét (`CoverPainter`), `feature/g04-server-ve-che`; chưa thử trên máy thật                                                                                 |
| 13/12/2026 | Kiên + AI (Claude) | P2-06: ô tìm địa chỉ trên bản đồ (`feature/tim-dia-chi-ban-do`); còn thử trên máy thật |
| 13/12/2026 | Kiên + AI (Claude) | P2-05: tab Chat (`feature/tab-chat`), `ChatListIT` 4 ca; còn test X30 và thử trên máy thật                                                                                                                                        |
| 13/12/2026 | Kiên + AI (Claude) | P2-07: push từng tin nhắn kèm tên người gửi (`feature/thong-bao-tin-nhan`); còn thử trên máy thật |
| 20/12/2026 | Kiên + AI (Claude) | P1-02: tin mở lại (claim bị trả, khôi phục, gia hạn) được đối chiếu lại với tin đăng trong lúc bị khóa (`feature/doi-chieu-khi-mo-lai`) |
| 20/12/2026 | Kiên + AI (Claude) | P0-12: tab Tìm kiếm chọn được vị trí trên bản đồ, chip vị trí đổi ngay, trạng thái rỗng không tràn lên (`feature/tim-kiem-vi-tri`); chưa thử trên máy thật |
| 22/12/2026 | Kiên + AI (Claude) | P1-16: dải mất mạng không che đầu màn, báo rõ khi mất mạng hoặc máy chủ chậm thay vì chỉ xoay; chưa thử trên máy thật |
