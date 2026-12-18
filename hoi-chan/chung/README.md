# Hội chẩn ung thư trên webapp dùng chung

Truy cập đường dẫn chung.html quen thuộc. Bác sĩ và quản trị viên đăng nhập bằng tài khoản cá nhân của khoa. Mở **Hội chẩn ung thư** từ thanh công cụ hoặc mở một giường có bệnh nhân rồi chọn nút cùng tên. Ứng dụng chỉ truy vấn kho hội chẩn khi người có quyền mở tính năng này.

## Quét chữ trên điện thoại

Để làm quen, mở [phiếu tập huấn 3.1](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/hoi-chan/quet-chu.html) trong Safari hoặc Chrome. Bấm **Thử với ảnh mẫu**, sau đó **Đọc chữ**. Chỉ dùng thông tin giả. Tải lại sẽ xóa các thay đổi thử.

1. Trên bản dùng chung, chọn đúng giường và người bệnh. Mở **Hội chẩn ung thư** rồi bấm **Quét chữ** ngay cạnh mục cần điền. Có thể thêm một mục kết quả khác.
2. Chọn **Mở camera**, cho phép sử dụng camera, giữ dòng chữ trong khung rồi **Chụp vùng chữ**. Hoặc dùng **Chọn ảnh**. Ưu tiên ảnh chụp trực tiếp trong ứng dụng trên thiết bị được phép sử dụng. Không chụp họ tên, mã bệnh nhân hoặc mã vạch.
3. Kéo để khoanh vùng chữ in. Nếu ảnh đã cắt gọn, chọn **Chọn cả ảnh**. Bấm **Đọc chữ**. Lần đầu cần mạng để tải bộ đọc tiếng Việt. Nếu máy chặn camera, mở trang HTTPS bằng trình duyệt chính và kiểm tra quyền camera, hoặc chọn ảnh có sẵn.
4. Đối chiếu với bản gốc trước khi xác nhận. Xem kỹ số, dấu thập phân, đơn vị, từ phủ định, bên trái và phải. Chỉ đọc chữ trên bản báo cáo, không phân tích hình ảnh y khoa. Cần đối chiếu riêng từng dòng với kết quả dạng bảng. Không dựa vào phần nhận dạng để ra quyết định chuyên môn.
5. Chọn **Chèn vào ô** hoặc **Nối vào cuối ô**. Đối chiếu lại người bệnh, ngày và đợt điều trị. Việc chèn chữ không tự đổi tình trạng xét nghiệm hay gửi phiếu. Bác sĩ tự chọn **Lưu nháp** hoặc **Gửi đăng ký**.

Ảnh được xử lý trong bộ nhớ trên thiết bị. Khi đóng hoặc rời màn hình đang quét, ứng dụng hủy lần quét. Ảnh chọn từ thư viện vẫn nằm trên điện thoại. Chữ trong ô sẽ được lưu cùng phiếu và có thể hiện khi trình chiếu. Loại bỏ thông tin định danh trước khi chèn.

## Điều kiện sử dụng

Kho phiếu chung của khoa đã được kích hoạt ngày 16/12/2026. Bác sĩ không cần chạy tệp SQL. Chỉ mở bản tập huấn riêng nếu muốn thử với dữ liệu giả.

- Trước khi dùng ca thật, xác nhận phạm vi lưu trữ dữ liệu, danh sách tài khoản bác sĩ và quản trị viên với người phụ trách bệnh viện. Tất cả tài khoản bác sĩ và quản trị viên đang hoạt động đã đổi mật khẩu được xem và cập nhật phiếu chung của khoa, kể cả nháp. Điều dưỡng, tài khoản chỉ xem và tài khoản bị khóa không truy cập kho hội chẩn.
- **Chỉ dành cho quản trị viên khi cài đặt trên dự án mới.** Chạy riêng [hoi-chan-3.sql](../../supabase/hoi-chan-3.sql) bằng quyền quản trị Supabase. Cần có các bảng staff và ward_state của bản 2.x. Không chạy lại bộ tạo tài khoản hay thiết lập sơ đồ cũ. Tập lệnh tạo kho hội chẩn rỗng, kiểm soát quyền theo hàng, danh bạ bác sĩ và nhật ký người lưu theo phiên bản.
- Nếu chưa kích hoạt, nút hội chẩn hiển thị thông báo và lối mở bản tập huấn với ca giả. Bản tập huấn dùng kho riêng, không thể chuyển các ca này lên hệ thống chung.
- Phiếu chốt ở đây là bản lưu nội bộ. Vẫn thực hiện ký, lưu hồ sơ, xử trí kịp thời và bảo mật theo quy trình của bệnh viện. Bản sao lưu của sơ đồ giường không chứa dữ liệu hội chẩn. Quản trị viên cần đưa kho mới vào kế hoạch sao lưu của đơn vị.

