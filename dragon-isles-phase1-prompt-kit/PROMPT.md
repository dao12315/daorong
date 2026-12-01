# DRAGON ISLES – PROMPT PHÁT TRIỂN GIAI ĐOẠN 1: HỆ THỐNG ĐẢO ISOMETRIC 2D PIXEL ART

## 0. HƯỚNG DẪN ĐỌC ẢNH MINH HỌA THAM CHIẾU (`references/`)

Trước khi thiết kế hoặc viết code, hãy xem toàn bộ 4 ảnh minh họa đính kèm trong thư mục `references/`:

| Tệp ảnh tham chiếu | Mục đích tham chiếu cho Agent |
| :--- | :--- |
| `references/01_dragon_haven_flat_desktop.jpg` | **Mẫu đảo phẳng chuẩn (Dragon Haven – Desktop 16:9):** Lòng đảo là thảm cỏ xanh phẳng rộng; nhà gỗ, hồ nước, cây, bụi hoa, đá cuội chỉ xếp dọc viền ngoài; phong cách HUD khung gỗ viền vàng. |
| `references/02_ember_volcano_flat_desktop.jpg` | **Mẫu đảo phẳng môi trường nóng (Ember Volcano – Desktop 16:9):** Lòng đảo là mặt đá tro phẳng rộng; núi lửa, dòng dung nham, gai obsidian, lò khai thác chỉ bố trí dọc viền ngoài; phong cách HUD tối giản bán trong suốt (Dark Obsidian + viền vàng). |
| `references/03_world_map_9_islands.jpg` | **Mẫu World Map 9 hòn đảo:** Tạo hình nhận diện của đủ 9 đảo nổi, tuyến đường chấm nối bằng khinh khí cầu, nhãn tên + mốc `Lv.` mở khóa, trạng thái mở khóa vs. khóa (ổ khóa + mây che). |
| `references/04_mobile_responsive_layout.jpg` | **Mẫu bố cục Mobile (9:16):** Cách thu gọn Header tài nguyên, thẻ thông tin đảo góc trên trái và thanh 6 nút Bottom Navigation vừa tay bấm mà vẫn giữ thoáng không gian đảo ở giữa. |

> **LƯU Ý BẮT BUỘC KHI THAM CHIẾU ẢNH:**
> Các con rồng xuất hiện trong ảnh `01`, `02`, `04` chỉ dùng để minh họa tỷ lệ không gian mở. **TRONG GIAI ĐOẠN 1 NÀY, TUYỆT ĐỐI KHÔNG CODE HOẶC RENDER RỒNG** (không sprite rồng, không Dragon AI, không breeding/battle). Mặt phẳng trung tâm của đảo phải **để trống hoàn toàn** và sạch sẽ để sẵn sàng thả rồng ở Giai đoạn 2.

---

## 1. VAI TRÒ & MỤC TIÊU

Bạn là một đội ngũ phát triển game chuyên nghiệp gồm: **Game Architect**, **Senior Phaser 3 Developer**, **Senior React/TypeScript Developer** và **Pixel Art Game UI/UX Designer**.

Nhiệm vụ của bạn là xây dựng **Giai đoạn 1 (Island World Foundation)** cho trò chơi **DRAGON ISLES** — một thế giới Fantasy **Isometric 2D Pixel Art** gồm 9 hòn đảo nổi trên mây, bám sát phong cách thị giác trong thư mục `references/`.

**Phạm vi Giai đoạn 1:**
- **CÓ LÀM:** Hệ thống 9 hòn đảo cấu hình động (config-driven), World Map chuyển đảo, hệ tọa độ Isometric 2D, Camera Pan/Zoom, Depth Sorting, hiệu ứng môi trường sống động, HUD responsive (Desktop & Mobile) và các điểm nối (extension hooks) cho Giai đoạn 2.
- **CHƯA LÀM:** Rồng, Dragon AI, Lai tạo (Breeding), Tiến hóa (Evolution), Chiến đấu (Auto Battle), Backend/Database thật.

---

## 2. QUY TẮC THIẾT KẾ ĐẢO BẮT BUỘC (MÔ HÌNH KHÔNG GIAN THẢ MỞ)

Bám sát tuyệt đối bố cục trong `references/01_dragon_haven_flat_desktop.jpg` và `references/02_ember_volcano_flat_desktop.jpg`:

