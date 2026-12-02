# Hướng dẫn prompt cho agent: tạo rồng và animation

Quy tắc đầy đủ nằm trong [dragon-art-animation-rules.md](dragon-art-animation-rules.md). Mọi prompt dưới đây đều trỏ tới file đó, nên **không cần viết lại quy tắc** trong prompt.

Thay các chỗ trong `{ngoặc nhọn}` bằng thông tin thật.

## Nguyên tắc dùng

- Luôn nêu rõ file quy tắc, vì agent mới không nhớ các lần làm trước.
- Luôn nói rõ **dừng ở cổng duyệt nào**. Nếu không, agent có thể làm một mạch rồi bạn khó sửa.
- Làm **từng con rồng một** cho đến khi quy trình ổn, rồi mới làm hàng loạt.
- Muốn đổi quy tắc thì **sửa file quy tắc**, không sửa trong prompt, để mọi con rồng sau cùng một chuẩn.

---

## 1. Con rồng đầu tiên (thử quy trình)

```
Đọc kỹ docs/dragon-art-animation-rules.md và làm theo đúng quy trình trong đó.

Làm 1 con rồng thử nghiệm:
- Tên: Ember Pup, hệ lửa, bốn chân, không bay (can_fly: false, wings: none)
- Màu: primary #E8553D, secondary #F59E42, accent #FFE3A3
- Đặc điểm nhận diện: mào lửa nhỏ trên trán, đầu đuôi hình ngọn lửa
- Chỉ làm giai đoạn baby

Dừng lại ở từng CỔNG DUYỆT để tôi xem. Lần này chỉ làm đến Cổng duyệt 3
(có idle và walk), chưa làm các animation còn lại.
Cuối cùng ghi báo cáo vào report.md theo mục 12.
```

## 2. Rồng mới (không bay)

```
Đọc docs/dragon-art-animation-rules.md. Làm rồng mới theo quy tắc:
- Tên: {tên}, hệ {hệ}, bốn chân, không bay
- Màu: primary {hex}, secondary {hex}, accent {hex}, outline {hex}
- Tính cách: {mô tả ngắn, dùng để định nét mặt}
- Đặc điểm nhận diện (đặt ở đường giữa): {mô tả}
- Giai đoạn: {baby | teen | adult}

Điền dragon.yaml trước và đưa tôi xem. Chỉ làm tiếp khi tôi đồng ý.
```

## 3. Rồng mới (loài bay, cánh luôn xòe)

```
Đọc docs/dragon-art-animation-rules.md. Làm rồng mới theo quy tắc:
- Tên: {tên}, hệ {hệ}, bốn chân, BAY ĐƯỢC (can_fly: true, wings: functional)
- Cánh luôn xòe, không có cánh gập. Rồng vẫn đi bộ được với cánh xòe.
- Màu: primary {hex}, secondary {hex}, accent {hex} (màng cánh), outline {hex}
- Đặc điểm nhận diện (đặt ở đường giữa): {mô tả}
- Giai đoạn: {baby | teen | adult}

Ngoài idle và walk, cần có takeoff, fly_idle, fly_move, land.
Điền dragon.yaml trước và đưa tôi xem.
```

## 4. Duyệt cổng, cho phép làm tiếp

```
Cổng duyệt {1|2|3|4} đạt. Làm tiếp bước kế theo quy trình mục 7.
```

## 5. Chưa đạt, yêu cầu sửa

```
Cổng duyệt {1|2|3|4} chưa đạt. Cần sửa:
- {vấn đề 1, ví dụ: đầu quá nhỏ so với thân, tỉ lệ baby cần đầu ≈ 80% thân}
- {vấn đề 2}
Sửa xong thì dừng lại và đưa tôi xem lại, không làm sang bước sau.
```

## 6. Chọn phương án concept

```
Ở Cổng duyệt 1, chọn phương án {số}. Giữ phong cách của nó nhưng chỉnh:
- {chỉnh sửa, ví dụ: màu đậm hơn, mắt to hơn}
Rồi làm model sheet (bước 3).
```

## 7. Làm các animation còn lại

```
Rồng {id} đã qua Cổng duyệt 3. Làm các animation còn lại theo mục 6.1 của
docs/dragon-art-animation-rules.md: {happy, eat, attack_breath, hurt, sleep, hatch}.
Giữ nguyên bộ xương, chỉ thêm animation. Đúng giới hạn biên độ ở mục 6.3.
```

## 8. Thêm một animation lẻ

```
Rồng {id} đã có rig. Thêm animation {tên} theo mục 6 của
docs/dragon-art-animation-rules.md. Không đổi bộ xương và các animation có sẵn.
```

## 9. Làm giai đoạn tiếp theo của cùng một con rồng

```
Rồng {id} đã xong giai đoạn {baby}. Làm giai đoạn {teen}:
- Giữ nguyên palette, đặc điểm nhận diện, tên xương và tên animation
- Đổi tỉ lệ theo mục 1 (đầu nhỏ lại so với thân)
- Thêm chi tiết: {mô tả, ví dụ: sừng dài hơn, thêm gai sống lưng}
Dừng ở Cổng duyệt 2 để tôi xem thiết kế trước khi dựng rig.
```

## 10. Báo lỗi và sửa

```
Rồng {id}, animation {tên}, view {front|back}: {mô tả lỗi, ví dụ cánh cắt vào chân ở frame 12}.
Sửa lại, chạy lại checklist mục 11 và báo kết quả.
```

## 11. Kiểm tra lại toàn bộ (không làm mới)

```
Kiểm tra rồng {id} theo checklist mục 11 của docs/dragon-art-animation-rules.md.
Chỉ báo cáo đạt/không đạt từng mục kèm lý do. Không tự sửa file.
```

## 12. Xuất cho web

```
Xuất rồng {id}, giai đoạn {stage} theo mục 8 của docs/dragon-art-animation-rules.md
để chạy trên web:
- Định dạng: {Spine JSON + atlas | frame PNG 12-15 fps}
- Mỗi view một atlas ≤ 2048×2048, nén PNG
Ghi dung lượng từng file vào report.md.
```
