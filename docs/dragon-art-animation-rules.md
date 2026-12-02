# Quy tắc tạo rồng 2D (isometric, cartoon mịn, 4 chân, có loài bay) kèm animation xương

Tài liệu này dành cho agent thực thi. Làm đúng thứ tự, tuân thủ mọi mục ghi **BẮT BUỘC**, và dừng ở các **CỔNG DUYỆT** để chờ người duyệt trước khi làm tiếp.

---

## 0. Tham số cần xác nhận

Các giá trị dưới đây là **mặc định**. Nếu chủ dự án chưa xác nhận thì dùng mặc định và ghi rõ trong báo cáo cuối.

| Tham số | Mặc định | Ghi chú |
|---|---|---|
| Dạng cơ thể | **Bốn chân** (quadruped) | Cố định cho mọi loài |
| Loài bay | Khai báo bằng `can_fly: true` trong `dragon.yaml` | Loài bay bắt buộc có cánh hoạt động (mục 4, 6) |
| Cánh ở loài không bay | `wings: none` hoặc `vestigial` (cánh nhỏ trang trí, không vỗ) | |
| Nền tảng | **Web (trình duyệt)** | Khung chạy game chưa chốt (PixiJS hoặc Phaser là ứng viên). Ảnh hưởng mục 8. |
| Công cụ rig | Spine (JSON + atlas) | Có thư viện web (spine-ts). Phương án thay: DragonBones, hoặc xuất frame PNG (mục 8) |
| Kích thước hiển thị trong game (cạnh dài nhất của bounding box) | baby 96px, teen 160px, adult 256px | Có thể đổi |
| Độ phân giải tranh gốc | 1024×1024 mỗi view | Gấp ≥ 4 lần kích thước hiển thị lớn nhất |
| Số hướng vẽ | 2 (`front`, `back`), 2 hướng còn lại lấy bằng lật ngang | Mục 2 |
| Frame rate animation | 30 fps | |
| Hệ nguyên tố | fire, water, earth, wind, light, dark | Mỗi rồng thuộc đúng 1 hệ |

---

## 1. Phong cách nghệ thuật (BẮT BUỘC)

1. **Cartoon mịn, thân thiện**, vẽ vector-like. Không pixel art, không render 3D, không tả thực.
2. **Tỉ lệ chibi**: đầu to, thân tròn, bốn chân ngắn và mập. Kích thước đầu so với chiều dài thân:
   - baby: đầu ≈ 80% chiều dài thân
   - teen: ≈ 65%
   - adult: ≈ 50%
3. **Đường viền (outline)**: độ dày đều, bo tròn đầu nét, **không dùng đen thuần**. Dùng màu tối cùng tông với màu chính (giảm sáng, hơi xoay hue).
   - Tranh gốc 1024px: viền ~6px. Khi thu nhỏ vẫn đọc rõ.
4. **Đổ bóng cel-shading**: tối đa 3 mức (base, shadow, highlight). Không noise, không texture phức tạp, không gradient nặng.
5. **Hướng sáng cố định là từ TRÊN xuống** (hơi chếch về phía người xem). **Không** đổ bóng mạnh lệch trái/phải, vì hướng còn lại được tạo bằng lật ngang và ánh sáng sẽ bị đảo ngược.
6. **Màu sắc mỗi rồng** gồm: `primary`, `secondary`, `accent` (bụng, màng cánh), `outline`, `eye`. Mỗi màu 1 mã hex, khai báo trong `dragon.yaml` (mục 9). Màu thực tế không lệch xa mã đã khai.
7. **Hình dáng (silhouette) phải đọc được** khi thu xuống 64px: nhận ra đầu, thân, đuôi, và cánh (nếu có).
8. **Thiết kế gốc, không sao chép** nhân vật, tác phẩm có sẵn (kể cả Dragon City, Pokémon, v.v.). Không chữ, logo, watermark trong tranh.
9. **Tông nội dung**: dễ thương, phù hợp mọi lứa tuổi. Không máu, không đáng sợ.

---

## 2. Góc nhìn và hướng (BẮT BUỘC)

- Camera: **isometric 2:1** (nhìn chéo từ trên xuống ~30°), cố định cho cả game.
- Nhân vật đi theo 4 hướng chéo. Chỉ **vẽ 2 hướng**:

| View | Mô tả | Dùng cho |
|---|---|---|
| `front` | đầu quay về phía người xem, hướng xuống-phải | SE (gốc), SW (lật ngang) |
| `back` | quay lưng, hướng lên-phải | NE (gốc), NW (lật ngang) |

- **Gọi tên các bộ phận theo `near` / `far`** (phía gần / xa camera), **không dùng trái/phải**. Vì lật ngang sẽ đảo trái/phải, còn near/far luôn đúng theo cách nhìn của view đã vẽ.
- Thiết kế phải **chịu được lật ngang**: không có chi tiết bất đối xứng quan trọng (sẹo một bên, vết đốm riêng một bên...). Nếu cần dấu hiệu nhận diện, đặt ở **đường giữa** (trán, sống lưng, đuôi).
- Hai view dùng **cùng một bộ tên xương, cùng tên animation** để code game gọi giống nhau.

---

## 3. Dáng gốc "thân thiện với rig" (BẮT BUỘC)

Tranh gốc dùng để cắt bộ phận phải ở **dáng trung tính**:
- **Bốn chân đứng thẳng, nhìn thấy đủ cả 4 chân**, hai chân phía near và hai chân phía far tách rời nhau, không chồng nhau hoàn toàn.
- Nếu `can_fly: true`: cánh **luôn xòe** (không có cánh gập), xòe vừa phải và **không che thân**.
- Đuôi duỗi ra, **không chồng lên chân**.
- Hàm đóng, mắt mở (chỉ view `front`).
- Đầu nhìn thẳng theo hướng view, không nghiêng.

Mục đích: mỗi bộ phận nhìn thấy gần trọn vẹn, dễ cắt và dễ xoay.

---

## 4. Phân rã bộ phận (BẮT BUỘC)

### 4.1. Danh sách bộ phận (tên file/slot)

Dùng chữ thường, snake_case. Đặt tên theo **near/far**; chân đặt thêm **fore** (trước) và **hind** (sau).

```
shadow             (bóng dưới đất, hình elip, KHÔNG vẽ vào thân)
tail_1 tail_2 tail_3 tail_4 tail_tip
body               (thân + bụng, gồm cả lớp bụng accent)
neck
head               (đầu, không hàm dưới, không mắt)
jaw                (hàm dưới)
horn_near horn_far (nếu có)
crest              (vây/mào, nếu có)

leg_fore_near  paw_fore_near
leg_fore_far   paw_fore_far
leg_hind_near  paw_hind_near
leg_hind_far   paw_hind_far

CHỈ view front:
eye_open_near  eye_open_far  eye_closed_near  eye_closed_far
mouth_closed   mouth_open    (tuỳ chọn: mouth_happy)
```

**Cánh** (chỉ khi `wings` khác `none`):

```
Cánh hoạt động (can_fly: true), LUÔN XÒE, mỗi bên 3 đoạn:
wing_near_1  wing_near_2  wing_near_3
wing_far_1   wing_far_2   wing_far_3
(Không có bản cánh gập. Loài bay đi bộ trên đất với cánh vẫn xòe.)

Cánh trang trí (vestigial), mỗi bên 1 mảnh:
wing_near_small  wing_far_small
```

Rồng có thêm/bớt chi tiết (gai, râu...) thì tạo bộ phận mới với cùng quy tắc đặt tên và gắn vào xương gần nhất.

**View `back`** không có mắt và miệng (đầu nhìn từ phía sau). Giữ lại sừng, mào, tai, gai nếu có.

### 4.2. Quy tắc cắt (BẮT BUỘC)

1. Mỗi bộ phận là **PNG RGBA nền trong suốt**, không dính nền, không viền trắng/halo.
2. **Vẽ bù phần bị che**: mỗi bộ phận phải **kéo dài ≥ 20% chiều rộng khớp** vào bên dưới bộ phận chồng lên nó (vai, hông, gốc đuôi, gốc cánh, cổ, đỉnh chân). Nếu không, khi xoay sẽ hở.
3. Chỗ nối mà bộ phận khác che lên thì để **viền đầy đủ**, không để cụt.
4. Mỗi bộ phận có **điểm pivot** nằm tại khớp quay (vai, hông, gốc cánh, gốc đuôi, gốc cổ, bản lề hàm).
5. Cùng một rồng: **cùng độ dày viền, cùng palette, cùng mức bóng** ở mọi bộ phận. Không bộ phận nào "khác tay vẽ".
6. Mỗi view (`front`, `back`) có **bộ ảnh riêng**.
7. **Thân (`body`)**: nếu thân dài (> 1.3 lần chiều rộng đầu), dùng **mesh có trọng số cho 2 xương** (`hip` và `chest`) để thân uốn được khi đi. Nếu công cụ không hỗ trợ mesh, tách `body` thành `body_chest` và `body_rump` chồng lên nhau.