## Một buổi họp

1. Chọn bệnh nhân từ giường hoặc danh sách đăng ký, đối chiếu mã bệnh nhân, ngày vào khoa và mã đợt. Ghi câu hỏi, dữ kiện chính, kết quả đang chờ và nguyện vọng. Có thể lưu nháp hoặc gửi.
2. Chọn **Thiết lập buổi họp**, chọn hai tài khoản riêng cho chủ trì và thư ký. Giờ đề xuất là 07:30–09:00 thứ Hai. Có thể đổi lịch và thêm tên chuyên đề, người trình và điểm cần nhớ. Mở **Chương trình 90 phút** để kiểm tra phân bổ. Khi có chuyên đề, dành 10 phút rà việc, 55 phút cho ca bệnh, 15 phút cho chuyên đề và 10 phút chốt việc.
3. Chọn **Trình chiếu** rồi **Cửa sổ máy chiếu** nếu dùng hai màn hình. Không chia sẻ toàn bộ màn hình làm việc. Phần chiếu ẩn trường tên, phòng, giường và mã bệnh nhân. Nội dung gõ tự do vẫn hiện, cần loại thông tin định danh khi chuẩn bị.
4. Thư ký dùng **Ghi ý kiến** và lưu nháp. Chủ trì bấm **Tải lại dữ liệu** ở máy của mình, xem lại đúng ca và xác nhận. Chỉ tài khoản chủ trì đã lưu trong phiên được chốt. Sau chốt giữ nguyên phiếu. Cập nhật dữ kiện mới bằng **Hội chẩn lại**.
5. Xem **Sau họp** để theo dõi công việc. Khi cần bàn lại hoặc chưa kịp bàn, chọn ngày mới và duy trì trách nhiệm theo dõi. Ca đã ra khoa vẫn có trong **Hồ sơ**.

Mỗi lần lưu kiểm tra phiên bản toàn bộ kho. Khi có thay đổi từ máy khác, không tự ghi đè. Nếu bị từ chối hoặc mất mạng, kiểm tra phần đang nhập, quay lại danh sách rồi tải lại dữ liệu để đối chiếu. Không ghi nội dung ngoài hệ thống được bệnh viện cho phép.

## Phát triển và kiểm thử

Chạy từ gốc dự án. Cần Node.js 20 trở lên, Playwright, Chrome và @electric-sql/pglite để chạy toàn bộ bộ thử.

```sh
node hoi-chan/chung/build.cjs
node hoi-chan/build.cjs --scan
node hoi-chan/ocr/mobile.test.cjs
node hoi-chan/test.cjs
node hoi-chan/chung/database.test.cjs
node hoi-chan/chung/live.test.cjs --pglite
```

Bản chung được đóng gói trong XepGiuong_KhoaNgoai.html. Phiên tập huấn dựa trên bản lưu 2.9-thu3, độc lập với trình kết nối. Các bài kiểm thử dùng tài khoản giả, chặn kết nối ra máy chủ thật và dựng PostgreSQL tạm trong bộ nhớ.

Nếu cần quay lại bản trước khi có Quét chữ, dùng [bản lưu 3.0](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/phien-ban/v3.0-thu1/XepGiuong_KhoaNgoai.html#chung). Việc quay lại giao diện không xóa dữ liệu hội chẩn.
