# LaHi Skinlab

[Mở LaHi Skinlab](https://lahi-skinlab.basalt-gum.workers.dev/)

Giao diện pastel với minh họa spa và ảnh đại diện vẽ sẵn áp dụng [Apple Design](https://github.com/emilkowalski/skills/tree/main/skills/apple-design), hỗ trợ chế độ sáng, tối, giảm chuyển động và giảm độ trong suốt theo thiết bị. Trên điện thoại, kéo thanh nhỏ ở đầu bảng chi tiết xuống để đóng hoặc bấm nút đóng. Biểu tượng LaHi Skinlab có thể dùng khi thêm ứng dụng vào màn hình chính.

Trang chính quản lý lịch hẹn, liệu trình, kho mỹ phẩm và công nợ cho một spa. Chỉ đăng nhập bằng email và mật khẩu. Đường dẫn /moc quay về trang chính. API dùng mã đã đóng, dữ liệu cũ vẫn giữ riêng trong D1.

## Bắt đầu

1. Đăng nhập bằng tài khoản quản trị. Trong **Cài đặt**, lưu tên spa, thông tin chuyển khoản và các gói dịch vụ.
2. Vào **Mỹ phẩm → Thêm mỹ phẩm** để nhập lượng tồn ban đầu, định mức mỗi lượt và ngưỡng báo sắp hết.
3. Trong **Lịch hẹn → Tuần**, chọn ngày và ô giờ để mở biểu mẫu đã điền sẵn thời gian. Nhập khách hàng, dịch vụ và số tiền đã trả. Hệ thống cảnh báo khi hai lịch đang hoạt động trùng thời gian.
4. Mở lịch của khách, chọn **Hoàn thành buổi**, ghi số lượt mỹ phẩm đã dùng rồi xác nhận trừ kho hoặc bỏ qua. Có thể hẹn buổi tiếp theo ngay hoặc đặt sau trong **Liệu trình**. **Tin nhắn** tạo nội dung để bạn tự gửi. Nhắc lịch trong 8 giờ tới chỉ hiện khi mở trang.
5. **Doanh thu** nhóm giá trị gói, tiền đã trả và nợ theo tháng hẹn ban đầu. Số lũy kế theo gói có thể khác số tiền thực thu từng ngày.

## Tài khoản nhân viên

- Vào **Cài đặt → Tạo tài khoản**, nhập email nhân viên, chọn mật khẩu tạm được tạo sẵn hoặc tự nhập từ 8 đến 128 ký tự. Sao chép mật khẩu trước khi bấm **Tạo tài khoản** và gửi riêng cho nhân viên.
- Nhân viên phải đổi mật khẩu tạm trước khi xem sổ. Các tài khoản dùng chung dữ liệu khách, lịch, công nợ, doanh thu và kho. Nhân viên có thể thêm, sửa và xóa hồ sơ, thao tác kho và ghi nhận thanh toán. Chỉ cấp tài khoản cho người được phép truy cập các dữ liệu này.
- Admin quản lý tài khoản, thông tin spa và danh mục dịch vụ. Trong **Cài đặt → Tài khoản nhân viên**, chọn **Đặt lại mật khẩu** hoặc **Khóa** để vô hiệu hóa các phiên cũ. Nhân viên bị khóa cần được mở khóa trước khi đăng nhập lại.
- Mỗi người tự đổi mật khẩu của mình trong **Cài đặt → Đổi mật khẩu** bằng mật khẩu hiện tại. Các phiên khác hết hiệu lực ngay. Tệp sao lưu sổ spa không chứa tài khoản hay mật khẩu.

## Đặt lịch mới

Chọn một hoặc nhiều thẻ dịch vụ. Bấm lại để bỏ chọn. Mở phần chỉnh sửa bên cạnh từng dịch vụ để sửa giá, số buổi hoặc tên. Có thể thêm dịch vụ ngoài danh mục. Tiền đã thu được phân bổ theo thứ tự chọn, tối đa bằng giá mỗi gói. Khi xác nhận, mỗi dịch vụ được lưu thành một lịch cùng giờ, có số buổi, thanh toán, lịch sử và thao tác đổi lịch riêng.

## Lịch tuần

Tuần bắt đầu từ thứ Hai. Máy tính hiển thị bảy cột, điện thoại hiển thị bảy ngày và các giờ của ngày đang chọn. Chạm vào một lịch đã đặt để xem hồ sơ. Chọn **Tháng** để xem cả tháng.

Kéo trên cột ngày từ giờ bắt đầu đến giờ kết thúc theo nấc 15 phút. Trên điện thoại, chọn ngày, nhấn giữ ô trống khoảng 0,3 giây rồi kéo. Để hẹn từ 05:15 đến 05:45, chọn **Xem 24 giờ** trước khi kéo. Thả để mở biểu mẫu, kiểm tra thông tin rồi xác nhận. Nút **Chọn trên lịch tuần** cũng dùng được khi sửa hoặc hẹn buổi sau.

Bấm một ô để đặt nhanh 60 phút. Chỉnh giờ bắt đầu hoặc kết thúc chính xác đến phút trong biểu mẫu. Lịch cũ thiếu thời lượng được hiển thị với 60 phút, tối đa đến nửa đêm. Giờ kết thúc 00:00 là cuối ngày đang chọn. Các dịch vụ đặt cùng lúc dùng chung khoảng giờ ban đầu. Từng buổi lưu thời lượng riêng sau khi hoàn thành.

## Tổng quan

- Sau khi đăng nhập, chọn một lịch trong ngày để xem hồ sơ. Bạn có thể gõ tên khách, số điện thoại hoặc dịch vụ vào ô tìm kiếm. Các hình đại diện là minh họa, có thể trùng nhau.
- Chọn **Khách quay lại** để xem những hồ sơ có cùng số điện thoại đã hoàn thành ít nhất hai buổi, kể cả ở các gói khác nhau. Tỷ lệ tính trên số điện thoại đã hoàn thành ít nhất một buổi. Khi chưa có buổi nào, ứng dụng hiển thị dấu gạch ngang.
- Chọn kỳ 3, 6 hoặc 12 tháng trên biểu đồ **Doanh thu** rồi chạm vào một điểm để xem số tiền đã thu theo tháng hẹn đầu tiên của gói. Mục **Khách hàng gần đây** hiển thị tối đa bốn khách có buổi đã hoàn thành trên lịch.

## Xem số lượt mỹ phẩm

- Với chai serum còn 100 ml và định mức 2,5 ml mỗi lượt, kho hiển thị 40 lượt. Hệ thống làm tròn xuống theo số lần dùng đủ định mức. Nếu đã biết số lượt, chọn đơn vị **lượt**.
- Trong **Lịch hẹn**, chọn ngày có dấu giọt nước để xem lượng đã dùng ngày đó và số lượt hiện còn. Các buổi hoàn thành từ phiên bản này vẫn hiện trên lịch sau khi đặt buổi kế tiếp.
- Trong **Mỹ phẩm**, dùng **Nhập kho** khi có hàng mới. Chọn **Sử dụng** để ghi lượt dùng ngoài lịch hẹn. Tránh ghi lại lượt đã trừ khi hoàn thành buổi. Chọn sản phẩm để xem lịch sử hoặc kiểm kê thực tế.
- Số bên cạnh mục **Mỹ phẩm** cho biết có bao nhiêu sản phẩm sắp hết hoặc đã hết lượt. Có thể đổi ngưỡng cảnh báo riêng cho từng sản phẩm.

## Sao lưu và khôi phục

Trong **Cài đặt**, chọn **Tải bản sao** và cất tệp JSON ở nơi riêng tư. Hãy sao lưu trước khi **Khôi phục** vì dữ liệu từ tệp sẽ thay thế sổ hiện tại. Khi nhập bản cũ chưa có trường `inventory`, kho hiện tại được giữ lại.

## Vận hành

Worker chính `lahi-skinlab` dùng lại D1 `moc-spa-db`. Địa chỉ cũ chuyển hướng sang địa chỉ mới, giữ nguyên đường dẫn (kể cả `/moc`). Người dùng đăng nhập lại một lần vì phiên gắn với tên miền. Worker chuyển hướng trong [redirect/](redirect/) triển khai riêng bằng `npx wrangler@4 deploy --config redirect/wrangler.toml`, không có quyền truy cập D1 hay mật khẩu quản trị.

Worker secret `ADMIN_PASSWORD` chỉ dùng cho tài khoản admin trước lần đổi mật khẩu đầu tiên. Sau đó, D1 lưu bộ xác minh mật khẩu riêng của mỗi người trong `spa_accounts`. Phiên đăng nhập lưu trong `spa_sessions`. Thay đổi secret sẽ không ghi đè mật khẩu đã đổi. Đừng đưa mật khẩu hoặc bản sao lưu vào Git. Phiên quản trị hết hạn sau 12 giờ. Bảng `spa_book` trong D1 lưu tối đa 900 KB cho sổ này. Bấm Đồng bộ để tải lại thay đổi từ thiết bị khác. Khi có xung đột, tải lại trước khi sửa.

Để kiểm thử trên D1 cục bộ mới, đặt `ADMIN_PASSWORD` trong `.dev.vars` với mật khẩu thử riêng, chạy `npx wrangler@4 dev --local --port 8795` rồi `python test_stock.py && python test_admin.py && python test_ui.py && python test_home.py && python test_week.py && python test_drag.py && python test.py && python test_accounts.py` với Playwright và Chromium. Chỉ dùng với dữ liệu trống. Bài kiểm thử tài khoản tạo nhân viên thử, khóa tài khoản này, đổi và khôi phục mật khẩu admin thử.
