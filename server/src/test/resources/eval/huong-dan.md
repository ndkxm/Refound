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

`dataset.json` có sẵn 30 món theo danh sách dưới: **18 cặp** (tin nhặt + tin mất) và **12 tin nhiễu** (chỉ có tin
nhặt, 1 ảnh, không có tin mất). Đồ mượn của nhau là được, miễn mỗi dòng là **một món thật**. Không có món nào thì thay
bằng món khác cùng danh mục, sửa chữ trong `description` cho khớp.

Bộ mẫu ban đầu định 30 cặp, giảm còn 18 ngày 11/12/2026 vì chỉ gom được chừng đó (D16). Tin nhiễu giữ số tin nhặt ở 30:
top-5 xếp hạng trong toàn bộ tin nhặt, bộ càng nhỏ càng dễ lọt top-5 (xếp ngẫu nhiên đã trúng 5/18 ≈ 28%, so với 5/30
≈ 17%). Tin nhiễu nên cùng danh mục với các món có cặp (thêm tai nghe, bình nước, balo khác) để làm khó hệ thống.

| Cặp | Món                                  | Danh mục tin nhặt | Kiểu lệch của tin mất           | Tin mất có ảnh |
| --- | ------------------------------------ | ----------------- | ------------------------------- | -------------- |
| 01  | điện thoại Vivo vỡ màn               | `phone`           | chuẩn                           | có             |
| 02  | rubik 3x3 DaYan                      | `other`           | hôm sau mới nhặt                | có             |
| 03  | ví da đen #1, da sần (bẫy)           | `wallet`          | nhớ sai chỗ                     | có             |
| 04  | bàn phím cơ                          | `other`           | chọn nhầm `laptop` (khác nhóm)  | có             |
| 05  | chuột gaming trắng (bẫy)             | `other`           | chuẩn                           | có             |
| 06  | đàn guitar Yamaha                    | `other`           | qua cuối tuần mới nhặt          | có             |
| 07  | mũ bảo hiểm xanh dán sticker         | `other`           | chọn nhầm `clothing` (khác nhóm)| có             |
| 08  | dù cán dài nhiều màu                 | `other`           | nhặt trước giờ mất (nhớ sai giờ)| có             |
| 09  | hộp tai nghe đen Redmi (bẫy)         | `earphones`       | chuẩn                           | có             |
| 10  | máy tính Casio fx-580VN X            | `other`           | nhặt trước giờ mất              | có             |
| 11  | ví da đen #2, da trơn (bẫy)          | `wallet`          | hôm sau                         | có             |
| 12  | chìa khóa xe Honda                   | `keys`            | chuẩn                           | có             |
| 13  | hộp tai nghe đen QCY (bẫy)           | `earphones`       | nhớ sai chỗ                     | có             |
| 14  | cáp sạc trắng Type-C                 | `charger`         | chọn nhầm `phone` (cùng nhóm)   | có             |
| 15  | sách ngữ pháp tiếng Nhật N2          | `book`            | nhớ sai chỗ                     | có             |
| 16  | chuột gaming đen (bẫy)               | `other`           | chuẩn                           | có             |
| 17  | tai nghe có dây vỏ xanh lá           | `earphones`       | hôm sau                         | có             |
| 18  | bảng vẽ Wacom                        | `other`           | chuẩn                           | có             |
| 19  | tai nghe trắng có hộp (Commons)      | `earphones`       | nhiễu: không có tin mất         | —              |
| 20  | tai nghe chụp tai đen (Commons)      | `earphones`       | nhiễu: không có tin mất         | —              |
| 21  | 2 bình kim loại xanh, bạc (Commons)  | `bottle`          | nhiễu: không có tin mất         | —              |
| 22  | chai nhựa nắp xanh (Commons)         | `bottle`          | nhiễu: không có tin mất         | —              |
| 23  | ví da nâu có quai (Commons)          | `wallet`          | nhiễu: không có tin mất         | —              |
| 24  | balo đỏ phối xanh (Commons)          | `bag`             | nhiễu: không có tin mất         | —              |
| 25  | balo xám Ubuntu (Commons)            | `bag`             | nhiễu: không có tin mất         | —              |
| 26  | mũ lưỡi trai xám (Commons)           | `clothing`        | nhiễu: không có tin mất         | —              |
| 27  | sổ tay kèm bút (Commons)             | `book`            | nhiễu: không có tin mất         | —              |
| 28  | củ sạc + cáp (Commons)               | `charger`         | nhiễu: không có tin mất         | —              |
| 29  | chùm chìa khóa (Commons)             | `keys`            | nhiễu: không có tin mất         | —              |
| 30  | ô gấp nâu (Commons)                  | `other`           | nhiễu: không có tin mất         | —              |

