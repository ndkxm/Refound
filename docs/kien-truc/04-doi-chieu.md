# 4. Thiết kế đối chiếu

Đây là phần "code của nhóm" quan trọng nhất. AI chỉ cung cấp vector; **lọc, chuẩn hóa, kết hợp, ngưỡng và lý do khớp** là của nhóm, nằm trong một hàm thuần `MatchScorer` (server, Java) có JUnit (FR-MATCH-02).

## 4.1 Tạo embedding

| Bước                  | Chi tiết                                                                                                                                                                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Khi nào               | Tin mới hoặc sửa mô tả/ảnh/danh mục → `embedding_status='pending'`. Job xử lý (mục 4.4)                                                                                                                                                                                                                 |
| Chữ                   | `"title: {tên danh mục} \| text: {mô tả}. {ai_caption}"` (tiền tố tài liệu của `gemini-embedding-2`; bỏ phần `ai_caption` nếu chưa có) → 1 vector `source='text'`                                                                                                                                       |
| Mô tả ảnh             | Trước bước chữ: tối đa 3 ảnh nhỏ 512px → Groq `qwen/qwen3.8-27b` → `items.ai_caption` (một câu tiếng Việt ≤ 40 từ, không hiện cho người dùng). Bỏ qua nếu danh mục `sensitive` hoặc Groq lỗi/429 (ADR-02)                                                                                               |
| Ảnh                   | Mỗi ảnh nhỏ 512px (đã resize ở app) → 1 vector `source='image'`. **Bỏ qua** nếu danh mục `sensitive` (BR-08): tin nhạy cảm chỉ đối chiếu bằng chữ, vị trí, thời gian, danh mục                                                                                                                          |
| Model                 | `gemini-embedding-2`, `output_dimensionality=768` (ảnh và chữ chung không gian vector; vector cắt về 768 được model tự chuẩn hóa). Model này không nhận `task_type`: loại tác vụ ghi trong tiền tố chữ. Ảnh gửi dạng JPEG, tối đa 6 ảnh/request                                                         |
| Câu truy vấn tìm kiếm | `"task: search result \| query: {chữ người dùng gõ}"`, embed đồng bộ khi gọi `/search`; kết quả lưu `embedding_cache` theo sha256(model‖input)                                                                                                                                                          |
| Lỗi                   | Thử lại lùi dần 1, 2, 4, 8, 16, 32 phút; sau 6 lần → `failed` (vẫn hiện trong danh sách, đối chiếu chỉ bằng vị trí/thời gian/danh mục). Gemini trả 429 (hết hạn mức theo phút hoặc ngày) → tạm dừng mọi lời gọi 5 phút (biến trong bộ nhớ). Lỗi của Groq không tính ở đây (bỏ mô tả ảnh, xem dòng trên) |

## 4.2 Công thức điểm khớp

Cho một cặp (tin mất L, tin nhặt F), hoặc (câu truy vấn Q, tin F):

```
S = w_v·s_v + w_d·s_d + w_t·s_t + w_c·s_c          w_v + w_d + w_t + w_c = 1
```

| Thành phần            | Giá trị thô                                                                    | Chuẩn hóa về [0, 1]                            | Thiếu dữ liệu                                                      |
| --------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------ |
| `s_v` giống ảnh/mô tả | `cos` = max cosine trên mọi cặp vector (chữ↔chữ, chữ↔ảnh, ảnh↔ảnh) của hai tin | `clamp((cos − c0) / (c1 − c0), 0, 1)`          | 0 (vd. embedding chưa xong)                                        |
| `s_d` khoảng cách     | `d` = `ST_Distance(L.location, F.location)` mét; `r` = `L.radius_m`            | `1` nếu `d ≤ r`, ngược lại `exp(−(d − r) / λ)` | 0 (tìm kiếm không có vị trí: mọi kết quả cùng 0, thứ tự không đổi) |
| `s_t` thời gian       | `Δh` = giờ từ lúc mất tới lúc nhặt                                             | `exp(−max(Δh, 0) / τ)`                         | 0                                                                  |
| `s_c` danh mục        | mã danh mục                                                                    | cùng mã: 1; cùng `group_code`: 0,5; khác: 0    | —                                                                  |

