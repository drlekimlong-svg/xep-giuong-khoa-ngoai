# Hội chẩn ung thư trên webapp dùng chung

Truy cập đường dẫn chung.html quen thuộc. Bác sĩ và quản trị viên đăng nhập bằng tài khoản cá nhân của khoa. Mở **Hội chẩn ung thư** từ thanh công cụ hoặc mở một giường có bệnh nhân rồi chọn nút cùng tên. Ứng dụng chỉ truy vấn kho hội chẩn khi người có quyền mở tính năng này.

## Quét cả phiếu xét nghiệm

1. Chọn đúng người bệnh, mở **Hội chẩn ung thư** và chọn nhóm bệnh. Bấm **Quét cả phiếu** bên dưới các ô ngày họp, bác sĩ và nhóm bệnh. Khi cần làm quen, dùng [trang tập huấn](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/hoi-chan/quet-chu.html) với ca giả. Nút **Thử với 2 phiếu mẫu** chỉ có trong trang tập huấn.
2. Chọn **Chụp liên tiếp**, bấm **Chụp phiếu** cho từng trang rồi **Xong** hoặc bấm **Chọn nhiều ảnh**. Mỗi lượt tối đa 5 ảnh của cùng người bệnh, đợt điều trị và ngày lấy mẫu. Ảnh có họ tên vẫn dùng được: app chỉ nhắc, không chặn. Dùng **Cắt / xoay** và **Bỏ** để chỉ giữ bảng cần đọc.
3. Bấm **Đọc các chỉ số**. So từng kết quả với bản gốc, đặc biệt số, dấu phẩy, đơn vị, dấu so sánh và cột tham chiếu. Máy có thể đọc 7,8 thành 78. Dòng nghi mất dấu phẩy có lời nhắc màu đỏ. Phiếu ghi mã BN hoặc họ tên khác người đang mở, các ảnh khác ngày lấy mẫu, phiếu nước tiểu hoặc dịch cũng được nhắc. Sửa nếu cần và tích riêng từng dòng đã kiểm tra. Bỏ qua dòng chưa chắc. Kiểm tra các dòng bị sót. Mỗi chỉ số chỉ chọn một kết quả.
4. Tích xác nhận chung, bấm **Điền … chỉ số**. Khi sửa một dòng đã duyệt, cần tích lại dòng đó và xác nhận chung. Giữ nguyên ô đã có kết quả hoặc không áp dụng. Riêng kết quả mang từ lần hội chẩn trước thì số mới được thay vào, số cũ ghi bên cạnh. Không tự cập nhật tình trạng, ngày hoặc lưu phiếu. Tự ghi ngày lấy mẫu nếu cần và kiểm tra lại các mục đang chờ.
5. Đối chiếu và xác nhận lại người bệnh cùng đợt điều trị trước khi lưu nháp hoặc gửi. Chỉ chữ đã điền vào biểu mẫu được lưu cùng phiếu. Khi trình chiếu, các kết quả này có thể hiện trên màn hình.

## Quét chữ vào từng ô trên điện thoại

1. Trên bản dùng chung, chọn đúng giường và người bệnh. Mở **Hội chẩn ung thư** rồi bấm **Quét chữ** ngay cạnh mục cần điền. Có thể thêm một mục kết quả khác.
2. Chọn **Mở camera**, cho phép sử dụng camera, giữ dòng chữ trong khung rồi **Chụp vùng chữ**. Hoặc dùng **Chọn ảnh**. Ưu tiên ảnh chụp trực tiếp trong ứng dụng trên thiết bị được phép sử dụng.
3. Kéo để khoanh vùng chữ in. Nếu ảnh đã cắt gọn, chọn **Chọn cả ảnh**. Bấm **Đọc chữ**. Lần đầu cần mạng để tải bộ đọc tiếng Việt. Nếu máy chặn camera, mở trang HTTPS bằng trình duyệt chính và kiểm tra quyền camera, hoặc chọn ảnh có sẵn.
4. Đối chiếu với bản gốc trước khi xác nhận. Xem kỹ số, dấu thập phân, đơn vị, từ phủ định, bên trái và phải. Chỉ đọc chữ trên bản báo cáo, không phân tích hình ảnh y khoa. Cần đối chiếu riêng từng dòng với kết quả dạng bảng. Không dựa vào phần nhận dạng để ra quyết định chuyên môn.
5. Chọn **Chèn vào ô** hoặc **Nối vào cuối ô**. Đối chiếu lại người bệnh, ngày và đợt điều trị. Việc chèn chữ không tự đổi tình trạng xét nghiệm hay gửi phiếu. Bác sĩ tự chọn **Lưu nháp** hoặc **Gửi đăng ký**.