"Bẫy" là các món na ná nhau: hệ thống phải phân biệt được ví đen #1 với #2, hộp tai nghe Redmi với QCY, chuột trắng với
chuột đen. Các món bẫy cùng loại nên **khác nhau ở chi tiết** (hiệu, vết xước, sticker) để người thật phân biệt được;
hệ thống cũng phải phân biệt được.

Bộ hiện không có món thuộc danh mục nhạy cảm (3 loại thẻ). Nếu thêm thì **chỉ dùng thẻ giả** (tự in, tên và mã số bịa),
không chụp thẻ thật, CCCD hay thẻ ngân hàng thật.

## Bước 2. Chụp ảnh

Tổng cộng 48 ảnh, **mỗi tin 1 ảnh** (chốt 11/12/2026). Nhóm chụp 36 ảnh: 18 món có cặp mỗi món 2 ảnh, một cho tin nhặt
(`f01a.jpg`) và một cho tin mất (`l01a.jpg`); 36 ảnh này đã chép vào `images/` ngày 11/12/2026, ảnh có dải chữ của
camera (ngày giờ, "NOTE 12 PRO") ở đáy đã cắt bỏ dải đó, vì dải giống nhau ở cả hai phía làm cặp đúng dễ khớp hơn thực
tế. Ảnh 12 tin nhiễu (`f19a.jpg` … `f30a.jpg`) **đã có sẵn** trong `images/`: lấy từ
Wikimedia Commons, chỉ ảnh CC0 hoặc public domain (nguồn ở `nguon-anh-nhieu.md`), mô tả đã điền trong `dataset.json`.
Muốn thay bằng ảnh tự chụp thì giữ tên file, sửa `category`, `description`; không chụp lại món đã có cặp.

**Tin nhặt (A chụp)**, như người nhặt chụp vội để đăng:

- Chụp tại chỗ trong trường (bàn thư viện, ghế đá, sàn hành lang), **không** dọn nền trắng, không chỉnh màu.
- Chụp cả món, thấy được đặc điểm riêng (logo, vết xước, sticker) nếu có: đây là thứ giúp phân biệt các món bẫy.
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
- Đặt tên **đúng** như trong `dataset.json` (chữ thường): `f01a.jpg`, `l01a.jpg`… và chép vào thư mục
  `images/` cạnh file này.

## Bước 3. Viết mô tả, điền `dataset.json`

Mở `dataset.json`. Mọi chỗ ghi **`ĐIỀN:`** là chỗ phải thay (bộ hiện tại đã điền xong ngày 11/12/2026; phần dưới để
sửa hoặc thêm món). Giờ, tọa độ đã đặt sẵn theo kiểu lệch ở bảng trên; sửa cho khớp thực tế nếu muốn, nhưng giữ đúng
kiểu lệch.

**`description` của tin nhặt (A):** như người nhặt viết, 1–2 câu, có màu, hiệu, đặc điểm, nơi nhặt.

> Nhặt được tai nghe Sony đen ở bàn tầng 2 thư viện, có dán sticker hình sao trên hộp.

**`description` của tin mất (B):** theo trí nhớ, sơ sài, có thể thiếu hoặc hơi sai chi tiết như người thật, đúng kiểu
lệch của dòng đó. Không nhìn ảnh của A.

> mất tai nghe đen hình như hãng sony, để quên ở thư viện sáng nay, ai thấy báo mình với

**`question`, `answer` (chỉ tin nhặt):** câu hỏi xác minh mà chỉ chủ đồ trả lời được, dùng khi nạp demo.

> "question": "Trên hộp tai nghe có dán gì?", "answer": "Sticker ngôi sao"

