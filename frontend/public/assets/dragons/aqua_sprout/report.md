# Báo cáo rồng: Aqua Sprout (`aqua_sprout` — Stage `baby`)

## 1. Tham số đã dùng (Mục 0)
- **Dạng cơ thể:** `quadruped` (4 chân, chibi tỉ lệ baby ~80% đầu so với thân)
- **Loài bay:** `can_fly: true`, `wings: functional` (cánh luôn xòe ở cả mặt đất và khi bay)
- **Nền tảng:** Web (`Phaser 3`)
- **Phương án xuất:** **Phương án thay thế — Frame PNG Spritesheet + JSON Atlas (`12–14 fps`)** (theo lựa chọn Phương án 2 của chủ dự án do chưa cài đặt Spine/Photoshop/Krita)
- **Độ phân giải tranh gốc:** `1024×1024` cho cả 2 view (`front` và `back`)
- **Kích thước hiển thị mục tiêu:** `~96px` (`scale = 0.42` trên khung chuẩn `256×256`)
- **Hướng hiển thị:** 2 view vẽ (`front` cho SE, lật ngang cho SW; `back` cho NE, lật ngang cho NW)
- **Hệ nguyên tố:** `water`

## 2. Chỗ lệch khỏi quy tắc & lý do
- **Bỏ qua tách 30+ bộ phận rời & dựng xương Spine (Mục 4, 5, 8 chính):** Thực hiện theo **Phương án 2 (Frame PNG spritesheet `12–14 fps`)** vì máy chưa có công cụ cắt layer/vẽ bù và dựng rig Spine/DragonBones.
- **View `back` animation:** Đã tạo ảnh gốc `back` `1024×1024` đầy đủ (`model_sheet_back.png`), nhưng lượt gọi tạo bảng 4 dáng hành động cho `back` gặp lỗi giới hạn quota ảnh (`HTTP 429 RESOURCE_EXHAUSTED`, hồi sau ~4h55m), nên các frame hành động `back` được tạo từ `model_sheet_back.png` bằng biến đổi bảo toàn thể tích (squash/stretch, hop, tilt trong biên độ Mục 6.3).
- **Ghi chú pose `front` 2×2:** Trong bảng `aqua_sprout` `front`, góc nâng cánh ở `fly_up` nâng nhẹ hơn so với `ember_pup` do AI neo mạnh vào mẫu gốc; khi bay đã kết hợp thêm dịch `float` và nghiêng thân nhẹ trong `CartoonDragon.ts`.

## 3. Danh sách file đã xuất & dung lượng thực tế
| Tệp | Kích thước / Quy cách | Dung lượng |
| :--- | :--- | ---: |
| `baby/shadow.png` | `160×64` RGBA, tách riêng khỏi thân | `1,002 B` |
| `baby/front/model_sheet_front.png` | `1024×1024` RGBA nền trong suốt | `623,166 B` |
| `baby/front/aqua_sprout_baby_front.png` | `1024×1024` Atlas (14 frame trim, padding `2px`, không trùng) | `976,850 B` |
| `baby/front/aqua_sprout_baby_front.json` | Phaser 3 JSON Hash (`pivot: 0.5, 0.89`) | `3,127 B` |
| `baby/back/model_sheet_back.png` | `1024×1024` RGBA nền trong suốt | `641,718 B` |
| `baby/back/aqua_sprout_baby_back.png` | `1024×1024` Atlas (11 frame trim, padding `2px`) | `638,307 B` |
| `baby/back/aqua_sprout_baby_back.json` | Phaser 3 JSON Hash (`pivot: 0.5, 0.89`) | `2,502 B` |
| `dragon.yaml` | Cấu hình loài & bảng màu hex | — |

## 4. Kết quả tự kiểm tra (Mục 11)
- [x] Mọi PNG là RGBA nền trong suốt, đã khử viền magenta và lọc đốm thừa (`shadow` tách layer riêng)
- [x] Phong cách cartoon mịn vector-like (không pixel art), viền `#193D6B` đồng nhất (không dùng đen thuần), sáng từ trên xuống đối xứng
- [x] Silhouette đọc rõ ở kích thước nhỏ; 4 chân tách rời, cánh luôn xòe ở dáng trung tính
- [x] Hỗ trợ đủ 4 hướng chéo (`SE`, `SW` lật ngang `front`; `NE`, `NW` lật ngang `back`), không có chi tiết bất đối xứng sai khi lật
- [x] Không có chữ, logo, watermark
- [x] Đủ animation game (`idle`, `walk`, `happy`, `eat`, `takeoff`, `fly_idle`, `fly_move`, `land`) chạy ở `12–14 fps`; `float` ≤ `+35%` chiều cao thân (`34px`) và `shadow` thu nhỏ `15%`, mờ `30%` khi bay
- [x] Atlas `1024×1024` ≤ `2048×2048`, lũy thừa của 2, trim sát và không lặp frame trong atlas
- [ ] Tách 30+ bộ phận vẽ bù ≥ 20% & rig xương IK Spine (không áp dụng do chọn Phương án 2)
- [ ] Kiểm thử trực quan trên Chrome DevTools (chưa bật remote debugging trên máy; đã kiểm tra bằng preview ảnh và `tsc -b && vite build`)

## 5. Vấn đề tồn đọng
- Animation ở `back` chưa có 4 dáng chân tách riêng từ AI do chạm quota HTTP 429; có thể bổ sung sau khi quota hồi hoặc nâng cấp lên rig Spine nếu cài đặt Spine.
- Các animation phụ `attack_breath`, `hurt`, `sleep`, `hatch` chưa có pose riêng (có thể bổ sung thêm pose sau nếu cần cho Giai đoạn chiến đấu).