### 4.3. Thứ tự lớp (z-order), từ DƯỚI lên TRÊN

**`front`** (đầu hướng về phía người xem):
```
shadow
wing_far (chuỗi cánh xa, nằm sau thân)        [nếu có cánh]
tail_tip tail_4 tail_3 tail_2 tail_1           // đuôi ở phía sau thân
leg_hind_far, paw_hind_far
leg_fore_far, paw_fore_far
body
leg_hind_near, paw_hind_near
wing_near (chuỗi cánh gần, nằm trên thân)      [nếu có cánh]
leg_fore_near, paw_fore_near
neck
jaw
head
horn_*, crest
eye_*, mouth_*
```

**`back`** (quay lưng, đầu ở phía xa):
```
shadow
head, horn_*, crest
neck
leg_fore_far, paw_fore_far
leg_fore_near, paw_fore_near
wing_far                                        [nếu có cánh]
body
leg_hind_far, paw_hind_far
leg_hind_near, paw_hind_near
tail_1 ... tail_tip                             // đuôi hướng về phía người xem, che phần dưới thân
wing_near                                       [nếu có cánh]
```

Nếu thứ tự trên gây lỗi che khuất với thiết kế cụ thể, sửa thứ tự và **ghi lại lý do** trong báo cáo.

---

## 5. Bộ xương (BẮT BUỘC)

Cây xương (tên cố định cho cả hai view, mọi loài, kể cả loài không bay):

```
root                      (đặt ở giữa 4 chân, ngay mặt đất; game di chuyển xương này)
├── shadow                (con của root; KHÔNG xoay/biến dạng theo animation)
└── float                 (offset độ cao so với mặt đất; = 0 khi đứng trên đất)
    └── hip
        ├── leg_hind_near → paw_hind_near
        ├── leg_hind_far  → paw_hind_far
        ├── tail_1 → tail_2 → tail_3 → tail_4 → tail_tip
        └── chest
            ├── leg_fore_near → paw_fore_near
            ├── leg_fore_far  → paw_fore_far
            ├── neck → head → jaw
            │              ├── horn_near, horn_far
            │              └── crest
            ├── wing_near_1 → wing_near_2 → wing_near_3   [nếu có cánh]
            └── wing_far_1  → wing_far_2  → wing_far_3    [nếu có cánh]
```

Quy tắc:
- **`float` luôn có** ở mọi rồng để code game gọi giống nhau. Loài không bay giữ `float` = 0.
- **Mắt và miệng đổi bằng thay attachment**, không dùng xương.
- **Cánh luôn xòe**: không đổi attachment cánh. Trên đất cánh chỉ rung/nhún nhẹ theo thân; khi bay mới vỗ mạnh.
- Chuỗi xương đuôi và cánh là **chuỗi nối tiếp** để tạo chuyển động nối đuôi (follow-through).
- Dùng **IK cho 4 chân** (xương `paw_*` là mục tiêu IK) để chân bám đất khi đi.
- Giới hạn khi làm animation (mục 6.3).

---

## 6. Animation

### 6.1. Danh sách animation

**Cho mọi loài** (làm theo thứ tự ưu tiên; 2 cái đầu là BẮT BUỘC để game chạy được):