**Tọa độ `lat`, `lng`:** từ 12/12/2026 dùng tâm các tòa của UIT lấy từ OpenStreetMap (© OpenStreetMap contributors, ODbL),
cộng lệch vài mét; tòa chọn theo nơi ghi trong `description`:

| Nơi          | `lat`, `lng`           | Nơi                 | `lat`, `lng`           |
| ------------ | ---------------------- | ------------------- | ---------------------- |
| Tòa A        | 10.870409, 106.802909  | Thư viện            | 10.870660, 106.803024  |
| Tòa B        | 10.870026, 106.803823  | Căn tin             | 10.869887, 106.804534  |
| Tòa C        | 10.869463, 106.803167  | Nhà xe              | 10.871356, 106.802923  |
| Tòa D        | 10.868825, 106.803696  | Sân bóng rổ         | 10.869118, 106.802870  |
| Tòa E        | 10.869752, 106.802602  | Sân trường (ước lượng) | 10.869988, 106.803431 |

Nơi mô tả không ghi tên tòa thì tạm đặt: phòng tự học ở A, phòng máy ở B, CLB âm nhạc ở D, phòng lab và hội trường ở E.
Tin mất "chuẩn" ở cùng tòa; "nhớ sai chỗ" ở tòa khác, cách khoảng 200 m (khuôn viên chỉ rộng chừng đó).

**Giờ `happenedAt`:** dạng `2026-11-20T09:30:00+07:00` (giữ `+07:00`). Tin mất là lúc mất; tin nhặt là lúc nhặt.

**Các trường khác:** `aiCaption` là mô tả ảnh của Groq, đổi ảnh thì xóa nó đi; `category` là một trong 14 mã ở `README.md`; `radiusM` (tin mất) 50–2000, bộ mẫu đặt 100 (200 trở lên thì gần như phủ cả trường);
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

Lỗi thường gặp: `Thiếu ảnh f07a.jpg` (sai tên hoặc chưa chép ảnh), `l13.category` (sai mã danh mục), `description
5–1000` (chưa điền hoặc quá dài), `Unrecognized field` (gõ sai tên trường).

Kết quả in ra dạng (số minh họa):

```
=== Đánh giá đối chiếu (gemini-embedding-2, 30 found, 18 lost) ===
Nhóm                            n   top-1   top-5     MRR
chữ↔chữ                        18   50.0%   77.8%   0.590
chữ↔ảnh                        18   38.9%   66.7%   0.520
ảnh↔ảnh                        18   61.1%   88.9%   0.745
kết hợp (max, như /search)     18   55.6%   83.3%   0.655

Cosine cặp đúng: min 0.412 · p10 0.488 · p50 0.611 · p90 0.733 · max 0.802
Cosine cặp sai:  min 0.101 · p10 0.198 · p50 0.297 · p90 0.421 · max 0.598
Gemini: 3 request, p50 2100 ms (lô ≤ 50 phần)
```

`n` là số tin mất được đo; tin thuộc danh mục nhạy cảm (ảnh không gửi AI) sẽ không có ở hai dòng chữ↔ảnh, ảnh↔ảnh, bộ
hiện tại không có tin nào như vậy nên cả bốn dòng đều 18. Với 18 truy vấn, mỗi tin là 5,6 điểm %: đạt G1 cần đúng **ít nhất 13/18** (72,2%), 12/18 là 66,7%.

Đọc:

- **top-1**: tỉ lệ tin mất có đáp án đứng hạng 1. **top-5**: nằm trong 5 kết quả đầu (người dùng thường chỉ xem chừng
  đó). **MRR**: trung bình 1/hạng, càng gần 1 càng tốt.
- **Dòng quan trọng là "kết hợp"** (đúng cách server chấm). Top-5 ở dòng này ≥ 70% là đạt G1.
- Bộ mẫu này mọi tin mất đều có ảnh, còn thực tế nhiều người mất chỉ viết chữ, nên dòng "kết hợp" có phần lạc quan.
  Báo cáo kèm dòng chữ↔ảnh: đó là số đo cho tin mất chỉ có chữ.