Ảnh được xử lý trong bộ nhớ trên thiết bị. Khi đóng hoặc rời màn hình đang quét, ứng dụng hủy lần quét. Ảnh chọn từ thư viện vẫn nằm trên điện thoại. Chữ trong ô sẽ được lưu cùng phiếu và có thể hiện khi trình chiếu. Chữ vừa đọc có họ tên hoặc mã BN thì app nhắc, bác sĩ xóa hoặc cứ điền.

## Điều kiện sử dụng

Kho phiếu chung của khoa đã được kích hoạt ngày 16/12/2026. Bác sĩ không cần chạy tệp SQL. Chỉ mở bản tập huấn riêng nếu muốn thử với dữ liệu giả.

- Trước khi dùng ca thật, xác nhận phạm vi lưu trữ dữ liệu, danh sách tài khoản bác sĩ và quản trị viên với người phụ trách bệnh viện. Tất cả tài khoản bác sĩ và quản trị viên đang hoạt động đã đổi mật khẩu được xem và cập nhật phiếu chung của khoa, kể cả nháp. Điều dưỡng, tài khoản chỉ xem và tài khoản bị khóa không truy cập kho hội chẩn.
- **Chỉ dành cho quản trị viên khi cài đặt trên dự án mới.** Chạy riêng [hoi-chan-3.sql](../../supabase/hoi-chan-3.sql) bằng quyền quản trị Supabase. Cần có các bảng staff và ward_state của bản 2.x. Không chạy lại bộ tạo tài khoản hay thiết lập sơ đồ cũ. Tập lệnh tạo kho hội chẩn rỗng, kiểm soát quyền theo hàng, danh bạ bác sĩ và nhật ký người lưu theo phiên bản.
- Nếu chưa kích hoạt, nút hội chẩn hiển thị thông báo và lối mở bản tập huấn với ca giả. Bản tập huấn dùng kho riêng, không thể chuyển các ca này lên hệ thống chung.
- Phiếu chốt ở đây là bản lưu nội bộ. Vẫn thực hiện ký, lưu hồ sơ, xử trí kịp thời và bảo mật theo quy trình của bệnh viện. Bản sao lưu của sơ đồ giường không chứa dữ liệu hội chẩn. Từ bản 3.4, máy chủ tự giữ một bản hội chẩn trước lần lưu đầu tiên của mỗi ngày, trong 60 ngày. Cách khôi phục nằm ở cuối tệp SQL, chỉ chủ dự án Supabase làm được.

## Người bệnh ngoài khoa

Người bệnh ở phòng khám hoặc khoa khác không có trên sơ đồ giường. Bấm **Đăng ký ca**, chọn **Người bệnh ngoài khoa**, chọn nơi gửi, nhập họ tên, năm sinh, giới và mã BN nếu có. Phần còn lại giống phiếu thường. Nếu người đó đang nằm tại khoa hoặc đã có phiếu cũ, app hiện nút mở đúng hồ sơ. Khi người bệnh vào khoa sau này, cùng mã BN và họ tên thì phiếu cũ tự nối vào hồ sơ giường. Phiếu không có mã thì lúc bấm giường app hỏi có phải người đó không. Gõ nhầm mã của người khác thì app hỏi lại trước khi lưu. Danh sách khoa lấy từ mục 4 trong Cài đặt của sơ đồ giường.