| Tên | Thời lượng | Loop | Nội dung |
|---|---|---|---|
| `idle` | 2.0s | có | đứng 4 chân, thở, đuôi đung đưa, đầu lắc nhẹ, chớp mắt (front) |
| `walk` | 0.8s | có | đi tại chỗ, **bước chéo** (mục 6.2), thân nhấp nhô, đuôi quét ngược |
| `happy` | 1.0s | không | nhún nhảy, đuôi vẫy nhanh, mắt/miệng vui |
| `eat` | 1.2s | không | hai chân trước đứng yên, cúi đầu xuống đất, nhai 3 nhịp, ngẩng lên |
| `attack_breath` | 1.4s | không | thu người (anticipation 0.3s), 4 chân bám đất, há miệng phun, hồi lại. Hiệu ứng lửa/nước vẽ riêng, **không** nằm trong rig |
| `hurt` | 0.4s | không | giật lùi, nhắm mắt, đàn hồi về vị trí cũ |
| `sleep` | 3.0s | có | nằm gục (hạ `float`/`hip`, gập chân vào thân), thở chậm, mắt nhắm |
| `hatch` | 1.5s | không | xuất hiện: scale từ nhỏ, nảy nhẹ, ổn định |

**Thêm cho loài `can_fly: true`:**

| Tên | Thời lượng | Loop | Nội dung |
|---|---|---|---|
| `takeoff` | 0.8s | không | thu người, vỗ cánh mạnh, `float` tăng dần lên độ cao bay |
| `fly_idle` | 1.2s | có | **lơ lửng** tại chỗ: `float` nhấp nhô, cánh vỗ nhẹ, chân thả lỏng |
| `fly_move` | 0.6s | có | bay tiến: cánh vỗ rõ, thân nghiêng nhẹ về phía trước, đuôi kéo theo |
| `land` | 0.7s | không | `float` về 0, cánh vỗ chậm dần rồi xuôi xuống, chân duỗi tiếp đất, nhún nhẹ |

### 6.2. Nguyên tắc chuyển động (BẮT BUỘC)

1. **Anticipation, overshoot, follow-through** cho mọi hành động một lần.
2. **Chuyển động chồng lấp**: mỗi xương đuôi/cánh lệch pha ~2–3 frame so với xương cha.
3. **Squash and stretch** có bảo toàn thể tích: nếu scale Y giảm thì scale X tăng tương ứng.
4. **Nội suy**: dùng bezier hoặc ease-in-out. Chỉ dùng tuyến tính cho chuyển động đều của vòng lặp.
5. **Vòng lặp mượt**: key đầu = key cuối. Không có giật khi lặp.
6. **Đi bộ tại chỗ** (in-place). Không dịch chuyển `root` trong animation, game sẽ di chuyển nhân vật.
7. **Bước chéo (diagonal gait) cho `walk`**: `leg_fore_near` và `leg_hind_far` cùng pha; `leg_fore_far` và `leg_hind_near` lệch pha 180°. Thân nhấp nhô 2 lần mỗi chu kỳ (mỗi lần một cặp chân chạm đất), `chest` xoay ngược nhẹ so với `hip`. Chân chạm đất phải **không trượt** (bám IK).
8. **Cánh luôn xòe.** Loài bay vẫn dùng đầy đủ `idle`, `walk`, `eat`, `happy`... như loài không bay. Khi ở trên đất, cánh chỉ nhún nhẹ theo chuyển động thân (±10°, trễ pha 2–3 frame so với `chest`) và **không được cắt vào chân** khi `walk`. Khi bay (`takeoff`, `fly_*`) cánh vỗ mạnh với biên độ lớn.
9. **Độ cao bay dùng xương `float`** (không dịch `root`):
   - `float` tối đa **+35% chiều cao thân** so với mặt đất.
   - Khi `float` tăng, **`shadow` nhỏ lại ~15% và nhạt đi ~30%**, vẫn nằm yên trên mặt đất.
   - `fly_idle` nhấp nhô ±4% chiều cao thân.
10. Animation trên `front` và `back` **cùng tên, cùng thời lượng, cùng nhịp**, để đổi hướng giữa chừng không bị lệch. Với view `back`, bỏ các key của mắt/miệng, giữ nguyên key xương.

### 6.3. Giới hạn biên độ (BẮT BUỘC)

| Xương | Xoay tối đa | Scale tối đa |
|---|---|---|
| thân (`hip`, `chest`), cổ, đầu | ±15° | ±6% |
| hàm | 0–30° (chỉ mở xuống) | không |
| chân (`leg_*`) | ±25° | ±5% |
| cánh, khi **bay** | ±45° | ±5% |
| cánh, khi **trên đất** (xòe, hoặc cánh trang trí) | ±10° | không |
| đuôi (mỗi đốt) | ±20° | không |
| `float` (dịch dọc) | 0 đến +35% chiều cao thân | không |