1. **Lòng đảo là mặt phẳng rộng, thoáng tuyệt đối:**
   - Khu vực trung tâm của mỗi đảo hình thoi (Isometric Diamond) là **mặt phẳng liền mạch**, bằng phẳng, sạch sẽ (không bậc thang, không hố sâu, không vật cản).
   - **TUYỆT ĐỐI KHÔNG** đặt bệ đá, vòng tròn slot, tổ ấp hay công trình ở giữa đảo.
2. **Trang trí & công trình chỉ bo sát viền ngoài (Perimeter Ring):**
   - Toàn bộ cây cối, bụi hoa, đá, hồ nước, nhà gỗ, miệng núi lửa, dòng dung nham, tinh thể băng, xưởng khai thác... chỉ được đặt **dọc theo vành đai viền ngoài** của đảo.
   - Phần viền dưới đảo phải có độ dày khối đất/đá nổi lơ lửng trên mây (floating island cliff depth) đúng phong cách trong ảnh mẫu.
3. **Dragon Slots quản lý bằng dữ liệu & UI:**
   - Mỗi đảo có **6 slot mặc định** và mở rộng tối đa **9 slot** (slot 7, 8, 9 mở bằng Island Level hoặc nhiệm vụ).
   - **Không vẽ bệ slot trên mặt đảo.** Chỉ hiển thị trạng thái slot trên `IslandInfoPill` (ví dụ `0/6 Dragons` hoặc `0/9 Slots`) và trong `IslandDetailModal`.
4. **Kiến trúc Config-Driven (Không hardcode từng đảo):**
   - Dùng một `BaseIslandScene` duy nhất đọc cấu hình từ `src/config/islands.config.ts`.
   - Khi chuyển đảo qua World Map phải giữ nguyên dữ liệu đảo (Island Level, số slot mở, tài nguyên).

---

## 3. ĐẶC TẢ THỊ GIÁC & BẢNG MÀU PIXEL ART CHO 9 HÒN ĐẢO

Bám sát tạo hình của 9 đảo trong `references/03_world_map_9_islands.jpg`:

| STT | Tên đảo | Player Lv | Nền trời (Sky) | Mặt phẳng trung tâm (Walkable) | Trang trí viền ngoài (Perimeter) | Hiệu ứng môi trường (Ambient) |
| :-: | :--- | :-: | :--- | :--- | :--- | :--- |
| 1 | **Dragon Haven** | 1 | Xanh da trời sáng `#5EB8F5` → `#B8E6FF` | Cỏ xanh tươi `#6CC24A` / `#5BAE3E`, chấm hoa nhỏ | Nhà gỗ mái ngói góc trên, hồ nước nhỏ, cây tán tròn, bụi hoa, đá cuội dọc mép | Mây trôi chậm, hạt sáng nhẹ |
| 2 | **Breeding Isle** | 5 | Xanh pastel `#6EC8F5` → `#D2F0FF` | Cỏ ngọc lam `#52C7A3` phẳng | Tinh thể pha lê hồng-tím `#E86AD8` / `#9E4CE6`, thác nước nhỏ đổ ra mép, tổ ấp đặt sát mép sau | Bụi phép hồng-tím lấp lánh |
| 3 | **Evolution Peak** | 10 | Xanh trời vàng nắng `#6BB6E8` → `#FDE7B0` | Sàn đá cổ vàng kem `#D6C596` phẳng | Đền thờ cổ mái vàng, cột đá đổ nát, bậc thang sát viền sau | Tia sáng vàng bay lên từ viền |
| 4 | **Ember Volcano** | 30 | Hoàng hôn tím-cam `#3A3452` → `#E8A468` | Nền đá tro ấm `#8C6248` / `#6E4B3A` phẳng | Miệng núi lửa phía sau, dòng dung nham `#FF6A00` / `#FFD000` chảy dọc mép, gai obsidian `#1F1A24`, lò khai thác bánh răng hai bên | Tro lửa bay, dung nham nhấp nháy |
| 5 | **Frost Sanctuary** | 50 | Xanh lạnh `#7AB8E8` → `#DFF4FF` | Mặt tuyết nén `#E8F6FF` & băng phẳng `#B5E3FA` | Đỉnh băng nhọn `#62B6E8`, tinh thể băng, cây thông phủ tuyết, hồ băng nhỏ dọc viền | Tuyết rơi nhẹ, sương lạnh |
| 6 | **Ancient Forest** | 100 | Xanh lá sương sớm `#4D8A7B` → `#B5DFC4` | Nền đất rừng & rêu `#4C8C4A` phẳng | Cổ thụ tán rộng, dây leo rủ xuống vách đảo, vườn thảo dược sát mép | Lá rơi chậm, đom đóm xanh |
| 7 | **Battle Arena** | 150 | Xanh mây sáng `#68ACE5` → `#CFE9FF` | Sàn đá đấu trường `#B9B09E` phẳng | Khán đài đá cổ hình vòng cung, cột trụ, cờ hiệu đỏ-xanh bo quanh mép | Cờ bay, bụi gió nhẹ |
| 8 | **Sky Expedition** | 200 | Xanh cao nguyên `#4D9BE6` → `#B8E3FF` | Sàn gỗ & đá cảng `#A67C52` phẳng | Bến đậu khinh khí cầu, cột buồm gỗ, cầu tàu nhô ra mép đảo | Khinh khí cầu nhấp nhô, mây trôi nhanh |
| 9 | **Dragon Treasury** | 400 | Xanh hoàng hôn đậm `#3C4F76` → `#C9A46C` | Sàn đá cẩm thạch tối `#4F4A59` viền vàng phẳng | Cổng kho báu vàng `#F5C542`, núi vàng, rương cổ, cột trụ dát vàng dọc viền sau | Ánh kim lấp lánh trên núi vàng |

