# LaHi Skinlab

[Mở LaHi Skinlab](https://lahi-skinlab.basalt-gum.workers.dev/)

Giao diện pastel với minh họa spa và ảnh đại diện vẽ sẵn áp dụng [Apple Design](https://github.com/emilkowalski/skills/tree/main/skills/apple-design), hỗ trợ chế độ sáng, tối, giảm chuyển động và giảm độ trong suốt theo thiết bị. Trên điện thoại, kéo thanh nhỏ ở đầu bảng chi tiết xuống để đóng hoặc bấm nút đóng. Biểu tượng LaHi Skinlab có thể dùng khi thêm ứng dụng vào màn hình chính.

Trang chính quản lý lịch hẹn, liệu trình, kho mỹ phẩm và công nợ cho một spa. Trang Mộc cũ ở `/moc` có dữ liệu và đăng nhập riêng.

## Bắt đầu

1. Đăng nhập bằng tài khoản quản trị. Trong **Cài đặt**, lưu tên spa, thông tin chuyển khoản và các gói dịch vụ.
2. Vào **Mỹ phẩm → Thêm mỹ phẩm** để nhập lượng tồn ban đầu, định mức mỗi lượt và ngưỡng báo sắp hết.
3. Chọn một ngày trong **Lịch hẹn**, bấm **Đặt lịch**, nhập khách hàng, giờ hẹn và số tiền đã trả. Hệ thống cảnh báo khi hai lịch đang hoạt động cách nhau dưới 60 phút.
4. Mở lịch của khách, chọn **Hoàn thành buổi**, ghi số lượt mỹ phẩm đã dùng rồi xác nhận trừ kho hoặc bỏ qua. Có thể hẹn buổi tiếp theo ngay hoặc đặt sau trong **Liệu trình**. **Tin nhắn** tạo nội dung để bạn tự gửi. Nhắc lịch trong 8 giờ tới chỉ hiện khi mở trang.
5. **Doanh thu** nhóm giá trị gói, tiền đã trả và nợ theo tháng hẹn ban đầu. Số lũy kế theo gói có thể khác số tiền thực thu từng ngày.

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

Cấu hình Worker secret `ADMIN_PASSWORD` trên Cloudflare. Đừng đưa mật khẩu hoặc bản sao lưu vào Git. Phiên quản trị hết hạn sau 12 giờ. Bảng `spa_book` trong D1 lưu tối đa 900 KB cho sổ này. Bấm Đồng bộ để tải lại thay đổi từ thiết bị khác. Khi có xung đột, tải lại trước khi sửa.

Để kiểm thử trên D1 cục bộ mới, đặt `ADMIN_PASSWORD` trong `.dev.vars` với mật khẩu thử riêng, chạy `npx wrangler@4 dev --local --port 8795` rồi `python test_stock.py && python test_admin.py && python test_ui.py && python test_home.py` với Playwright và Chromium. Bài kiểm thử tạo và xóa hồ sơ thử, chỉ dùng với dữ liệu trống.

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

Triển khai bằng `npx wrangler@4 login` và `npx wrangler@4 deploy`. Kiểm tra đúng tài khoản, Worker lahi-skinlab và binding DB tới moc-spa-db trước khi dùng. Wrangler có thể tự tạo D1 trống trong tài khoản mới. Worker khởi tạo bảng khi API nhận yêu cầu đầu tiên.

## Lưu ý bảo mật

Bản thử nghiệm, đăng ký mở. Trước khi dùng rộng rãi cần giới hạn tần suất đăng ký, bổ sung khôi phục tài khoản và kiểm tra bảo mật.
