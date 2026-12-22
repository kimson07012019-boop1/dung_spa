# Dung Spa

Trang chính quản lý lịch hẹn, các gói nhiều buổi và công nợ cho một spa. Trang Mộc cũ ở `/moc` có dữ liệu và đăng nhập riêng.

## Bắt đầu

1. Đăng nhập bằng tài khoản quản trị. Trong **Cài đặt**, lưu tên spa, thông tin chuyển khoản và các gói dịch vụ.
2. Chọn **Đặt lịch**, nhập khách hàng, giờ hẹn và số tiền đã trả. Hệ thống cảnh báo khi hai lịch đang hoạt động cách nhau dưới 60 phút.
3. Chọn **Xong buổi** sau khi làm dịch vụ để ghi lịch sử và đặt buổi tiếp theo. **Tin nhắn** tạo nội dung để bạn tự gửi. Nhắc lịch trong 8 giờ tới chỉ hiện khi mở trang.
4. **Doanh thu** nhóm giá trị gói, tiền đã trả và nợ theo tháng hẹn ban đầu. Đây là số lũy kế theo gói, không phải sổ tiền mặt theo ngày thu.
5. Trong **Cài đặt**, sao chép bản sao lưu trước khi nhập JSON từ file Quản lý lịch Spa. Khôi phục thay toàn bộ sổ hiện tại.

## Vận hành

Cấu hình Worker secret `ADMIN_PASSWORD` trên Cloudflare. Đừng đưa mật khẩu hoặc bản sao lưu vào Git. Phiên quản trị hết hạn sau 12 giờ. Bảng `spa_book` trong D1 lưu tối đa 900 KB cho sổ này. Bấm Đồng bộ để tải lại thay đổi từ thiết bị khác. Khi có xung đột, tải lại trước khi sửa.

Để kiểm thử trên D1 cục bộ mới, đặt ADMIN_PASSWORD trong .dev.vars với mật khẩu thử riêng, chạy `npx wrangler@4 dev --port 8795` rồi `python test_admin.py` với Playwright và Chromium. Bài kiểm thử tạo và xóa hồ sơ thử, chỉ dùng với dữ liệu trống.

## Mộc — phiên bản dùng mã đăng nhập

Ở đường dẫn /moc, ứng dụng quản lý spa và doanh nghiệp dịch vụ nhỏ bằng tiếng Việt. Giao diện hiện mang tên **Mộc**. Chủ cơ sở và nhân viên có thể sử dụng ứng dụng trên điện thoại hoặc máy tính qua trình duyệt.

## Dùng thử

1. Chọn **Xem bản mẫu** để thử các tính năng. Thay đổi trong bản mẫu sẽ mất khi thoát.
2. Để lưu dữ liệu, chọn **Tạo tài khoản** sau khi nhập tên doanh nghiệp. Lưu mã đăng nhập ngay khi mã xuất hiện.
3. Thêm dịch vụ và khách hàng, sau đó tạo lịch hẹn. Chọn **Đã thu** khi khách thanh toán. Ứng dụng tự cộng tiền vào sổ thu chi theo ngày hẹn, nên không cần nhập lại khoản này.

## Hướng dẫn cho chủ cơ sở

Tạo doanh nghiệp và lưu mã chủ vào trình quản lý mật khẩu ngay khi hiện. Mã là bí mật, được lưu trong sessionStorage của tab và dưới dạng băm SHA-256 tại D1. Chưa có khôi phục hay đổi mã chủ. Không chia sẻ mã chủ. Quản lý cho phép tạo chi nhánh, cấp mã riêng cho nhân viên tại chi nhánh đang chọn và thu hồi quyền truy cập. Nhân viên xem được thông tin khách, giá và trạng thái thanh toán, sửa lịch và khách hàng, không xem khoản thu chi thủ công.

## Đồng bộ và sao lưu

Tạo khách và dịch vụ trước để được gợi ý khi lên lịch. Lịch lưu bản sao thông tin. Đã thu ghi nhận theo ngày hẹn. Dữ liệu tải lại khi quay lại cửa sổ hoặc bấm Đồng bộ. Nếu có thay đổi đồng thời, đóng biểu mẫu, đồng bộ và nhập lại. Tối đa 900 KB JSON mỗi chi nhánh. Sao lưu định kỳ và bảo vệ tệp JSON vì có dữ liệu cá nhân. Khôi phục thay toàn bộ dữ liệu chi nhánh đang chọn.

## Chuyển dữ liệu từ phiên bản cũ

Bản cũ lưu trên trình duyệt. Nếu chưa sao lưu, mở bản cũ từ Git e5e17f8 trên cùng origin hoặc xuất khóa moc1 trong localStorage thành JSON. Dùng Khôi phục tại chi nhánh trống. Không tự nhập dữ liệu vào tài khoản mới.

## Cấu trúc dự án

| Tệp | Chức năng |
| --- | --- |
| [public/moc.html](public/moc.html) | Giao diện và chế độ dùng thử |
| [worker.js](worker.js) | API trên Cloudflare Workers, phân quyền và lưu dữ liệu vào D1 |
| [wrangler.toml](wrangler.toml) | Cấu hình Worker và cơ sở dữ liệu |
| [test.py](test.py) | Kiểm thử đăng nhập, đồng bộ và quyền truy cập |

## Phát triển và triển khai

Chạy từ thư mục dự án với Node 22+ và `npx wrangler@4 dev --port 8790`. Mở http://localhost:8790/moc. Dữ liệu thử ở D1 cục bộ. Chạy `python test.py` với Playwright và Chromium tại /usr/bin/chromium.

Triển khai bằng `npx wrangler@4 login` và `npx wrangler@4 deploy`. Kiểm tra đúng tài khoản, Worker moc-spa và binding DB tới moc-spa-db trước khi dùng. Wrangler có thể tự tạo D1 trống trong tài khoản mới. Worker khởi tạo bảng khi API nhận yêu cầu đầu tiên.

## Lưu ý bảo mật

Bản thử nghiệm, đăng ký mở. Trước khi dùng rộng rãi cần giới hạn tần suất đăng ký, bổ sung khôi phục tài khoản và kiểm tra bảo mật.
