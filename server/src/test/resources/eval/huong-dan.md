# Hướng dẫn làm bộ mẫu và hiệu chỉnh đối chiếu (P0-13 → H01)

Từ lúc chụp ảnh tới lúc có số top-5 và tham số đã hiệu chỉnh. Định dạng file chi tiết ở `README.md` cùng thư mục; lý do
và công thức ở `docs/kien-truc/04-doi-chieu.md` §4.2, §4.6.

**Bộ mẫu dùng để làm gì:** một bài kiểm tra có đáp án. Mỗi tin mất biết trước tin nhặt đúng là tin nào; cho hệ thống
xếp hạng rồi so với đáp án để biết nó đúng bao nhiêu phần trăm (mục tiêu G1: top-5 ≥ 70%) và chỉnh các con số `c0`, `c1`
trong công thức cho sát thực tế.

| Bước                       | Ai              | Thời gian  |
| -------------------------- | --------------- | ---------- |
| 1. Gom đồ theo danh sách   | cả nhóm         | 30 phút    |
| 2. Chụp ảnh                | người A, B      | 1–2 giờ    |
| 3. Viết mô tả, điền JSON   | người A, B      | 1–2 giờ    |
| 4. Chạy đo                 | một người       | 15 phút    |
| 5. Hiệu chỉnh `c0`, `c1`   | người nhận H01  | 1 giờ      |
| 6. Hoàn thiện, mở PR       | người nhận H01  | 30 phút    |

Chia hai người: **A đóng vai người nhặt** (chụp ảnh tin `f..`, viết mô tả tin nhặt), **B đóng vai người mất** (viết tin
`l..`, chụp ảnh tin mất có ảnh). B **không xem ảnh của A** khi viết, để mô tả giống người mất đồ thật.

---

## Bước 1. Gom đồ

`dataset.json` đã có sẵn 30 cặp theo danh sách dưới. Đồ mượn của nhau là được, miễn mỗi dòng là **một món thật**.
Không có món nào thì thay bằng món khác cùng danh mục, sửa chữ trong `description` cho khớp.

| Cặp | Món                                  | Danh mục tin nhặt | Kiểu lệch của tin mất           | Tin mất có ảnh |
| --- | ------------------------------------ | ----------------- | ------------------------------- | -------------- |
| 01  | tai nghe đen #1 (bẫy)                | `earphones`       | chuẩn                           | có             |
| 02  | tai nghe đen #2 (bẫy)                | `earphones`       | hôm sau mới nhặt                | không          |
| 03  | tai nghe đen #3 (bẫy)                | `earphones`       | nhớ sai chỗ                     | có             |
| 04  | bình nước xanh #1 (bẫy)              | `bottle`          | chuẩn                           | không          |
| 05  | bình nước xanh #2 (bẫy)              | `bottle`          | qua cuối tuần mới nhặt          | có             |
| 06  | bình nước xanh #3 (bẫy)              | `bottle`          | nhặt trước giờ mất (nhớ sai giờ)| không          |
| 07  | ví nâu #1 (bẫy)                      | `wallet`          | chuẩn                           | có             |
| 08  | ví nâu #2 (bẫy)                      | `wallet`          | hôm sau                         | không          |
| 09  | thẻ sinh viên **giả** #1 (bẫy)       | `student_card`    | chuẩn                           | không (nhạy cảm) |
| 10  | thẻ sinh viên **giả** #2 (bẫy)       | `student_card`    | nhớ sai chỗ                     | không (nhạy cảm) |
| 11  | tai nghe trắng có hộp                | `earphones`       | chuẩn                           | có             |
| 12  | điện thoại                           | `phone`           | chuẩn                           | không          |
| 13  | củ sạc + cáp                         | `charger`         | chọn nhầm `phone` (cùng nhóm)   | có             |
| 14  | chùm chìa khóa                       | `keys`            | hôm sau                         | không          |
| 15  | balo                                 | `bag`             | chuẩn                           | có             |
| 16  | áo khoác                             | `clothing`        | cuối tuần                       | không          |
| 17  | mũ lưỡi trai                         | `clothing`        | chọn nhầm `other` (khác nhóm)   | có             |
| 18  | sách giáo trình                      | `book`            | chuẩn                           | không          |
| 19  | vở / sổ tay                          | `book`            | nhớ sai chỗ                     | có             |
| 20  | laptop hoặc máy tính bảng            | `laptop`          | chuẩn                           | không          |
| 21  | chuột máy tính                       | `other`           | hôm sau                         | có             |
| 22  | ô / dù                               | `other`           | chọn nhầm `clothing` (khác nhóm)| không          |
| 23  | hộp bút                              | `other`           | chuẩn                           | có             |
| 24  | kính mắt                             | `other`           | nhớ sai chỗ                     | không          |
| 25  | túi vải tote                         | `bag`             | cuối tuần                       | có             |
| 26  | sạc dự phòng                         | `charger`         | chuẩn                           | không          |
| 27  | máy tính cầm tay                     | `other`           | nhặt trước giờ mất              | có             |
| 28  | đồng hồ đeo tay                      | `other`           | hôm sau                         | không          |
| 29  | bình giữ nhiệt (khác màu bình xanh)  | `bottle`          | chuẩn                           | có             |
| 30  | thẻ xe / móc khóa                    | `keys`            | chuẩn                           | không          |