Lọc cứng trước khi chấm (trong SQL): khác loại (BR-01); tin đối ứng `open`, không `under_review`, chưa xóa; `F.happened_at ≥ L.happened_at − 24h` (nhặt trước lúc mất quá 1 ngày là vô lý; cho 1 ngày sai số vì người mất nhớ giờ không chính xác); `ST_DWithin(..., 3000)` (3 km ≈ phạm vi trường).

Tham số _(đo ở H01, xem 4.6)_. Hai bộ, vì đối chiếu nền so tài liệu với tài liệu còn `/search` so câu truy vấn với tài liệu, cosine lệch nhau khoảng 0,05:

| Tham số              | Báo khớp (`DEFAULT`)      | Tìm kiếm (`SEARCH`)       | Ý nghĩa |
| -------------------- | ------------------------- | ------------------------- | ------- |
| `w_v, w_d, w_t, w_c` | 0,50 · 0,20 · 0,25 · 0,05 | 0,50 · 0,20 · 0,15 · 0,15 | Ảnh/mô tả là tín hiệu mạnh nhất. Danh mục nhẹ khi báo khớp vì tên danh mục đã nằm trong chữ được embed, và người dùng hay chọn lệch |
| `c0, c1`             | 0,80 · 0,95               | 0,70 · 0,95               | `c0` ≈ trung vị cosine của cặp **không** khớp, `c1` ≈ phân vị 90 của cặp khớp; số thiết kế ban đầu 0,15 · 0,60 |
| `λ`                  | 300 m                     | 300 m                     | Ra ngoài bán kính 300 m thì `s_d` còn 0,37 |
| `τ`                  | 72 h                      | 72 h                      | Nhặt sau 3 ngày thì `s_t` còn 0,37 |
| Ngưỡng lưu ứng viên  | 0,50                      | không dùng                | Lưu `match_candidates` để chủ tin xem; chỉ trùng chỗ và giờ (0,45) thì không lưu |
| Ngưỡng thông báo     | 0,70                      | không dùng                | Gửi thông báo "có món giống" (một lần mỗi cặp) |

Chữ hiện trong app ("Rất giống" ≥ 0,65, "Có thể" ≥ 0,45) là mức hiển thị, tách khỏi hai ngưỡng trên.

### Ví dụ tính tay (dùng làm đáp án trong `MatchScorerTest`)

Ví dụ 1, 2 dùng bộ số thiết kế ban đầu (trọng số 0,50 · 0,20 · 0,15 · 0,15, `c0 = 0,15`, `c1 = 0,60`, ngưỡng 0,45 / 0,65); ví dụ 3 dùng `DEFAULT`.

**Ví dụ 1, khớp tốt.** L: tai nghe, mất 20/11 09:00, bán kính 200 m. F: tai nghe, nhặt 20/11 15:00, cách tâm 350 m, `cos = 0,48`.

|       | Tính                                                                               | Giá trị                      |
| ----- | ---------------------------------------------------------------------------------- | ---------------------------- |
| `s_v` | (0,48 − 0,15) / 0,45                                                               | 0,7333                       |
| `s_d` | exp(−(350 − 200) / 300) = exp(−0,5)                                                | 0,6065                       |
| `s_t` | exp(−6 / 72) = exp(−0,0833)                                                        | 0,9200                       |
| `s_c` | cùng mã                                                                            | 1                            |
| `S`   | 0,5·0,7333 + 0,2·0,6065 + 0,15·0,9200 + 0,15·1 = 0,3667 + 0,1213 + 0,1380 + 0,1500 | **0,776** → lưu và thông báo |

**Ví dụ 2, không khớp.** F nhặt trước lúc mất 10 giờ (`Δh = −10`, trong sai số), khác nhóm danh mục, `d = 1500`, `r = 300`, `cos = 0,30`.

|       | Tính                         | Giá trị               |
| ----- | ---------------------------- | --------------------- |
| `s_v` | (0,30 − 0,15) / 0,45         | 0,3333                |
| `s_d` | exp(−1200 / 300) = exp(−4)   | 0,0183                |
| `s_t` | exp(−max(−10, 0) / 72)       | 1                     |
| `s_c` | khác nhóm                    | 0                     |
| `S`   | 0,1667 + 0,0037 + 0,1500 + 0 | **0,320** → không lưu |

**Ví dụ 3, bộ `DEFAULT`.** Như ví dụ 1 (`s_d` 0,6065, `s_t` 0,9200, cùng mã) nên ngữ cảnh góp 0,1213 + 0,2300 + 0,0500 = 0,4013; cosine theo thang của bộ mẫu:

| `cos`              | `s_v`                         | `S`                                              |
| ------------------ | ----------------------------- | ------------------------------------------------ |
| 0,93               | (0,93 − 0,80) / 0,15 = 0,8667 | 0,4333 + 0,4013 = **0,835** → báo                |
| 0,88               | (0,88 − 0,80) / 0,15 = 0,5333 | 0,2667 + 0,4013 = **0,668** → lưu, không báo     |
| 0,786              | dưới `c0` → 0                | 0 + 0,4013 = **0,401** → không lưu               |

Test thêm biên: `cos ≤ c0` → `s_v = 0`; `cos ≥ c1` → `s_v = 1`; `d = r` → `s_d = 1`; `Δh = 0` → `s_t = 1`; tổng trọng số khác 1 → lỗi cấu hình khi khởi động.

### Lý do khớp (FR-MATCH-01)

`MatchReasons.of(components, raw)` (hàm thuần) sinh chuỗi tiếng Việt cho thành phần nổi bật:

| Điều kiện                 | Lý do                                                  |
| ------------------------- | ------------------------------------------------------ |
| `s_v ≥ 0,7`               | "Ảnh/mô tả rất giống"                                  |
| `s_d = 1` / `s_d ≥ 0,5`   | "Trong khu vực bạn mất" / "Cách khu vực mất {d − r} m" |
| `s_t ≥ 0,7`               | "Nhặt {Δh} giờ sau khi mất"                            |
| `s_c = 1`                 | "Cùng danh mục"                                        |
| `embedding_status ≠ done` | "Đang xử lý ảnh, điểm có thể chưa chính xác"           |

## 4.3 Tìm kiếm (FR-MATCH-01)

```mermaid
flowchart LR
  Q["POST /search<br/>chữ và/hoặc ảnh, vị trí, bán kính, thời gian, danh mục"] --> E["Embed truy vấn<br/>(cache trước)"]
  E --> SQL["SQL: lọc cứng + max cosine theo tin<br/>ORDER BY cos DESC LIMIT 50"]
  SQL --> R["Java: MatchScorer cho 50 ứng viên<br/>sắp theo S, trả 20 + lý do"]
```

```sql
-- :q là vector câu truy vấn (một hoặc hai vector nếu có cả chữ và ảnh)
select f.id,
       max(1 - (e.embedding <=> :q)) as cos,
       st_distance(f.location, st_makepoint(:lng, :lat)::geography) as dist_m,
       f.happened_at, f.category
from items f
left join item_embeddings e on e.item_id = f.id
where f.type = :type and f.status = 'open' and f.deleted_at is null
group by f.id
order by cos desc nulls last
limit 50;
```

Gemini lỗi khi tìm kiếm → bỏ `s_v`, xếp theo vị trí/thời gian/danh mục + lọc chữ `description ILIKE '%từ khóa%'`, trả cờ `degraded=true` để app hiện "Tìm kiếm ảnh tạm thời không khả dụng".

## 4.4 Đối chiếu nền (FR-MATCH-03)

Chạy **trong tiến trình Spring**, không thêm hàng đợi ngoài (ADR-01):

|           |                                                                                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kích hoạt | (1) `@TransactionalEventListener(AFTER_COMMIT)` sau khi tạo/sửa tin → chạy ngay trên executor 1 luồng; (2) `@Scheduled(fixedDelay = 30s)` vét những gì còn sót (server khởi động lại, lỗi) |
| Lấy việc  | `SELECT ... FROM items WHERE embedding_status='pending' AND next_embed_at <= now() ORDER BY next_embed_at LIMIT 5 FOR UPDATE SKIP LOCKED`                                                  |
| Đối chiếu | Sau khi embed tin X: lấy tin đối ứng bằng SQL như 4.3 nhưng cosine là max trên cặp vector của **hai tin**; chấm bằng `MatchScorer`; upsert `match_candidates` nếu `S ≥ 0,50`               |
| Thông báo | `MatchScorer.shouldNotify` và `notified_at is null` → báo **cả hai** tác giả (tin mất: `match_found`, tin nhặt: `match_found_finder`), đặt `notified_at`. Ai đăng trước cũng vậy: cặp chỉ được chấm khi tin đăng sau có vector |
| Độ trễ    | Server đang thức: vài giây sau khi đăng. Server ngủ: chính lần đăng tin đánh thức server, nên vẫn trong 2 phút (FR-MATCH-03)                                                               |

