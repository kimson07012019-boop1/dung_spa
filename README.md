# Mộc • Cloudflare Workers + D1
Chạy từ thư mục dự án với Node 22+ và `npx wrangler@4 dev --port 8790`. Mở http://localhost:8790. Dữ liệu thử ở D1 cục bộ. Chạy `python test.py` với Playwright và Chromium tại /usr/bin/chromium.

Triển khai bằng `npx wrangler@4 login` và `npx wrangler@4 deploy`. Kiểm tra đúng tài khoản, Worker moc-spa và binding DB tới moc-spa-db trước khi dùng. Wrangler có thể tự tạo D1 trống trong tài khoản mới. Worker khởi tạo bảng khi API nhận yêu cầu đầu tiên.

Tạo doanh nghiệp và lưu mã chủ vào trình quản lý mật khẩu ngay khi hiện. Mã là bí mật, được lưu trong sessionStorage của tab và dưới dạng băm SHA-256 tại D1. Chưa có khôi phục hay đổi mã chủ. Không chia sẻ mã chủ. Quản lý cho phép tạo chi nhánh, cấp mã riêng cho nhân viên tại chi nhánh đang chọn và thu hồi quyền truy cập. Nhân viên xem được thông tin khách, giá và trạng thái thanh toán, sửa lịch và khách hàng, không xem khoản thu chi thủ công.

Tạo khách và dịch vụ trước để được gợi ý khi lên lịch. Lịch lưu bản sao thông tin. Đã thu ghi nhận theo ngày hẹn. Dữ liệu tải lại khi quay lại cửa sổ hoặc bấm Đồng bộ. Nếu có thay đổi đồng thời, đóng biểu mẫu, đồng bộ và nhập lại. Tối đa 900 KB JSON mỗi chi nhánh. Sao lưu định kỳ và bảo vệ tệp JSON vì có dữ liệu cá nhân. Khôi phục thay toàn bộ dữ liệu chi nhánh đang chọn.

Bản cũ lưu trên trình duyệt. Nếu chưa sao lưu, mở bản cũ từ Git e5e17f8 trên cùng origin hoặc xuất khóa moc1 trong localStorage thành JSON. Dùng Khôi phục tại chi nhánh trống. Không tự nhập dữ liệu vào tài khoản mới.

Bản thử nghiệm, đăng ký mở. Trước khi dùng rộng rãi cần giới hạn tần suất đăng ký, bổ sung khôi phục tài khoản và kiểm tra bảo mật.