"Bẫy" là các món na ná nhau: hệ thống phải phân biệt được tai nghe đen #1 với #2, #3. Ba món bẫy cùng loại nên **khác
nhau ở chi tiết** (hiệu, vết xước, sticker) để người thật phân biệt được; hệ thống cũng phải phân biệt được.

**Thẻ sinh viên: chỉ dùng thẻ giả** (tự in, tên và mã số bịa). Không chụp thẻ thật, CCCD hay thẻ ngân hàng thật.

## Bước 2. Chụp ảnh

Tổng cộng 74 ảnh: mỗi tin nhặt 2 ảnh (`f01a.jpg`, `f01b.jpg`), 14 tin mất có ảnh mỗi tin 1 ảnh (`l01a.jpg`…).

**Tin nhặt (A chụp)**, như người nhặt chụp vội để đăng:

- Chụp tại chỗ trong trường (bàn thư viện, ghế đá, sàn hành lang), **không** dọn nền trắng, không chỉnh màu.
- Ảnh `a`: cả món đồ; ảnh `b`: góc khác hoặc cận một đặc điểm (logo, vết xước).
- Ánh sáng thật: có ảnh hơi tối, hơi nghiêng cũng được.

**Tin mất có ảnh (B chụp)**, như ảnh chủ đồ chụp từ trước:

- **Chụp lúc khác, chỗ khác, góc khác** với ảnh của A (ví dụ để trên bàn ở nhà, hoặc đang dùng). Không chép ảnh của A:
  hai ảnh giống hệt thì bài kiểm tra quá dễ, số đo vô nghĩa.

**Quy tắc chung:**

- Không có mặt người, không có thông tin cá nhân thật (tên, số điện thoại, biển số xe) trong khung.
- Ảnh phải **đúng chiều** khi mở bằng chương trình bất kỳ: code không đọc thông tin xoay (EXIF). Chép về máy, ảnh nào
  nằm ngang sai thì xoay và lưu lại.
- **Xóa vị trí GPS trong ảnh** trước khi commit (ảnh điện thoại thường ghi tọa độ nơi chụp, kể cả ở nhà): Windows chọn
  hết ảnh → chuột phải → Properties → Details → "Remove Properties and Personal Information" → "Remove the following
  properties" → chọn hết → OK. Hoặc tắt "Lưu vị trí" trong ứng dụng camera trước khi chụp.
- Định dạng JPEG (`.jpg`), kích thước bao nhiêu cũng được (code tự thu nhỏ). Ảnh HEIC của iPhone thì đổi sang JPEG, hoặc
  đặt camera "Most Compatible" trước khi chụp.
- Đặt tên **đúng** như trong `dataset.json` (chữ thường): `f01a.jpg`, `f01b.jpg`, `l01a.jpg`… và chép vào thư mục
  `images/` cạnh file này.

## Bước 3. Viết mô tả, điền `dataset.json`

Mở `dataset.json`. Mọi chỗ ghi **`ĐIỀN:`** là chỗ phải thay. Giờ, tọa độ đã đặt sẵn theo kiểu lệch ở bảng trên; sửa
cho khớp thực tế nếu muốn, nhưng giữ đúng kiểu lệch.

**`description` của tin nhặt (A):** như người nhặt viết, 1–2 câu, có màu, hiệu, đặc điểm, nơi nhặt.

> Nhặt được tai nghe Sony đen ở bàn tầng 2 thư viện, có dán sticker hình sao trên hộp.

**`description` của tin mất (B):** theo trí nhớ, sơ sài, có thể thiếu hoặc hơi sai chi tiết như người thật, đúng kiểu
lệch của dòng đó. Không nhìn ảnh của A.

