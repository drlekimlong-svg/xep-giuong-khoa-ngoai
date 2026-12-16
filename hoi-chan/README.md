# Hội chẩn ung thư Khoa Ngoại An Bình 3.0

**Bản tập huấn ngoại tuyến, chỉ dùng dữ liệu giả.** Tải [HoiChan-UngThu-3.0.html](./HoiChan-UngThu-3.0.html) và mở tệp đã tải bằng Chrome hoặc Edge trên máy tính. Nút tải tệp gốc trên GitHub nằm ở góc trên của khung mã. Không cần cài đặt, tài khoản hoặc máy chủ.

Để sử dụng hội chẩn trong ứng dụng xếp giường với tài khoản bác sĩ, xem [hướng dẫn bản dùng chung](chung/README.md).

## Tập một buổi sáng thứ Hai

1. Vào **Sơ đồ giường**, chọn **P.617, giường 1** trên bộ mẫu ban đầu. Bấm **Hội chẩn ung thư**, chọn lý do, ghi câu hỏi và gửi. Phiếu nháp có trong **Hồ sơ**. Cũng có thể vào **Đăng ký ca** và tìm tên hoặc mã mẫu.
2. Trong **Buổi họp**, chọn tuần và nhóm bệnh. Dùng mũi tên trên từng ca để đổi thứ tự khi đang xem tất cả nhóm. Ba ca có sẵn minh họa một ca bàn lại, một ca chờ phim và một ca sẵn sàng.
3. **Thiết lập buổi họp** cho phép chọn chủ trì, thư ký, đổi ngày hoặc nhập chuyên đề. Mặc định họp 07:30–09:00. Mở **Chương trình 90 phút** để xem các mốc dự kiến. Khi bỏ trống tên chuyên đề, phần thời gian đó được dành cho hội chẩn.
4. Chọn **Trình chiếu**, dùng phím mũi tên để chuyển ca và Esc để quay lại. Nếu có màn hình thứ hai, mở **Cửa sổ máy chiếu**, đưa cửa sổ mới sang màn hình đó. Tên và mã bệnh nhân trong phần hành chính được ẩn trên màn hình chiếu. Nội dung tự gõ vẫn hiện nguyên văn.
5. Dùng **Ghi ý kiến** để thử ba tình huống đã thống nhất, cần hội chẩn lại hoặc chưa kịp bàn. Có thể thêm việc, người nhận và hạn. Thử lưu nháp rồi mở lại, xem trước và mô phỏng xác nhận. Phiếu chốt khóa nội dung. Nếu có ngày hẹn, mở phiếu tiếp theo và cập nhật dữ kiện mới.
6. Vào **Sau họp** để đánh dấu việc đã làm. **Hồ sơ** bao gồm lịch sử và người bệnh mẫu đã ra khoa. **Đặt lại bản mẫu** sẽ xóa riêng dữ liệu thử của bản 3.0 trên trình duyệt đang dùng và khôi phục các ca ban đầu.

## Phạm vi lưu và cách ly

- Một máy, một cửa sổ điều khiển. Chỉ lưu trong trình duyệt hiện tại. Đổi đường dẫn tệp hoặc trình duyệt có thể làm xuất hiện bộ mẫu mới. Cửa sổ máy chiếu chỉ dùng để xem.
- Không nhập dữ liệu thật. Không đăng nhập, đồng bộ, ký số hay gửi thông tin vào hồ sơ bệnh án. Chức danh và bước xác nhận chỉ để tập. Xử lý ca thật theo quy trình của bệnh viện.
- Trang tập huấn sử dụng các khóa riêng dưới tiền tố `anbinh.hc3.sandbox.`, chỉ khởi động ở chế độ mẫu, chặn kết nối mạng bằng CSP, bỏ chức năng kết nối máy chủ, đọc danh sách bệnh nhân từ tệp và kiểm tra cập nhật.
- Tệp tập huấn chạy độc lập. Không có chức năng chuyển phiếu tập huấn vào kho hội chẩn của khoa.

## Tạo và kiểm tra bản HTML

Chạy từ thư mục gốc của dự án bằng Node.js 20 trở lên.

```sh
node hoi-chan/build.cjs
node hoi-chan/test.cjs
```

Lệnh tạo tệp chỉ dùng các mô-đun có sẵn trong Node.js. Lệnh kiểm thử cần Playwright và Chrome. Có thể chọn Edge qua biến môi trường TEST_BROWSER=msedge. Kịch bản cố định ngày mẫu, kiểm tra liên kết qua năm mới, phiếu nháp, chốt, dời lịch, lịch sử và theo dõi công việc.

Mã nguồn đóng gói được phát triển trên bản xếp giường 2.9-thu3. Khi tệp gốc thay đổi, kiểm tra lại các điểm ghép trong build.cjs và chạy lại kịch bản trước khi phân phối bản tập huấn. Không sửa trực tiếp tệp HTML đã sinh.