Vượt giới hạn chỉ khi animation cần (ví dụ `hurt`, `takeoff`) và phải ghi rõ trong báo cáo.

---

## 7. Quy trình và CỔNG DUYỆT

1. **Brief**: điền `dragon.yaml` (mục 9). Nếu thiếu thông tin thì dùng mặc định và ghi lại.
2. **Concept**: tạo 4 phương án ý tưởng cho rồng.
   **CỔNG DUYỆT 1:** người duyệt chọn 1 phương án.
3. **Model sheet**: `front` và `back` ở dáng trung tính (mục 3), 1024×1024, nền trong suốt hoặc trơn.   **CỔNG DUYỆT 2:** người duyệt xác nhận thiết kế, màu và tỉ lệ.
4. **Cắt bộ phận** (mục 4), vẽ bù phần bị che, đặt pivot.
5. **Dựng rig** (mục 5) cho cả hai view.
   **CỔNG DUYỆT 3:** quay thử `idle` và `walk` (cùng `fly_idle`, `fly_move` nếu là loài bay), người duyệt xác nhận trước khi làm các animation còn lại.
6. **Làm animation** (mục 6).
7. **Xuất file** (mục 8) và **tự kiểm tra** (mục 11).
   **CỔNG DUYỆT 4:** nộp gói cuối cùng kèm báo cáo.

Không tự vượt cổng duyệt.

---

## 8. Xuất file

### Phương án chính: Spine
```
/{dragon_id}/{stage}/front/{dragon_id}_{stage}_front.json
/{dragon_id}/{stage}/front/{dragon_id}_{stage}_front.atlas
/{dragon_id}/{stage}/front/{dragon_id}_{stage}_front.png
/{dragon_id}/{stage}/back/... (tương tự)
/{dragon_id}/dragon.yaml
/{dragon_id}/report.md
```
Cài đặt atlas: **premultiplied alpha**, filter **linear** (cartoon mịn, không dùng nearest), padding 2px, kích thước ≤ 2048×2048, lũy thừa của 2.

### Phương án thay thế
- **DragonBones**: cùng cấu trúc tên xương và animation.
- **Frame PNG** (nếu engine không có runtime xương): render mỗi animation ở 30fps cho từng view, xuất spritesheet + file JSON chỉ số frame. Kích thước frame cố định, pivot cố định, bóng đổ (`shadow`) xuất thành layer riêng.

### Yêu cầu riêng cho web (BẮT BUỘC)
- Dung lượng tải là ưu tiên: mỗi rồng/giai đoạn/view nên gói trong **1 atlas** (≤ 2048×2048), nén thêm PNG (hoặc WebP nếu khung chạy hỗ trợ). Ghi dung lượng thực tế vào `report.md`.
- Ưu tiên **xuất xương (Spine/DragonBones)** hơn frame PNG, vì nhẹ hơn nhiều khi có nhiều rồng, nhiều animation, nhiều view.
- Nếu buộc phải xuất frame PNG: dùng **12–15 fps** (không phải 30fps), cắt sát vùng có hình (trim), gom thành spritesheet, không xuất frame trùng nhau.
- Tên file chữ thường, không dấu, không khoảng trắng.

`{stage}` là `baby`, `teen` hoặc `adult`. Ba giai đoạn dùng **cùng bộ xương và tên animation**, chỉ khác tỉ lệ và chi tiết. Khi tiến hóa, loài không bay không đổi thành loài bay trừ khi `dragon.yaml` khai báo rõ từng stage.

---

## 9. Mẫu `dragon.yaml`

```yaml
id: ember_pup            # snake_case, duy nhất
display_name: Ember Pup
element: fire            # một trong danh sách hệ nguyên tố
body_type: quadruped     # cố định
can_fly: false           # true => bắt buộc có cánh hoạt động và 4 animation bay
wings: none              # none | vestigial | functional (functional bắt buộc khi can_fly: true)
stages: [baby, teen, adult]
personality: nghịch ngợm, tò mò        # dùng để định hướng nét mặt
signature_features:                     # đặt ở đường giữa để chịu được lật ngang
  - mào lửa nhỏ trên trán
  - đầu đuôi hình ngọn lửa
palette:
  primary: "#E8553D"
  secondary: "#F59E42"
  accent: "#FFE3A3"
  outline: "#7A2418"
  eye: "#2B1B17"
silhouette_notes: thân tròn, đuôi ngắn
```