- Các dòng tách nhóm cho biết điểm yếu nằm ở đâu, ví dụ chữ↔ảnh thấp nghĩa là mô tả chữ khó khớp với ảnh.
- **Các dòng cosine** là nguyên liệu cho bước 5: "tìm kiếm" cho `MatchWeights.SEARCH`, "đối chiếu nền" cho `DEFAULT`. Hai thang khác nhau
  vì tìm kiếm embed tin mất dạng câu truy vấn, đối chiếu nền embed cả hai tin dạng tài liệu.
- **Phần "Chấm đủ bốn thành phần"** (in sau các dòng cosine, một lần cho tin mất có ảnh, một lần cho tin mất chỉ có chữ) dùng `MatchScorer` như đối chiếu nền: lọc cứng, điểm tổng `S`,
  số cặp được lưu và được báo, kèm từng cặp báo nhầm / bỏ sót. Dòng "S không có nội dung" chỉ dùng vị trí, giờ, danh mục:
  dòng này càng cao thì giờ và tọa độ tự đặt càng lộ đáp án, số của `S` càng phải đọc dè dặt.

Lưu lại toàn bộ bảng in ra (chép vào ghi chú H01 trong `docs/tien-do.md`).

## Bước 5. Hiệu chỉnh `c0`, `c1`

Công thức đổi cosine thành điểm nội dung: `s_v = (cos − c0) / (c1 − c0)`, cắt về 0..1. Số đoán lúc thiết kế là `c0 = 0,15`,
`c1 = 0,60`; hiện là `0,70 / 0,95` cho `SEARCH` và `0,80 / 0,95` cho `DEFAULT`. Đo lại thì đặt theo cách sau, mỗi bộ theo đúng
dòng cosine của nó:

- **`c0` ≈ p50 của cặp sai**: món khác thông thường được `s_v = 0`.
- **`c1` ≈ p90 của cặp đúng**: món đúng rõ ràng được `s_v = 1`.
- Làm tròn tới 0,05. Với số minh họa trên: `c0 = 0,30`, `c1 = 0,75`.
- Chỉ có 18 cặp đúng nên p90 của cặp đúng gần như là giá trị cao thứ hai, dễ dao động. Ghi rõ điều này khi báo cáo `c1`.

Kiểm tra hợp lý trước khi sửa: p50 cặp đúng phải **lớn hơn** p90 cặp sai (minh họa: 0,611 > 0,421). Nếu không, đúng và
sai chồng lấn nhiều; chỉnh tham số không cứu được, xem phần "Nếu chưa đạt" dưới.

Sửa ở `server/src/main/java/com/refound/matching/domain/MatchWeights.java`, hằng `DEFAULT` và `SEARCH` (tham số thứ 5 và 6), ví dụ:

```java
public static final MatchWeights DEFAULT = new MatchWeights(0.50, 0.20, 0.15, 0.15, 0.30, 0.75, 300, 72, 0.45, 0.65);
```

Sau khi sửa:

1. Ví dụ 3 trong `MatchScorerTest` và 04 §4.2 dùng `DEFAULT` nên sẽ đỏ: **tính tay lại** rồi sửa đáp án. `MatchIT`, `SearchIT`
   dùng cosine giả theo thang cũ, cũng phải dời theo.
2. Điều kiện báo `s_v ≥ 0,5` tính trên thang đã chuẩn hóa, nên tự dịch theo: giờ là `cos ≥ (c0 + c1) / 2`.
3. Cập nhật bảng tham số ở `docs/kien-truc/04-doi-chieu.md` §4.2 (giá trị mới, ghi "đo trên bộ mẫu ngày …").
4. Bước đo ở bước 4 chỉ xếp hạng bằng cosine, nên đổi `c0`, `c1` **không đổi** số top-5 (thứ tự giữ nguyên). Chúng
   ảnh hưởng tới ngưỡng lưu, ngưỡng báo và điểm hiện cho người dùng.

**Trọng số, λ, τ và ngưỡng lưu / báo:** giờ và tọa độ của bộ mẫu là số tự đặt nên **không** chỉnh thẳng trên đó. Bộ hiện tại chọn
bằng mô phỏng nhiều kịch bản giờ/vị trí và kiểm chéo (04 §4.6); muốn đổi thì làm lại như vậy, lưới bước 0,05, vì 18 cặp rất dễ
chỉnh khớp riêng.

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
