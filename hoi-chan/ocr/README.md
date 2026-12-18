# Bộ đọc chữ in tiếng Việt của Hội chẩn ung thư 3.1

Trình duyệt tải ba tệp tĩnh từ cùng nguồn qua HTTPS khi bác sĩ chọn Đọc chữ. Tệp được đối chiếu SHA-256 theo phiên bản trước khi chạy. Luồng xử lý riêng trong trình duyệt nhận ảnh PNG đã cắt, bộ nhận dạng và mô hình. Luồng kết thúc sau mỗi lần đọc. Chỉ tài nguyên chung được giữ để dùng lại. Không cần tài khoản OCR hay thay đổi bảng dữ liệu.

## Tạo lại từ mã nguồn

Ba tệp tĩnh đã đóng gói sẵn trong `v31/`. Khi cần tạo lại, cài hai gói bên dưới trong một thư mục công cụ riêng, chạy `node hoi-chan/ocr/assets.cjs THU_MUC_CONG_CU` tại gốc dự án. Dùng `node hoi-chan/chung/build.cjs` và `node hoi-chan/build.cjs --scan` để tạo bản chung và trang ca giả. Giữ tài nguyên cũ khi phát hành thư mục phiên bản mới. Không đưa tệp ảnh bệnh nhân vào kho mã.

## Thành phần phân phối kèm

- [Tesseract.js-core](https://github.com/naptha/tesseract.js-core) 6.1.2, Apache-2.0. Tệp tesseract-core-lstm.js và tesseract-core-lstm.wasm của gói npm được giữ nguyên, đổi tên thành core.js và core.wasm. Bao gồm [Tesseract OCR](https://github.com/tesseract-ocr/tesseract) và [Leptonica](https://github.com/DanBloomberg/leptonica).
- Mô hình [tiếng Việt của Tesseract](https://github.com/tesseract-ocr/tessdata_fast), Apache-2.0, lấy từ gói [@tesseract.js-data/vie](https://github.com/naptha/tessdata) 1.0.0, nhánh 4.0.0_best_int. Chỉ giải nén tệp vie.traineddata.gz, không sử dụng mã cài đặt từ gói.
- [Giấy phép Apache 2.0](LICENSE.txt).