Điều kiện báo (`shouldNotify`), chặt hơn ngưỡng lưu để điểm cao chỉ nhờ trùng danh mục/chỗ/giờ không gây thông báo:

1. `S ≥ 0,70`;
2. nội dung: `s_v ≥ 0,5` (`cos ≥ (c0 + c1)/2 = 0,875`);
3. ngữ cảnh: ít nhất 2 trong 3 tín hiệu đồng ý: `s_d ≥ 0,5` (lệch vùng mất ≤ λ·ln2 ≈ 208 m), `s_t ≥ e⁻¹` (nhặt ≤ τ = 72 giờ sau; nới hơn hai tín hiệu kia vì đồ có thể nằm qua đêm, qua cuối tuần mới có người thấy), `s_c ≥ 0,5` (cùng nhóm). Cho phép sai một tín hiệu (chọn nhầm danh mục, nhớ sai chỗ).

Cặp không qua điều kiện báo vẫn lưu nếu `S ≥ 0,50`, hai bên vẫn thấy trong "Món có thể khớp".

Báo khớp chủ động (FR-MATCH-06): Finder chọn tin `found` của mình → server chấm điểm cặp như trên, upsert `match_candidates` với `source='finder_report'` **bất kể ngưỡng**, thông báo ngay cho chủ tin mất. Chủ tin mất muốn nhận đồ vẫn phải gửi claim và trả lời câu hỏi kín (BR-14).

## 4.5 Chống trùng (FR-MATCH-04)

Một món đồ thật chỉ có một người nhặt giữ, nên trùng thực tế là **cùng một người đăng hai lần**. Luật đơn giản, không cần AI, kiểm tra đồng bộ trước khi lưu:

> Cùng `author_id`, cùng `type`, tin cũ chưa đóng, **và một trong hai**:
>
> 1. có ảnh gần giống: dHash 64 bit của bản 512px lệch ≤ 10 bit (bất kể danh mục, vị trí, thời điểm);
> 2. cùng `category`, `ST_DWithin(location, 200 m)`, `|Δ happened_at| ≤ 48h` (cho tin không ảnh).

dHash (thêm 29/11/2026): thu ảnh về lưới 9×8 ô xám (trung bình mỗi ô), mỗi bit là "ô trái sáng hơn ô phải". Server tự tính bằng `javax.imageio` lúc đăng (vài mili giây, không gọi AI), lưu ở `item_images.dhash`; ảnh không giải mã được thì `null` và chỉ còn luật 2. Ảnh nén lại, đổi cỡ, cắt nhẹ vẫn lệch ít bit, nên đổi danh mục hay kéo ghim đi chỗ khác không lách được. Ngưỡng 10 chưa đo trên ảnh thật; đo lại trên bộ mẫu 4.6 (cặp ảnh khác món nhưng cùng kiểu, ví dụ 3 tai nghe đen, không được lệch ≤ 10).

Trùng → `409 DUPLICATE_SUSPECTED` kèm id tin cũ; app hỏi "Bạn đã đăng tin tương tự. Vẫn đăng?" → gửi lại với `force=true`.

## 4.6 Đo độ chính xác (FR-MATCH-05) và thử nghiệm chọn embedding (Q3)

**Bộ dữ liệu mẫu** `server/src/test/resources/eval/`:

- 30 tin `found` có ảnh, 18 tin `lost` dạng truy vấn, mỗi tin có đáp án `expected_found_id`. 12 tin `found` không có tin `lost` nào là nhiễu, giữ số ứng viên ở 30 để top-5 không dễ hơn thực tế (giảm từ 30 cặp ngày 11/12/2026, D16). Ảnh 18 cặp **do nhóm tự chụp trong trường**; ảnh 12 tin nhiễu lấy từ Wikimedia Commons, chỉ CC0 / public domain (`eval/nguon-anh-nhieu.md`).
- Cố ý có "bẫy": 2 ví da đen, 2 hộp tai nghe đen (Redmi, QCY), 2 chuột gaming; tin nhiễu thêm tai nghe, ví, balo. Bộ hiện không có thẻ (danh mục nhạy cảm); nếu thêm thì chỉ dùng thẻ **giả**.
- Mỗi tin 1 ảnh, kể cả tin `lost` (chốt 11/12/2026, D16); trường hợp tin `lost` chỉ có chữ đọc ở dòng chữ↔ảnh. Mô tả kiểu sinh viên viết thật ("tai nghe trắng hộp sứt góc").
- Cùng file dùng làm dữ liệu demo (lệnh seed, `09-kiem-thu.md`).