---

## 10. Mẫu prompt tạo ảnh (viết bằng tiếng Anh để mô hình ảnh hiểu tốt hơn)

**Prompt nền (ghép vào mọi lần tạo):**
```
cute chibi quadruped dragon, four short sturdy legs all visible, {element}
element, smooth cartoon style, clean vector-like illustration, uniform
dark-tinted outline (not black), 3-tone cel shading with soft highlight,
light from above, isometric 2:1 camera angle, 3/4 view looking
{down-right, facing the viewer | up-right, seen from behind}, neutral
rig-friendly pose: standing on four legs, near and far legs clearly separated,
tail extended and not overlapping legs, mouth closed, eyes open,
primary color {primary}, secondary {secondary}, belly {accent},
transparent background
```
Thêm cho loài bay: `, large wings always spread open, not overlapping the body or legs, wing membrane {accent}`.
Thêm cho loài không bay: `, no wings` hoặc `, tiny decorative wings`.

**Prompt phủ định:**
```
pixel art, 3D render, realistic, photo, gradient mesh, heavy texture, noise,
text, watermark, logo, black outline, asymmetric markings, scary, gore,
cropped, multiple dragons, background scenery, motion blur, bipedal, two legs
```

**Prompt từng bộ phận (khi tạo hoặc vẽ bù phần bị che):**
```
isolated {part_name} of the same dragon, same style and palette, same outline
width, extended {≥20%} underneath where it connects to the {adjacent_part},
transparent background, no shadow on ground
```

**Giữ nhất quán giữa các lần tạo:** dùng ảnh model sheet đã duyệt làm ảnh tham chiếu cho mọi lần tạo sau. Cố định seed nếu công cụ hỗ trợ. Không tạo từng bộ phận từ prompt chữ thuần túy mà không có tham chiếu.

---

## 11. Kiểm tra trước khi nộp (BẮT BUỘC)

Agent tự chạy mục này và ghi kết quả (đạt/không đạt) vào `report.md`.

**Ảnh và bộ phận**
- [ ] Mọi PNG là RGBA, nền trong suốt, không halo
- [ ] Tên bộ phận khớp mục 4.1 (dùng near/far, không dùng trái/phải)
- [ ] Mỗi bộ phận có pivot và phần vẽ bù ≥ 20%
- [ ] Độ dày viền và palette đồng nhất giữa các bộ phận (so với `dragon.yaml`)
- [ ] Loài bay có cánh xòe đủ 3 đoạn mỗi bên

**Thiết kế**
- [ ] Silhouette đọc được khi thu về 64px
- [ ] **Thử lật ngang** view `front`/`back` và xác nhận vẫn đúng (không chi tiết bất đối xứng sai)
- [ ] Nhìn thấy đủ 4 chân ở dáng trung tính
- [ ] Không có chữ, logo, watermark
- [ ] Không giống nhân vật có bản quyền đã biết

**Rig và animation**
- [ ] Tên xương và tên animation giống nhau ở `front` và `back`
- [ ] Có đủ `idle` và `walk`, loop mượt (key đầu = key cuối)
- [ ] `walk`: bước chéo đúng cặp, chân không trượt, `root` đứng yên
- [ ] Loài bay: có `takeoff`, `fly_idle`, `fly_move`, `land`; `float` ≤ +35%; `shadow` thay đổi theo độ cao
- [ ] Loài bay đi bộ (`walk`) với cánh xòe: cánh không cắt vào chân hay thân ở bất kỳ frame nào
- [ ] Biên độ nằm trong giới hạn mục 6.3
- [ ] Render thử từng animation ở 30fps và **không có bộ phận hở/rời** ở bất kỳ frame nào (đặc biệt chỗ nối chân-thân và cánh-thân)

**File**
- [ ] Atlas ≤ 2048×2048, cài đặt đúng mục 8
- [ ] Cấu trúc thư mục đúng mục 8
- [ ] Có `report.md` ghi tham số mặc định đã dùng, thay đổi so với quy tắc và lý do

---

## 12. Báo cáo cuối (`report.md`)

Gồm: tham số đã dùng (mục 0), các chỗ lệch khỏi quy tắc kèm lý do, kết quả kiểm tra mục 11, danh sách file đã xuất, và các vấn đề còn tồn đọng.
