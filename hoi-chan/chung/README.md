# Hội chẩn ung thư trên webapp dùng chung

Truy cập đường dẫn chung.html quen thuộc. Bác sĩ và quản trị viên đăng nhập bằng tài khoản cá nhân của khoa. Mở **Hội chẩn ung thư** từ thanh công cụ hoặc mở một giường có bệnh nhân rồi chọn nút cùng tên. Ứng dụng chỉ truy vấn kho hội chẩn khi người có quyền mở tính năng này.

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
node hoi-chan/build.cjs
node hoi-chan/test.cjs
node hoi-chan/chung/database.test.cjs
node hoi-chan/chung/live.test.cjs --pglite
```

Bản chung được đóng gói trong XepGiuong_KhoaNgoai.html. Phiên tập huấn dựa trên bản lưu 2.9-thu3, độc lập với trình kết nối. Các bài kiểm thử dùng tài khoản giả, chặn kết nối ra máy chủ thật và dựng PostgreSQL tạm trong bộ nhớ.

Muốn quay lại giao diện trước khi nâng cấp, có thể dùng bản lưu phien-ban/v2.9-thu3/XepGiuong_KhoaNgoai.html#chung. Việc quay lại giao diện không xóa dữ liệu hội chẩn. Không xóa bảng khi cần ngừng chức năng.