*Lưu ý:* Cài sẵn một nút **Dev Preview Mode** trên góc Header cho phép bật/tắt mở khóa tất cả 9 đảo để kiểm thử nhanh mà không cần đạt Player Level 400.

---

## 4. YÊU CẦU KỸ THUẬT ISOMETRIC 2D (PHASER 3)

1. **Pixel Art sắc nét:** Bật `pixelArt: true`, `roundPixels: true`, `antialias: false` trong cấu hình Phaser 3.
2. **Hệ tọa độ 3 tầng (`IsoMath`):**
   - `gridToWorld(gridX, gridY)` và `worldToGrid(worldX, worldY)`.
   - `worldToScreen(worldX, worldY, camera)` và `screenToWorld(screenX, screenY, camera)`.
   - Lưới đảo hình thoi `18×18` tiles (`tileWidth = 64px`, `tileHeight = 32px`):
     - **Vành đai ngoài (2–3 tiles sát mép):** `PERIMETER_DECOR` (không cho đi vào, chứa vật thể trang trí & biên va chạm).
     - **Lòng đảo bên trong (`12×12` tiles):** `WALKABLE_GROUND` (100% phẳng và thông thoáng).
3. **Camera Pan & Zoom:**
   - Hỗ trợ kéo chuột (Desktop) và kéo 1 ngón tay (Mobile) để di chuyển camera mượt.
   - Hỗ trợ cuộn chuột và pinch-to-zoom (`minZoom: 0.6`, `maxZoom: 2.0`), giới hạn biên `cameraBounds` để không kéo lạc mất đảo.
   - Tự động căn giữa đảo khi resize cửa sổ hoặc xoay màn hình điện thoại.
4. **Depth Sorting & Layering:**
   - Phân tầng rõ: `SkyBackgroundLayer` → `FloatingCloudsLayer` → `IslandCliffBaseLayer` → `GroundTileLayer` → `EntityAndDecorLayer` (sort theo `depth = gridX + gridY`) → `AmbientEffectsLayer`.
5. **Debug Overlay (bật/tắt bằng phím `D`):**
   - Hiển thị lưới Isometric, tô màu vùng `WALKABLE_GROUND` (xanh lá mờ) vs. `PERIMETER_DECOR` (đỏ mờ) và tọa độ tile đang hover.

---

## 5. THIẾT KẾ UI/UX (REACT OVERLAY)

Bám sát bố cục trong `references/01_dragon_haven_flat_desktop.jpg`, `references/02_ember_volcano_flat_desktop.jpg`, `references/03_world_map_9_islands.jpg` và `references/04_mobile_responsive_layout.jpg`:

- **Không gian đảo chiếm ≥ 80% màn hình** ở cả Desktop và Mobile.
- **Phong cách HUD:** Hỗ trợ theme mặc định (khung tối bán trong suốt viền vàng `#D9A441` như mẫu `02` để nổi bật trên cả đảo sáng lẫn đảo tối, hoặc tùy chọn chuyển sang khung gỗ ấm như mẫu `01`).
- **Các thành phần HUD bắt buộc:**
  1. **TopHeader:** Player Level, thanh EXP, Gold, Gems, tài nguyên đặc trưng của đảo, nút Settings và nút Dev Preview Toggle.
  2. **IslandInfoPill (góc trên trái):** Tên đảo, `Island Lv.`, số slot (`0/6 Dragons` → `0/9 Dragons`), thanh tiến trình nâng cấp đảo. Click mở `IslandDetailModal`.
  3. **BottomNav (giữa cạnh dưới):** 6 nút Pixel Art: **Map**, **Dragons**, **Breeding**, **Inventory**, **Battle**, **Quest**. Nút **Map** mở `WorldMapModal`; 5 nút còn lại mở thông báo gọn "Sẽ mở ở giai đoạn tiếp theo".
  4. **WorldMapModal:** Hiển thị 9 đảo nổi như `references/03_world_map_9_islands.jpg`, bấm vào đảo đã mở để chuyển scene mượt mà (hiệu ứng mây lướt/fade).

