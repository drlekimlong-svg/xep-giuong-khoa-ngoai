# Bộ đọc chữ in tiếng Việt của Hội chẩn ung thư

## Tập huấn 3.2 với phiếu giả

[Mở trang tập huấn](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/hoi-chan/quet-chu.html?v=3.2-thu1) trong Safari hoặc Chrome. Chọn **Quét cả phiếu**, **Thử với 2 phiếu mẫu** rồi **Đọc các chỉ số**. Có thể bấm **Bỏ** một ảnh để thử với một phiếu. Chỉ dùng ca giả. Trang này không kết nối kho phiếu của khoa.

- Dùng **Chụp liên tiếp**, bấm **Chụp phiếu** cho mỗi trang và bấm **Xong**. Hoặc chọn tối đa 5 ảnh cùng lúc. Chọn ảnh ngay ngắn đủ sáng, mỗi kết quả nằm trọn một dòng cùng tên và đơn vị. Bấm **Cắt / xoay** để chỉnh bảng và tránh thông tin định danh.
- Máy đọc tuần tự bằng bộ tiếng Việt hiện có, nhận dạng tên xét nghiệm ở đầu dòng. Các đường kẻ dài, thẳng được lọc khỏi bản sao dùng để đọc. Ảnh đối chiếu giữ nguyên theo vùng bác sĩ chọn. Có thể bỏ sót dòng, nhầm đơn vị, dấu thập phân hoặc khoảng tham chiếu. Chưa đánh giá trên phiếu thực tế.
- Phóng to ảnh gốc, kiểm tra và sửa từng dòng. Chỉ tích những kết quả đã kiểm tra. Nếu trùng tên chỉ chọn một dòng. Khi ô tương ứng đã có giá trị, phần mềm giữ nguyên dữ liệu cũ. Xác nhận chung rồi bấm **Điền … chỉ số**. Bác sĩ tự chọn tình trạng và ghi ngày nếu cần. Không tự lưu hoặc gửi. Tải lại trang để xóa dữ liệu thử.
- Bản chung 3.2 dùng cùng bộ quét nhưng loại bỏ các ảnh mẫu và nút tập huấn khỏi biểu mẫu. Không thay đổi cơ sở dữ liệu. Khi sửa dòng đã chọn phải tích lại dòng đó và xác nhận chung. Dữ liệu ảnh không được lưu cùng phiếu. Xem [hướng dẫn cho bác sĩ](../chung/README.md).

Kiểm thử từ gốc dự án sau khi dựng lại trang tập huấn bằng `node hoi-chan/build.cjs --scan`.

```sh
node hoi-chan/ocr/labs.test.cjs
node hoi-chan/ocr/mobile.test.cjs
node hoi-chan/ocr/batch.test.cjs
node hoi-chan/ocr/sheet.test.cjs
```

## Quét từng ô và quét nhiều ảnh trong bản chung 3.2

Trình duyệt tải ba tệp tĩnh từ cùng nguồn qua HTTPS khi bác sĩ chọn Đọc chữ. Tệp được đối chiếu SHA-256 theo phiên bản trước khi chạy. Luồng xử lý riêng trong trình duyệt nhận ảnh PNG đã cắt, bộ nhận dạng và mô hình. Luồng kết thúc sau mỗi lần đọc. Chỉ tài nguyên chung được giữ để dùng lại. Không cần tài khoản OCR hay thay đổi bảng dữ liệu.

## Tạo lại từ mã nguồn

Ba tệp tĩnh đã đóng gói sẵn trong `v31/`. Khi cần tạo lại, cài hai gói bên dưới trong một thư mục công cụ riêng, chạy `node hoi-chan/ocr/assets.cjs THU_MUC_CONG_CU` tại gốc dự án. Dùng `node hoi-chan/chung/build.cjs` và `node hoi-chan/build.cjs --scan` để tạo bản chung và trang ca giả. Giữ tài nguyên cũ khi phát hành thư mục phiên bản mới. Không đưa tệp ảnh bệnh nhân vào kho mã.

## Thành phần phân phối kèm

- [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) 6.1.2, Apache-2.0. Tệp tesseract-core-lstm.js và tesseract-core-lstm.wasm của gói npm được giữ nguyên, đổi tên thành core.js và core.wasm. Bao gồm [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) và [Leptonica](https://github.com/DanBloomberg/leptonica).
- Mô hình [tiếng Việt của Tesseract](https://github.com/tesseract-ocr/tessdata_fast), Apache-2.0, lấy từ gói [@tesseract.js-data/vie](https://github.com/naptha/tessdata) 1.0.0, nhánh 4.0.0_best_int. Chỉ giải nén tệp vie.traineddata.gz, không sử dụng mã cài đặt từ gói.
- [Giấy phép Apache 2.0](LICENSE.txt).
