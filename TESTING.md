# Hướng dẫn chạy & kiểm thử nhanh (WebAdmin)

Các bước này giúp bạn chạy server + client và kiểm thử UI/UX mới (nháp autosave, preview ảnh, modal, buttons).

1) Cài dependencies

- Root (server):
```bash
npm install
```

- Client:
```bash
cd client
npm install
```

2) Chạy server và client (song song)

- Terminal A (server):
```bash
node server.js
# hoặc: PORT=3000 node server.js
```

- Terminal B (client dev):
```bash
cd client
npm run dev
```

Vite đã cấu hình proxy `/api` -> `http://localhost:3000`, nên khi client chạy trên `http://localhost:5173` sẽ gọi API server đúng.

3) Kiểm thử chức năng chính

- Đăng nhập: Mở trang admin, đăng nhập bằng tài khoản mặc định (nếu chưa thay đổi): `admin@webadmin.com` / `Admin@123`.

- Hồ sơ (`/admin/profile`):
  - Thử sửa `Họ và tên`, `Email`, thay avatar bằng URL hoặc chọn Preset.
  - Đổi mật khẩu: nhập `Mật khẩu hiện tại`, `Mật khẩu mới` và `Xác nhận`.
  - Modal đóng bằng `Esc` hoặc click ngoài modal.
  - Nút `Lưu` sẽ bị disable khi không có thay đổi.

- Thêm danh mục (`/admin/categories`):
  - Bấm `Thêm danh mục`, nhập `Tên` => `Slug` tự sinh.
  - Khi nhập, nháp sẽ được lưu tự động vào `localStorage` khóa `wa_draft_category`.
  - Đóng modal rồi mở lại: nếu có nháp sẽ tự khôi phục.
  - Có nút `Xóa nháp` để xóa thủ công.
  - Lưu thành công sẽ gửi lên API và xóa nháp.

- Thêm sản phẩm (`/admin/products`):
  - Bấm `Thêm sản phẩm`, nhập `Tên`, `Slug`, `Giá`... Khi nhập sẽ autosave vào `localStorage` khóa `wa_draft_product`.
  - Nhập `Image URL` sẽ hiện preview ảnh (nếu URL hợp lệ).
  - Đóng modal rồi mở lại sẽ khôi phục nháp.
  - Lưu thành công xóa nháp.

- Pagination / Buttons
  - Các button trong Topbar, Sidebar, Modal, Pagination đã được chuẩn hóa `type="button"` để tránh submit form không mong muốn.

4) Kiểm tra debug & logs

- Server console in Terminal A sẽ in các request (morgan) và thông báo server.
- Nếu API trả lỗi, client hiển thị toast (đã có sẵn).

5) Mẹo & sửa lỗi nhanh

- Xem nháp trực tiếp trong DevTools Application -> Local Storage -> `localhost` -> `wa_draft_category` / `wa_draft_product`.
- Nếu lời gọi API bị lỗi CORS, đảm bảo server đang chạy trên `http://localhost:3000` và Vite proxy hoạt động.

6) Muốn commit các thay đổi

- Tôi có thể tạo một branch và gợi ý commit message nếu bạn muốn (tôi không tự chạy `git` ở đây). Gợi ý commit: `feat: autosave drafts for categories/products; fix buttons types; profile UX improvements`.

---

Nếu bạn muốn tôi tạo một branch patch/PR hoặc tinh chỉnh giao diện (responsive, spacing, animation), chọn tiếp: commit / PR / UI tweak.