## Một buổi họp

1. Chọn bệnh nhân từ giường hoặc danh sách đăng ký, đối chiếu mã bệnh nhân, ngày vào khoa và mã đợt. Ghi câu hỏi, dữ kiện chính, kết quả đang chờ và nguyện vọng. Có thể lưu nháp hoặc gửi.
2. Chọn **Thiết lập buổi họp**, chọn hai tài khoản riêng cho chủ trì và thư ký. Giờ đề xuất là 07:30–09:00 thứ Hai. Có thể đổi lịch và thêm tên chuyên đề, người trình và điểm cần nhớ. Mở **Chương trình 90 phút** để kiểm tra phân bổ. Khi có chuyên đề, dành 10 phút rà việc, 55 phút cho ca bệnh, 15 phút cho chuyên đề và 10 phút chốt việc.
3. Chọn **Trình chiếu** rồi **Cửa sổ máy chiếu** nếu dùng hai màn hình. Không chia sẻ toàn bộ màn hình làm việc. Phần chiếu ẩn trường tên, phòng, giường và mã bệnh nhân. Nội dung gõ tự do vẫn hiện, cần loại thông tin định danh khi chuẩn bị.
4. Thư ký dùng **Ghi ý kiến** và lưu nháp. Chủ trì bấm **Tải lại dữ liệu** ở máy của mình, xem lại đúng ca và xác nhận. Chỉ tài khoản chủ trì đã lưu trong phiên được chốt. Sau chốt giữ nguyên phiếu. Cập nhật dữ kiện mới bằng **Hội chẩn lại**.
5. Xem **Sau họp** để theo dõi công việc. Khi cần bàn lại hoặc chưa kịp bàn, chọn ngày mới và duy trì trách nhiệm theo dõi. Ca đã ra khoa vẫn có trong **Hồ sơ**.

Phiếu chưa chốt mà không trình nữa thì bấm **Rút về nháp** và ghi lý do. Phiếu nằm ở mục Hồ sơ, sửa rồi gửi lại được.

Hai máy cùng lưu thì app ghép: mỗi người sửa một mục thì giữ cả hai, cùng sửa một mục thì app cho xem nội dung kia và hỏi. Chốt kết luận không ghép: ý kiến vừa bị máy khác sửa thì phải lưu nháp, xem lại rồi mới chốt. Nếu bị từ chối hoặc mất mạng, chữ vẫn ở trên màn hình, bấm lưu lại khi có mạng. Không ghi nội dung ngoài hệ thống được bệnh viện cho phép.

## Phát triển và kiểm thử

Chạy từ gốc dự án. Cần Node.js 20 trở lên, Playwright, Chrome và @electric-sql/pglite để chạy toàn bộ bộ thử.

```sh
node hoi-chan/chung/build.cjs
node hoi-chan/build.cjs --scan
node hoi-chan/ocr/mobile.test.cjs
node hoi-chan/ocr/labs.test.cjs
node hoi-chan/ocr/batch.test.cjs
node hoi-chan/ocr/sheet.test.cjs
node hoi-chan/test.cjs
node hoi-chan/chung/database.test.cjs
node hoi-chan/chung/live.test.cjs --pglite
node hoi-chan/chung/tinh-huong.test.cjs
```

Bản chung được đóng gói trong XepGiuong_KhoaNgoai.html. Phiên tập huấn dựa trên bản lưu 2.9-thu3, độc lập với trình kết nối. Các bài kiểm thử dùng tài khoản giả, chặn kết nối ra máy chủ thật và dựng PostgreSQL tạm trong bộ nhớ.

Nếu cần quay lại bản trước khi có Quét chữ, dùng [bản lưu 3.0](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/phien-ban/v3.0-thu1/XepGiuong_KhoaNgoai.html#chung). Việc quay lại giao diện không xóa dữ liệu hội chẩn.
