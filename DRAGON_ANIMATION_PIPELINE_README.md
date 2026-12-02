# DRAGON SPRITE & ANIMATION GENERATION PIPELINE (README)

Tài liệu này lưu chuẩn **Prompt mẫu** và **Quy trình Post-Processing + Tích hợp Studio** cho **DRAGON ISLES**.  
Sau này, chỉ cần gửi **1 ảnh tham chiếu (reference image)** của rồng kèm yêu cầu tạo animation theo mẫu này.

---

## 1. PROMPT MẪU CHUẨN (Dùng lại cho các loài rồng mới)

```text
You are a pixel-art game animator and technical artist. I attach ONE reference
image of a pixel-art dragon. Treat it as the single source of truth. Produce a
complete animation set for this exact dragon, remove the background, and
assemble everything into ready-to-use game files.

1) ANALYZE THE REFERENCE FIRST (do not skip)
- In 3-5 lines, describe: element/species, palette (list hex codes), body parts
  (horns, wing type, tail tip, spikes), outline color, shading style, pixel
  size, camera angle, facing direction.
- Decide whether this dragon CAN FLY (it has functional wings) and state it.
- Never redesign. Keep silhouette, proportions, palette, outline thickness,
  pixel size and camera angle identical in every frame.

2) GENERATION RULES
- Pixel art only. No anti-aliasing, blur, gradients, glow halos, text, scenery,
  extra characters, or baked-in ground shadow.
- Background: flat solid pure magenta #FF00FF in every frame. Never use magenta
  on the dragon.
- Cell size 128x128 px (or match the reference scale). Dragon centered, 8px
  margin, nothing cropped. Anchor = bottom-center of the feet, at the SAME
  pixel position in every frame.
- Draw facing the same direction as the reference. Do not draw mirrored
  versions (the engine flips horizontally).
- Each frame changes only what must move (legs, head, wings, tail, mouth).
  Body position stays stable except for intended motion.

3) ANIMATIONS (one horizontal strip per animation, equal cells, in this order)
- idle: 4 frames, 6 fps. Breathing, tail sway, blink.
- walk: 6 frames, 10 fps. Legs alternate, body bobs 1-2px, tail swings.
- eat: 6 frames, 8 fps. Head lowers to food in front, bites, chews twice, lifts
  head, swallows, happy face.
- sleep: 4 frames, 3 fps. Curled up, slow breathing.
- attack: 8 frames, 12 fps. Wind-up, mouth charges with the element color,
  release at frame 5, recoil, recover. Dragon only, no projectile in this strip.
- hurt: 2 frames. faint: 3 frames.
- IF IT CAN FLY, also:
  takeoff 4f, fly 6f loop at 10 fps (wings flap, body lifted ~12px, legs
  tucked, gentle bob), land 4f, fly_attack 8f (airborne version of attack).
- IF IT CANNOT FLY, skip the flying animations.
- Extra sprites, same style and magenta background:
  projectile 32x32, 4-frame loop, flying to the right with a short trail, in
  the dragon's element color; impact 48x48, 5 frames; food 24x24 (apple or meat).

4) CONSISTENCY WORKFLOW
- Generate ONE strip per image, and attach the reference image every time.
- After each strip, check: same colors, same size, same details (horns, wings,
  tail tip), no extra pixels. Regenerate only the frames that fail.

5) POST-PROCESSING (use code, Python with Pillow and numpy)
a. Remove the background: key out #FF00FF (color distance < 60), also remove
   magenta-tinted edge pixels, then force every pixel to alpha 0 or 255 (no
   semi-transparent pixels). Delete stray isolated pixels (fewer than 3 px).
b. Palette cleanup: snap every pixel to the nearest color of the reference
   palette so all frames use exactly the same colors.
c. Pixel grid: if the generated image is not on a true pixel grid, downsample
   with nearest neighbor to the reference pixel size. Only upscale with
   nearest neighbor, never bilinear.
d. Align frames by the anchor (bottom-center of feet), not by bounding-box
   center, so the dragon does not jitter. For flying animations, align by the
   body center.
e. Assemble: dragon_spritesheet.png (rows = animations, columns = frames,
   uniform transparent cells), one looping transparent GIF per animation at
   its fps, and dragon_atlas.json (name, row, frame_count, fps, loop,
   cell_size, anchor_x, anchor_y, flip_for_opposite_direction, can_fly).
f. Quality check: print frames per animation, confirm no magenta pixel remains,
   confirm all cells have the same size, and show a preview contact sheet.

6) DELIVERABLES
- dragon_spritesheet.png, dragon_atlas.json, GIF previews, a folder of
  individual PNG frames, projectile.png, impact.png, food.png.
- A short report: the analysis, the fly/no-fly decision, which frames were
  regenerated, and any known issues.
```

---

## 2. CẤU TRÚC THƯ MỤC ĐẦU RA & TÍCH HỢP STUDIO

Mỗi loài rồng tạo từ pipeline này sẽ được xuất vào:
`frontend/public/assets/dragons/<species_id>/`
- `dragon_spritesheet.png`
- `dragon_atlas.json`
- `projectile.png`, `impact.png`, `food.png`
- `contact_sheet.png`
- `gifs/*.gif`
- `frames/*.png`

Và được đăng ký tự động vào **Dragon Animation Studio** (`src/studio/storage/seedData.ts`) để sử dụng ngay trong Dragon Library, Animation Editor, Dragon Simulator và 9 hòn đảo.

---

## 3. LỊCH SỬ CHỈNH SỬA & YÊU CẦU BỔ SUNG (REVISION LOG)

*(Mọi yêu cầu chỉnh sửa animation của bạn sau khi kiểm tra kết quả sẽ được ghi bổ sung vào đây để áp dụng cho các lần tạo sau)*

- **v1.0:** Thiết lập pipeline chuẩn ban đầu (128×128 cell, `#FF00FF` chroma key, nearest-neighbor grid, anchor bottom-center, palette snap).
- **v1.1 (Yêu cầu chỉnh sửa chất lượng chuyển động):**
  - Tách rời từng bộ phận giải phẫu (đầu/sừng/hàm, cánh trái, cánh phải, thân/giáp, chân trước/sau, đuôi) và diễn hoạt xoay theo khớp (pivot articulation) thay vì dịch khối chữ nhật gây lặp/khuyết hình.
  - Loại bỏ các hạt hiệu ứng rời xung quanh ảnh tham chiếu trước khi rig để giữ silhouette sạch sẽ.
  - Tuyệt đối không làm mờ: mọi phép biến đổi chỉ dùng `NEAREST`, giữ nguyên viền đen `#030204` 1px sắc nét như sprite gốc.
- **v1.2 (Nâng độ nét chi tiết & khử mờ rồng lửa):**
  - Nâng cell size cho các loài rồng nhiều chi tiết (như `light_dragon`) lên `256×256` (`NEAREST` 2×2 pixel blocks) để giữ trọn vẹn chi tiết giáp, sừng, mắt và lông vũ.
  - Khử mờ & lượng tử hóa bảng màu (`16` màu sắc nét, `0` semi-alpha) cho `fire_dragon_sheet.png` bằng `scripts/fix_fire_dragon.py`.