> mất tai nghe đen hình như hãng sony, để quên ở thư viện sáng nay, ai thấy báo mình với

**`question`, `answer` (chỉ tin nhặt):** câu hỏi xác minh mà chỉ chủ đồ trả lời được, dùng khi nạp demo.

> "question": "Trên hộp tai nghe có dán gì?", "answer": "Sticker ngôi sao"

**Tọa độ `lat`, `lng`:** khung đang dùng tọa độ quanh `10.870, 106.803` để minh họa. **Thay bằng chỗ thật trong trường
mình**: Google Maps → chuột phải vào điểm → bấm dòng số đầu tiên (đã chép, dạng `10.87012, 106.80311`) → dán: số đầu là
`lat`, số sau là `lng`. Tin nhặt đặt đúng chỗ nhặt; tin mất "chuẩn" cách vài chục mét, "nhớ sai chỗ" cách khoảng 500 m.

**Giờ `happenedAt`:** dạng `2026-11-20T09:30:00+07:00` (giữ `+07:00`). Tin mất là lúc mất; tin nhặt là lúc nhặt.

**Các trường khác:** `category` là một trong 14 mã ở `README.md`; `radiusM` (tin mất) 50–2000, khung đặt 200;
`expectedFoundId` (tin mất) đã trỏ đúng tin nhặt cùng số, **không sửa** trừ khi đổi cặp.

Không thêm, bớt tên trường; JSON không cho phép chú thích (`//`). Gõ sai tên trường thì bước 4 báo lỗi ngay.

## Bước 4. Chạy đo

Cần key Gemini của server (hỏi người giữ key, **không** commit, không dán vào chat với AI). Chạy trong thư mục `server/`.

PowerShell:

```powershell
$env:GEMINI_API_KEY = "<key>"; ./mvnw test -Dgroups=eval
```

Bash:

```bash
GEMINI_API_KEY=<key> ./mvnw test -Dgroups=eval
```

Lần đầu gọi Gemini khoảng 190 phần đầu vào (vài lô), lưu vector vào `cache-gemini-embedding-2.json`. Các lần sau đọc
cache, không cần key, không tốn request; sửa ảnh hay mô tả thì chỉ phần đã sửa được tính lại.

Lỗi thường gặp: `Thiếu ảnh f07b.jpg` (sai tên hoặc chưa chép ảnh), `l13.category` (sai mã danh mục), `description
5–1000` (chưa điền hoặc quá dài), `Unrecognized field` (gõ sai tên trường).

Kết quả in ra dạng (số minh họa):

```
=== Đánh giá đối chiếu (gemini-embedding-2, 30 found, 30 lost) ===
Nhóm                            n   top-1   top-5     MRR
chữ↔chữ                        30   46.7%   76.7%   0.590
chữ↔ảnh                        30   40.0%   70.0%   0.531
ảnh↔ảnh                        14   64.3%   92.9%   0.762
kết hợp (max, như /search)     30   53.3%   83.3%   0.655

Cosine cặp đúng: min 0.412 · p10 0.488 · p50 0.611 · p90 0.733 · max 0.802
Cosine cặp sai:  min 0.101 · p10 0.198 · p50 0.297 · p90 0.421 · max 0.598
Gemini: 4 request, p50 2100 ms (lô ≤ 50 phần)
```

Đọc:

- **top-1**: tỉ lệ tin mất có đáp án đứng hạng 1. **top-5**: nằm trong 5 kết quả đầu (người dùng thường chỉ xem chừng
  đó). **MRR**: trung bình 1/hạng, càng gần 1 càng tốt.
- **Dòng quan trọng là "kết hợp"** (đúng cách server chấm). Top-5 ở dòng này ≥ 70% là đạt G1.
- Các dòng tách nhóm cho biết điểm yếu nằm ở đâu, ví dụ chữ↔ảnh thấp nghĩa là mô tả chữ khó khớp với ảnh.
- **Hai dòng cosine** là nguyên liệu cho bước 5.

Lưu lại toàn bộ bảng in ra (chép vào ghi chú H01 trong `docs/tien-do.md`).

## Bước 5. Hiệu chỉnh `c0`, `c1`

Công thức đổi cosine thành điểm nội dung: `s_v = (cos − c0) / (c1 − c0)`, cắt về 0..1. Hiện `c0 = 0,15`, `c1 = 0,60` là
số đoán lúc thiết kế. Đặt lại theo kết quả đo:

- **`c0` ≈ p50 của cặp sai**: món khác thông thường được `s_v = 0`.
- **`c1` ≈ p90 của cặp đúng**: món đúng rõ ràng được `s_v = 1`.
- Làm tròn tới 0,05. Với số minh họa trên: `c0 = 0,30`, `c1 = 0,75`.

Kiểm tra hợp lý trước khi sửa: p50 cặp đúng phải **lớn hơn** p90 cặp sai (minh họa: 0,611 > 0,421). Nếu không, đúng và
sai chồng lấn nhiều; chỉnh tham số không cứu được, xem phần "Nếu chưa đạt" dưới.

Sửa ở `server/src/main/java/com/refound/matching/domain/MatchWeights.java`, hằng `DEFAULT` (tham số thứ 5 và 6):

```java
public static final MatchWeights DEFAULT = new MatchWeights(0.50, 0.20, 0.15, 0.15, 0.30, 0.75, 300, 72, 0.45, 0.65);
```

Sau khi sửa:

1. `MatchScorerTest` sẽ đỏ vì các ví dụ tính tay của 04 §4.2 dùng `DEFAULT`. Trong test, thay `W = MatchWeights.DEFAULT`
   bằng bộ số của thiết kế (`new MatchWeights(0.50, 0.20, 0.15, 0.15, 0.15, 0.60, 300, 72, 0.45, 0.65)`) để ví dụ tính
   tay vẫn đúng, rồi **tự tính tay thêm một ví dụ** với `c0`, `c1` mới làm test cho `DEFAULT`.
2. Điều kiện báo `s_v ≥ 0,5` tính trên thang đã chuẩn hóa, nên tự dịch theo: giờ là `cos ≥ (c0 + c1) / 2`.
3. Cập nhật bảng tham số ở `docs/kien-truc/04-doi-chieu.md` §4.2 (giá trị mới, ghi "đo trên bộ mẫu ngày …").
4. Bước đo ở bước 4 chỉ xếp hạng bằng cosine, nên đổi `c0`, `c1` **không đổi** số top-5 (thứ tự giữ nguyên). Chúng
   ảnh hưởng tới ngưỡng lưu, ngưỡng báo và điểm hiện cho người dùng.

**Trọng số, λ, τ và ngưỡng báo (0,45 / 0,65 / điều kiện báo):** bộ đo hiện **chưa** chấm đủ bốn thành phần nên chưa có
số để chỉnh. Giữ mặc định. Muốn chỉnh thì cần bổ sung vào `MatchingEvalTest`: chấm bằng `MatchScorer` đủ vị trí, giờ,
danh mục (khung đã có sẵn các trường này cho mục đích đó) và đếm thông báo đúng/sai theo `shouldNotify`. Nguyên tắc khi
chỉnh (04 §4.6): lưới bước 0,05, chỉ đổi khi top-5 tăng ≥ 5 điểm, vì bộ mẫu 30 món dễ chỉnh khớp riêng với nó.

**Nếu chưa đạt top-5 ≥ 70%:**

1. Xem lại dữ liệu trước: mô tả tin mất có quá sơ sài không (người thật cũng không viết "đồ của tôi"), ảnh có quá tối,
   quá xa không.
2. Thử gộp chữ và ảnh của một tin thành một vector (04 §4.6) trước khi tính tới đổi model.
3. Vẫn không đạt thì ghi rõ số đo và lý do vào H01; đó là kết quả hợp lệ để báo cáo.

## Bước 6. Hoàn thiện

- [ ] Ảnh đã xóa GPS, không có mặt người, không có giấy tờ thật.
- [ ] Commit `dataset.json`, thư mục `images/`, `cache-gemini-embedding-2.json` (để người khác chạy lại không cần key).
- [ ] Không commit key Gemini, file `.env`.
- [ ] `./mvnw verify` qua (Docker bật); có sửa `MatchWeights` thì `MatchScorerTest` xanh với ví dụ tính tay mới.
- [ ] Thử nạp demo: `./mvnw spring-boot:run -Dspring-boot.run.arguments=--seed` (chạy vào DB local, không chạy vào DB
      thật khi chưa hỏi nhóm), mở app tìm thử vài món.
- [ ] `docs/tien-do.md`: P0-13 → ✅; H01 → ✅ kèm bảng số đo, `c0`, `c1` mới (hoặc lý do chưa đạt G1).
- [ ] `docs/kien-truc/04-doi-chieu.md` §4.2, §4.6: tham số mới và số đo.
- [ ] PR nhánh `feature/<ten-ngan>`, mô tả kèm bảng kết quả. PR có ảnh sẽ lớn: ảnh không tính vào giới hạn 400 dòng.
