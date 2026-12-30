# Bàn giao mã nguồn — An Cư — sàn giao dịch bất động sản

Ngày bàn giao: 30/12/2026 · Trạng thái mã nguồn: 30/10/2026

## 1. Nội dung gói

Mã nguồn web (thư mục `web/`) ở trạng thái ngày 30/10/2026, gồm:

- Trang chủ; danh sách tin bán và cho thuê, lọc theo khu vực, loại hình, giá, diện tích và từ khoá
- Trang chi tiết tin, bản đồ, dự án, môi giới, giá nhà đất, tin tức, công cụ tính khoản vay
- Đăng tin nhiều bước (ảnh, vị trí, giấy tờ pháp lý); tin đăng của tôi, tin đã lưu, lịch xem nhà
- Tài khoản: đăng ký, đăng nhập, quên mật khẩu, quyền riêng tư
- Quản trị: duyệt tin, thẩm định pháp lý, người dùng, phản hồi, thống kê, nhật ký thao tác
- Lược đồ cơ sở dữ liệu (Prisma) và dữ liệu mẫu

## 2. Không nằm trong gói này

- Các hạng mục phát triển sau ngày 30/10/2026. Phần này sẽ được bàn giao sau khi hai bên hoàn tất thanh toán.
- Các tính năng AI: tìm kiếm bằng câu nói tự nhiên, gợi ý tiêu đề và mô tả tin, chấm độ phù hợp của tin. Trong bản này, ô tìm kiếm nhanh chuyển sang trang danh sách và lọc theo từ khoá.
- Hạ tầng vận hành của bên phát triển: máy chủ, cấu hình triển khai, tên miền, sao lưu, khoá dịch vụ và API key.
- Tài liệu đặc tả nội bộ, bộ kiểm thử tự động, công cụ và kịch bản vận hành nội bộ.
- Lịch sử commit: gói là bản chụp mã nguồn, không kèm kho git.

## 3. Lưu ý khi tiếp nhận

- Cơ sở dữ liệu trong bản này là SQLite để chạy thử; chạy thật nên chuyển sang PostgreSQL.
- Bên nhận tự chuẩn bị máy chủ, tên miền, tài khoản gửi thư (SMTP) và các khoá trong `.env` (xem `web/.env.example`).
- Tài khoản mẫu do lệnh seed tạo chỉ dùng để thử; đổi hoặc xoá trước khi chạy thật.
- Ngày 30/12/2026 đã chạy thử thành công: cài đặt thư viện, tạo cơ sở dữ liệu, seed, kiểm tra kiểu TypeScript và build.

Cách chạy: xem `README.md`.
