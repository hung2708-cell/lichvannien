# 🏮 Lịch Vạn Niên Việt Nam (2026–2050) — PWA Truyền Thống

Ứng dụng Web App / **PWA (Progressive Web App)** Lịch Vạn Niên cổ truyền Việt Nam với phong cách **Đỏ Son – Vàng Kim – Giấy Dó Kem**, chạy hoàn toàn **offline**, tối ưu mượt mà cho cả **máy tính và điện thoại (iOS Safari / Android Chrome)**.

## ✨ Tính năng nổi bật
- **Thời gian thực & đa năm (`2026 → 2050`)**: Đồng hồ chạy từng giây, Giờ Can Chi hiện tại (`Hoàng Đạo` / `Hắc Đạo`), đếm ngược Tết Nguyên Đán trực tiếp, đánh dấu ngày **Hôm nay** và khung giờ đang diễn ra.
- **Thuật toán Thiên văn Hồ Ngọc Đức (`UTC+7`)**: Chuyển đổi chính xác Dương ↔ Âm (`1900–2100`), hỗ trợ tháng nhuận Âm lịch, Can Chi đầy đủ, Nạp Âm 60 Hoa Giáp, 12 Thần Sát, 12 Trực Kiến Trừ, 6 Giờ Hoàng Đạo, 24 Tiết Khí, Hướng Xuất Hành, Tuổi Xung/Hợp và Lễ Tết Việt Nam.
- **Tờ Lịch Block & Toàn Cảnh 12 Tháng**: Hỗ trợ **vuốt trái/phải** trên tờ block để đổi ngày trên điện thoại, phím mũi tên `←` / `→` trên máy tính, in đẹp trên khổ ngang A4/A3 (`@media print`).
- **Sổ Ghi Chú từng ngày**: Thêm/sửa/đánh dấu xong/xóa ghi chú theo giờ và 5 danh mục màu sắc, tìm kiếm/lọc theo năm, **Xuất/Nhập sao lưu `.json`**, lưu cục bộ trên thiết bị bằng `localStorage`.
- **Chuẩn PWA Offline**: Có `manifest.webmanifest`, `sw.js`, bộ icon đầy đủ, hỗ trợ `viewport-fit=cover` (safe-area tai thỏ/Dynamic Island) và thanh tab đáy cho thao tác 1 tay.

## 📲 Cài đặt lên điện thoại
Truy cập GitHub Pages: `https://hung2708-cell.github.io/lichvannien/`
- **Android (Chrome)**: Nhấn nút **📲 Cài App** trên thanh trên cùng hoặc menu `⋮` → *Cài đặt ứng dụng*.
- **iPhone / iPad (Safari)**: Nhấn nút **Chia sẻ** (`⬆️`) → **Thêm vào Màn hình chính** (*Add to Home Screen*).

## 🗂️ Cấu trúc tệp
- `index.html` — Khung giao diện 4 chế độ xem & thanh điều hướng di động
- `styles.css` — Mỹ thuật truyền thống Việt, responsive mobile & `@media print`
- `lunar-engine.js` — Bộ máy thiên văn & Lịch Vạn Niên Việt Nam thuần JS
- `app.js` — Điều phối đa năm, đồng hồ live, cử chỉ vuốt, PWA & CRUD ghi chú
- `manifest.webmanifest` & `sw.js` — Cấu hình cài đặt PWA & chạy offline
- `icons/` — Bộ biểu tượng Trống Đồng Đỏ Son (`icon.svg`, `192`, `512`, `apple-touch-icon`)