---

## 6. KIẾN TRÚC KỸ THUẬT & CẤU TRÚC THƯ MỤC

- **Tech Stack:** React 18+, TypeScript, Vite, Tailwind CSS, **Phaser 3**, **Zustand**.
- **Tạo đồ họa Pixel Art chạy được ngay:** Xây dựng module `PixelAssetGenerator.ts` sinh các texture Pixel Art (offscreen HTML5 Canvas) sắc nét, có đổ bóng pixel và viền tối rõ ràng cho từng đảo (vách đá nổi, gạch nền phẳng, cây, đá, hồ, núi lửa, tinh thể, mây) để game chạy đẹp ngay lập tức và dễ thay bằng spritesheet PNG thật sau này.

```text
src/
├── config/
│   └── islands.config.ts           # Cấu hình 9 đảo (màu sắc, viền trang trí, mốc Lv, slot)
├── game/
│   ├── PhaserGame.tsx              # Mount Phaser 3 Canvas vào React
│   ├── EventBus.ts                 # Đồng bộ sự kiện React <-> Phaser
│   ├── iso/
│   │   ├── IsoMath.ts              # Chuyển đổi Grid <-> World <-> Screen
│   │   └── IslandGrid.ts           # Quản lý vùng Walkable trung tâm & Perimeter viền
│   ├── assets/
│   │   └── PixelAssetGenerator.ts  # Sinh texture Pixel Art cho 9 đảo & vật thể viền
│   └── scenes/
│       ├── BootScene.ts
│       └── BaseIslandScene.ts      # Scene dùng chung cho mọi đảo (render, camera, ambient, hooks)
├── store/
│   └── useGameStore.ts             # Zustand store: đảo hiện tại, cấp đảo, slot (6->9), Dev Mode
├── components/
│   ├── hud/
│   │   ├── TopHeader.tsx
│   │   ├── IslandInfoPill.tsx
│   │   └── BottomNav.tsx
│   └── modals/
│       ├── WorldMapModal.tsx
│       └── IslandDetailModal.tsx
└── App.tsx
```

---

## 7. ĐIỂM MỞ RỘNG BẮT BUỘC CHO GIAI ĐOẠN 2 (CHƯA CODE RỒNG)

Chuẩn bị sẵn các hàm/layer sau trong code để Giai đoạn 2 gắn rồng ngay lập tức:
- `IslandGrid.getRandomWalkableTile()`: Trả về 1 ô hợp lệ trong lòng đảo phẳng.
- `IslandGrid.isWalkable(gridX, gridY)`: Kiểm tra ranh giới di chuyển hợp lệ.
- `IslandGrid.getPerimeterPOIs()`: Trả về tọa độ các điểm tương tác ở viền đảo (hồ nước, vũng dung nham, bụi cây...).
- `BaseIslandScene.getDragonLayer()`: Layer đã cấu hình sẵn Depth Sorting để gắn sprite rồng sau này.

---

## 8. QUY TRÌNH TRIỂN KHAI & NGHIỆM THU

1. Đọc kỹ 4 ảnh trong `references/` để thống nhất thẩm mỹ Pixel Art, tỷ lệ lòng đảo phẳng và bố cục HUD.
2. Khởi tạo dự án React + TypeScript + Vite + Phaser 3 + Zustand.
3. Xây dựng `IsoMath`, `IslandGrid`, `islands.config.ts` (đủ 9 đảo) và `PixelAssetGenerator`.
4. Xây dựng `BaseIslandScene` (Camera Pan/Zoom, Depth Sorting, hiệu ứng môi trường, Debug phím `D`, extension hooks).
5. Xây dựng React HUD (`TopHeader`, `IslandInfoPill`, `BottomNav`, `WorldMapModal`, `IslandDetailModal`) responsive Desktop & Mobile.
6. Kiểm thử: không lỗi console, không có rồng hay bệ slot ở giữa đảo, chuyển mượt giữa 9 đảo qua World Map và giữ nguyên trạng thái.
