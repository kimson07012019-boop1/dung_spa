# Mộc
Chạy thử bằng `python -m http.server 8091 --directory public`. Mở http://localhost:8091.
Triển khai bằng `npx wrangler@4 login` rồi `npx wrangler@4 deploy` trên gói Free.

Dùng cho một người trên máy riêng. Không có đăng nhập. Dữ liệu localStorage không mã hóa, không gửi lên máy chủ. Sao lưu JSON trước khi xóa dữ liệu trình duyệt hoặc đổi miền, bảo vệ tệp vì có thông tin khách hàng. Khôi phục sẽ thay toàn bộ dữ liệu. Chỉ mở một tab khi chỉnh sửa.

Tạo khách và dịch vụ trước để được gợi ý khi lên lịch. Lịch giữ bản sao thông tin tại thời điểm đặt. Chuyển sang Đã thu để ghi nhận theo ngày hẹn. Không nhập lại khoản này trong Thu chi.