**Lệnh:** `./mvnw test -Dgroups=eval` → in top-1, top-5, MRR. Vector đã tính lưu ở `eval/cache-<model>.json`; xóa file để tính lại. Chạy lại khi đổi trọng số không tốn token.

**Đo model** (việc P0-13; S08 thử nghiệm trước đã bỏ ngày 23/11/2026). Model đã chốt (ADR-02), nên bộ mẫu không dùng để chọn model mà để:

- đo top-1, top-5, MRR chỉ bằng cosine (chưa có vị trí, thời gian, danh mục), tách riêng ba nhóm truy vấn: chữ↔ảnh, ảnh↔ảnh, chữ↔chữ;
- đo độ trễ p50 một lời gọi và số request cho cả bộ (so với hạn mức free, U2);
- lấy phân bố cosine của cặp đúng và cặp sai để chọn `c0`, `c1`.

Số chiều **768** cố định (U3). Hiệu chỉnh `c0, c1` từ phân bố cosine thu được. Kết quả 11/12/2026 (18 cặp + 12 nhiễu): top-1 94,4%, top-5 100%, MRR 0,972 ở cả bốn cách đo; cosine cặp đúng p50 0,896 · p90 0,958, cặp sai p50 0,715 · p90 0,754 → `c0 = 0,70`, `c1 = 0,95`. Bộ này giờ là `SEARCH`.

**Tham số báo khớp (12/12/2026).** Đối chiếu nền embed cả hai tin dạng tài liệu, kèm mô tả ảnh của Groq (`aiCaption` trong `dataset.json`), nên thang cosine khác tìm kiếm: cặp đúng p50 0,932 · p90 0,958, cặp sai p50 0,751 · p90 0,799. Giờ và tọa độ của bộ mẫu là tự đặt, nên không chọn tham số thẳng trên đó mà mô phỏng: giữ cosine thật, gán lại ngẫu nhiên tòa, giờ, bán kính, có ảnh hay không, có mô tả ảnh hay không (85% có), 20 lượt mỗi kịch bản, 8 kịch bản (chuẩn; mọi món nhặt trong 2 ngày; nhặt chậm; chọn đúng danh mục; 60% nhớ sai chỗ; 90% chỉ có chữ; mọi tin có ảnh; Groq lỗi hết). Nhiều bộ ngang điểm nhau (F1 gộp 0,80–0,82); chọn bộ ít bỏ sót nhất trong số đó mà báo nhầm vẫn thấp, vì bỏ sót một món nặng hơn một thông báo thừa.

| Mô phỏng | Trước (0,70/0,95, báo 0,65): báo đúng · báo nhầm mỗi tin mất | Sau |
| --- | --- | --- |
| Chuẩn | 99% · 0,83 | 89% · 0,13 |
| Mọi món nhặt trong 2 ngày | 99% · 1,21 | 89% · 0,44 |
| Nhặt chậm (nhiều món sau 1–3 ngày) | 98% · 0,83 | 84% · 0,13 |
| Groq lỗi hết | 99% · 1,29 | 96% · 0,23 |

Trên bộ mẫu (`MatchingEvalTest`): tin mất có ảnh báo 17/18 cặp đúng, 1/522 cặp sai; tin mất chỉ có chữ báo 16/18 cặp đúng, 0 cặp sai; cả hai trường hợp đều lưu 18/18 cặp đúng. Quy tắc "chỉ đổi trọng số khi top-5 tăng ≥ 5 điểm" không áp dụng được ở đây vì top-5 đã 100%. Chỉnh trọng số bằng lưới bước 0,05, chỉ đổi khi top-5 tăng ≥ 5 điểm (bộ mẫu nhỏ, tránh khớp quá mức). Mục tiêu G1: top-5 ≥ 70%. Nếu chỉ bằng cosine mà top-5 còn thấp xa mục tiêu, thử gộp chữ và ảnh của một tin thành một vector (nhiều phần trong một `content` cho ra một vector tổng hợp) trước khi tính tới đổi model.

Chi phí: embedding miễn phí ở gói free; khoảng 48 ảnh + 144 đoạn chữ ≈ 190 phần đầu vào (hoặc ít hơn nếu gộp nhiều ảnh mỗi request), chạy lại dùng cache.
