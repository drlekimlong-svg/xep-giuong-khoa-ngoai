# Lịch sử phiên bản – App xếp giường khoa Ngoại

Mỗi phiên bản phát hành được lưu ở ba nơi:

- **Bản sao nguyên vẹn** trong thư mục `phien-ban/<số phiên bản>/` – đây là file đem đi dùng.
- **Nhãn git** cùng tên (ví dụ `v1.0`) – xem lại hoặc lấy lại mã nguồn đúng thời điểm đó.
- **Một mục trong file này** – ghi phiên bản có gì, dùng ở đâu, còn hạn chế gì.

Số phiên bản hiện ở góc dưới màn hình app và trong file sao lưu. Phiên bản `1.x` là bản một máy, không cần mạng. Phiên bản `2.x` là bản dùng chung nhiều máy qua Supabase.

File `XepGiuong_KhoaNgoai.html` ở thư mục gốc là bản đang phát triển, có thể mới hơn mọi bản đã phát hành.

**Địa chỉ trên web** (cập nhật 13/10/2026):

| Địa chỉ | Là gì |
|---|---|
| https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/ | Bản mới nhất, chạy kiểu xem thử với dữ liệu mẫu |
| https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/chung.html | Bản mới nhất, dùng chung nhiều máy: đăng nhập, nối Supabase |
| https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/v1/ | Bản cũ 1.0: một máy, không đăng nhập, không nối Supabase |

Mọi bản đã phát hành đều mở được trên web theo dạng `…/phien-ban/<số phiên bản>/XepGiuong_KhoaNgoai.html`.
Các địa chỉ này cùng một trang web nên trên cùng một máy, bản một máy và bản 1.0 dùng chung dữ liệu lưu trong trình duyệt.

---

## 3.4-thu1 — 25/12/2026 — Hội chẩn người bệnh ngoài khoa, sửa 14 lỗi

- **File:** `phien-ban/v3.4-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v3.4-thu1`. Số 3.3 chỉ là tên trang tập huấn đại tràng, không có bản app 3.3.
- **Bối cảnh:** bác sĩ yêu cầu ngày 25/12/2026 sau đợt kiểm tra bản 3.2-thu1: sửa 14 lỗi; ảnh có tên người bệnh thì chỉ nhắc, vẫn làm tiếp được; hội chẩn được cả người bệnh ở phòng khám, khoa khác.
- **Máy chủ:** phải chạy lại `supabase/hoi-chan-3.sql` **trước khi** đưa bản này lên web. Bản web 3.2 vẫn chạy được với SQL mới. Chạy lại không mất phiếu cũ.

**Mới:**

1. **Người bệnh ngoài khoa:** Đăng ký ca → "Người bệnh ngoài khoa", chọn nơi gửi, gõ họ tên, năm sinh, giới, mã BN nếu có. Không cần giường. Hẹn lại, chốt, trình chiếu như người bệnh trong khoa. Khi vào khoa, cùng mã BN và họ tên thì tự nối phiếu cũ, chưa có mã thì app hỏi.
2. **Quét phiếu chỉ nhắc, không chặn:** ảnh có tên, mã khác, ngày khác hoặc loại mẫu là dịch, nước tiểu thì hiện dòng nhắc, bác sĩ vẫn điền được. Đầu bảng ghi rõ đang nhập cho ai. Số nghi mất dấu phẩy được nhắc ngay ở dòng đó.

**Sửa:**

3. Hai máy cùng lưu thì ghép phần không trùng; trùng thì hỏi, chữ đang gõ không mất. Mất mạng đúng lúc lưu rồi bấm lại không sinh phiếu thứ hai.
4. Điều dưỡng sửa tên, gắn mã, đổi ngày vào khoa thì phiếu vẫn theo đúng người. Tuổi, giới, giường luôn lấy từ sơ đồ.
5. Đổi nhóm bệnh không xóa kết quả đã nhập. "Chưa kịp bàn" không xóa ý kiến đã ghi.
6. Rời trang, quay lại, đăng xuất khi còn chữ chưa lưu thì hỏi trước. Máy chủ đăng nhập lỗi tạm thì không bị đuổi ra. Đăng xuất chỉ ở máy đang dùng.
7. Kho hội chẩn có bản lưu mỗi ngày, giữ 60 ngày.
8. App mở vào buổi gần nhất có lịch hoặc có ca, không mặc định thứ Hai nếu đã có buổi khác; nhắc ca của buổi trước chưa chốt; dời hoặc gộp được cả buổi.
9. "Hội chẩn lại" ghi rõ kết quả cũ là của ngày nào, quét số mới ghi đè được.
10. Nối các lần hội chẩn của cùng người bệnh qua nhiều đợt nằm viện.
11. Danh sách trình ca ghi "Đang đi mổ", "Đã mổ", "Đã ra khoa", "Đã tử vong".
12. Mã BN gắn nhầm rồi được trả lại cho người khác thì phiếu vẫn ở với đúng người đã đăng ký. Đổi tên tài khoản chủ trì, thư ký giữa buổi vẫn chốt được các ca còn lại.
13. Hai thẻ cùng trình duyệt, hai tài khoản: đăng nhập, hết phiên hay đăng xuất ở thẻ này không đóng phiếu đang gõ ở thẻ kia.
14. Nút "Rút về nháp" có ghi lý do. Lời báo của máy chủ hiện nguyên câu.

**Đã thử:** 8 bộ kiểm thử, trong đó 31 tình huống nhiều máy cùng làm chạy với SQL thật trên cơ sở dữ liệu tạm, tên giả. Soát chéo độc lập hai lượt, các lỗi tìm ra trong phần hội chẩn đã sửa.

**Hạn chế, chưa thử:**

- Chưa thử trên iPhone, iPad, máy Windows 7 ở quầy khoa, phiếu xét nghiệm thật của bệnh viện.
- Lời nhắc mất dấu phẩy không bắt được mọi số đọc sai, vẫn phải so từng dòng với phiếu.
- Chưa có buổi nào được lên lịch thì app điền thứ Hai.
- Sơ đồ giường: mạng rớt đúng lúc lưu thì app báo "CHƯA được lưu" dù máy chủ đã nhận. Lỗi có từ trước, để bản sau.
- Thẻ còn mở bản 3.2 vẫn có thể làm mất ý kiến khi chọn "Chưa kịp bàn": sau khi đưa bản mới lên, mọi người bấm Tải lại.

## 3.2-thu1 — 22/12/2026 — Quét cả phiếu xét nghiệm trong bản dùng chung

- Thêm **Quét cả phiếu** dưới phần chọn ngày, bác sĩ và nhóm bệnh. Chụp liên tiếp hoặc chọn tối đa 5 ảnh, cắt, xoay, bỏ ảnh và đọc từng bảng trên thiết bị.
- Bác sĩ so từng dòng với bản gốc và tích từng chỉ số. Không tích sẵn. Khi sửa số hoặc đơn vị, phải duyệt lại dòng đã sửa và xác nhận chung trước khi điền.
- Giữ nguyên ô đã có dữ liệu và tình trạng từng mục. Chỉ điền các dòng đã duyệt. Bác sĩ đối chiếu lại đúng đợt điều trị trước khi lưu hoặc gửi. Máy có thể bỏ sót dòng, nhầm cột tham chiếu hoặc mất dấu thập phân.
- Giữ nút quét từng ô, quyền truy cập, sơ đồ giường và cấu trúc dữ liệu. Ảnh và bản đọc thô không được chuyển vào hồ sơ. Ảnh mẫu chỉ có trong trang tập huấn.
- [Bản lưu 3.2](phien-ban/v3.2-thu1/XepGiuong_KhoaNgoai.html#chung) tiếp tục sử dụng các tệp tĩnh `hoi-chan/ocr/v31/` qua HTTPS.

## 3.1-thu1 — 18/12/2026 — Quét chữ trong phiếu đăng ký hội chẩn

- Trên bản dùng chung, chọn Quét chữ bên cạnh từng kết quả để mở camera sau hoặc chọn ảnh. Có thể khoanh vùng, xoay ảnh, phóng to khi đối chiếu và sửa chữ trước khi chèn.
- Tải bộ OCR từ chính trang web khi cần. Chỉ xử lý ảnh trên thiết bị, hủy ảnh khi đóng. Khi lưu, phiếu dùng lại các ô văn bản hiện có. Giữ nguyên cơ sở dữ liệu, phân quyền và chức năng xếp giường.
- [Thử với ca giả](https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/hoi-chan/quet-chu.html) ở trang riêng, dữ liệu thử chỉ tồn tại trong bộ nhớ của trang. Bản 3.0 ngoại tuyến còn nguyên.
- Bản lưu `phien-ban/v3.1-thu1/XepGiuong_KhoaNgoai.html` dùng các tệp `hoi-chan/ocr/v31/` tại gốc dự án khi mở qua HTTPS.

## 3.0-thu1 — 16/12/2026 — Hội chẩn ung thư trong bản dùng chung

- Giữ nguyên đường dẫn, đăng nhập, sơ đồ và cách lưu giường. Thêm nút mở hội chẩn tại thanh công cụ và hồ sơ người bệnh cho bác sĩ và quản trị viên.
- Đã kích hoạt [kho hội chẩn](supabase/hoi-chan-3.sql) riêng trên Supabase của khoa ngày 16/12/2026. Kho khởi tạo rỗng, nhật ký nội bộ chỉ lưu phiên bản, tài khoản và thời điểm ghi. Không dùng dữ liệu giả trong hệ thống chung.
- Danh sách theo buổi, ba mẫu bệnh lý, xác nhận đợt điều trị, lịch 90 phút, chuyên đề, trình chiếu, lưu nháp và chốt theo tài khoản chủ trì, hẹn lại và việc sau họp.
- [Hướng dẫn sử dụng và kiểm thử](hoi-chan/chung/README.md). Đã kiểm tra trên máy chủ giả lập và PostgreSQL trong bộ nhớ. Không dùng ca thật để thử.

## 2.9-thu3 — 01/12/2026 — Trang trí Giáng Sinh – năm mới

- **File:** `phien-ban/v2.9-thu3/XepGiuong_KhoaNgoai.html` · nhãn git `v2.9-thu3`.
- **Bối cảnh:** bác sĩ muốn giao diện mừng Giáng Sinh và năm mới. Tôi dựng 4 kiểu xem thử (trang riêng tư, tên người bệnh giả); bác sĩ chọn A + C + D, hiện cho mọi tài khoản, ngày và cách bật theo đề xuất. Không đổi bố cục app.
- **Máy chủ:** không đổi.

**Mới** (mọi tài khoản, mọi máy; không in ra giấy):

1. **Dây đèn đầu trang, 15/12 → 1/1:** dây thông có đèn màu nhấp nháy chậm dưới thanh trên, cây thông nhỏ cạnh tên khoa, dòng chữ "Giáng Sinh an lành" (đến 25/12), từ 26/12 là "Chúc mừng năm mới 2027". Chỉ là hình nền, không che nút.
2. **Thiệp Giáng Sinh, 24–25/12:** cây thông, "Merry Christmas" và một lời chúc ngẫu nhiên; tuyết và sao vàng rơi khoảng 4 giây; tự đóng sau 6 giây. Nút **Giáng Sinh** để xem lại.
3. **Pháo hoa năm mới, 31/12–1/1:** màn hình tối như trời đêm khoảng 5 giây, pháo hoa nổ, thiệp "Chúc mừng năm mới 2027"; tự đóng sau 6,5 giây. Nút **Năm mới** để xem lại.
4. Thiệp bật như lẵng hoa 20/10: lần đầu mở app trong ngày trên mỗi máy, và thỉnh thoảng sau khi bấm nút (30%, cách nhau ít nhất 30 giây). Bấm xuyên qua được, trừ ô thiệp (bấm vào thiệp là đóng).
5. Máy để mở app qua đêm: lần bấm đầu tiên của ngày mới sẽ bật hoặc tắt trang trí theo ngày (trước đây lẵng hoa 20/10 chỉ kiểm lúc mở trang).
6. Xem thử ngoài ngày: thêm `?hoa=noel` hoặc `?hoa=ny` vào địa chỉ (`?hoa` vẫn là lẵng hoa 20/10).

**Đã thử:** mốc ngày bằng phép thử chạy node (20/10, 14/12, 15/12, 24/12, 25/12, 26/12, 31/12, 1/1, 2/1, 24/12/2027 – đúng cả 10); bản xem thử `?hoa=noel`, `?hoa=ny`, `?hoa`, ngày thường (không trang trí, không nút); bấm xuyên qua thiệp mở được bảng khác; pháo hoa vẽ đủ (chạy từng khung); khổ 1280 và 375 px; không dùng `?.`, `??`, `replaceAll`, `at()`.

**Chưa thử:** máy Win7 ở khoa (độ mượt của hoạt hình), iPhone/iPad thật; trên sơ đồ thật.

## 2.9-thu2 — 16/11/2026 — Khung chọn người bệnh cho nhóm: sắp theo phòng, chọn ngẫu nhiên

- **File:** `phien-ban/v2.9-thu2/XepGiuong_KhoaNgoai.html` · nhãn git `v2.9-thu2`.
- **Bối cảnh:** bác sĩ dùng bản 2.9-thu1 trên sơ đồ thật và yêu cầu thêm ở khung "Chọn người bệnh cho nhóm": chọn ngẫu nhiên, và bấm để sắp theo số phòng cho dễ tìm người bệnh.
- **Máy chủ:** không đổi.

**Mới so với 2.9-thu1** (chỉ quản trị viên):

1. Khung chọn người bệnh (nút **Đổi** hoặc **Chọn** ở chỗ trống) có nút **Sắp xếp: Mới vào khoa trước | Theo số phòng**. Theo số phòng: phòng, giường tăng dần; người chờ giường, người đang đi mổ xếp cuối. App nhớ cách sắp đến khi tải lại trang.
2. Nút **Chọn ngẫu nhiên**: chọn ngẫu nhiên một người bệnh trong danh sách mà app vẫn chia được (đang có giường, không đi mổ, không bị đánh dấu "không cho SV"), hỏi lại kèm tên, giường, chẩn đoán; bấm Hủy rồi bấm lại để chọn người khác.
3. Khung ghi số người bệnh chưa thuộc nhóm nào.

**Đã thử:** bản xem thử: sắp theo số phòng (602 → 617, người đi mổ cuối), trở lại sắp theo ngày vào khoa; chọn ngẫu nhiên 30 lần: rải đều 8 người bệnh có giường, không lần nào chọn người đang đi mổ, không trùng nhóm; không có lỗi trong console.

**Chưa thử:** trên sơ đồ thật.

---

## 2.9-thu1 — 16/11/2026 — Phân công người bệnh cho sinh viên Y3

- **File:** `phien-ban/v2.9-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.9-thu1`.
- **Bối cảnh:** sinh viên Y3 thực tập tại khoa chia 12 nhóm (G1.1 … G6.2), mỗi nhóm khám và theo dõi 2 người bệnh mỗi ngày đến khi ra viện, không trùng nhau, không khám bệnh Ngoại Thần kinh; người bệnh ra viện thì nhóm phải biết trước 6 giờ sáng hôm sau để nhận người mới, khám lúc 7 giờ. Bác sĩ duyệt phương án ngày 16/11/2026: báo cho sinh viên bằng tin nhắn Zalo tự dán (cách B), sinh viên thấy giường + họ tên viết tắt + giới + tuổi + chẩn đoán, có chia phòng dịch vụ, ưu tiên người mới vào khoa, mỗi nhóm cố gắng một ca Tiêu hóa và một ca Niệu. Đợt đầu 16/11–18/12/2026.
- **Máy chủ:** không đổi. Dữ liệu nằm trong sơ đồ chung (`state.sv`).

**Mới so với 2.8-thu3** – chỉ tài khoản quản trị viên (điều dưỡng, bác sĩ khác không thấy gì thay đổi):

1. Nút **"Sinh viên Y3"** ở đầu trang. Lần đầu: nhập ngày bắt đầu, ngày kết thúc đợt, danh sách nhóm (sẵn G1.1 … G6.2), số người bệnh mỗi nhóm (sẵn 2) → app chia ngay.
2. **Quy tắc chia:** người bệnh đang có giường (không chờ giường, không đang đi mổ), không thuộc Thần kinh, chưa thuộc nhóm nào, không bị đánh dấu "không cho sinh viên"; người mới vào khoa chia trước; nhóm ít người bệnh hơn, rồi nhóm chờ lâu hơn, chia trước; mỗi nhóm cố gắng một ca khu Tiêu hóa và một ca khu Niệu. Giữ đến khi người bệnh rời khoa.
3. **Người bệnh rời khoa** (ra viện, chuyển khoa/viện, xin về, trốn viện, tử vong, xóa hồ sơ): nhóm thôi theo dõi, được chia người mới. Chia trước 6 giờ sáng thì khám từ sáng hôm đó, sau 6 giờ thì từ sáng hôm sau. Hoàn tác ra khoa trong 2 ngày: người bệnh về lại nhóm cũ nếu nhóm còn chỗ.
4. Chỉ máy của quản trị viên chia lại: khi mở bảng "Sinh viên Y3" và sau mỗi thao tác của quản trị viên. Điều dưỡng cho ra khoa không làm thay đổi gì cho đến khi bác sĩ mở bảng.
5. **Bảng phân công:** mỗi nhóm và người bệnh đang theo dõi (giường, họ tên, chẩn đoán, ngày nằm, nhóm khám từ ngày nào / MỚI), nút **Đổi** (chọn tay người bệnh khác) và **Không cho SV** (loại người bệnh khỏi phân công, nhóm được chia người khác); chỗ trống có nút **Chọn**; danh sách thôi theo dõi 3 ngày qua; thống kê đợt (số người bệnh, số ngày theo dõi mỗi nhóm); danh sách người bệnh không cho sinh viên (nút "Cho phân lại"). In / lưu PDF được.
6. **Tin nhắn Zalo:** nút "Sao chép tin nhắn Zalo" (cũng hiện sẵn trong ô để tự chọn, sao chép khi trình duyệt không cho tự sao chép). Nội dung: buổi khám kế tiếp (trước 7 giờ là sáng nay, từ 7 giờ là sáng mai), từng nhóm với "P.616 giường 2 – T.V. Nam (Nam, 65t) – chẩn đoán – MỚI / nằm viện ngày N", chỗ trống "sẽ báo bổ sung", danh sách thôi theo dõi từ hôm trước. Không có mã bệnh nhân, không có họ tên đầy đủ.
7. Sơ đồ: giường của người bệnh được phân có nhãn tím tên nhóm (vd G3.1); hồ sơ người bệnh có dòng "Sinh viên Y3". Chỉ quản trị viên thấy, chỉ trong thời gian của đợt.
8. "Đợt mới": xóa phân công và thống kê của đợt cũ (in ra trước nếu cần giữ). "Sửa đợt, nhóm": đổi ngày, nhóm, số người bệnh mỗi nhóm (giảm thì bỏ người được chia sau cùng; bỏ nhóm thì người bệnh của nhóm đó trở lại danh sách chưa chia).

**Đã thử:** bản xem thử (21 người bệnh mẫu): chia 19/24 chỗ, không trùng, không có ca Thần kinh và ca đang đi mổ, người mới vào khoa trước, lượt hai ưu tiên khác khu; cho ra viện → nhóm thôi theo dõi (đúng giờ ra viện), tin nhắn có mục "Thôi theo dõi"; hoàn tác ra khoa → về lại nhóm cũ; Không cho SV, Cho phân lại, Đổi, Chọn chỗ trống; sửa số người bệnh mỗi nhóm 2 → 1 → 2; sao chép tin nhắn (bấm chuột thật); nhãn trên sơ đồ và dòng trong hồ sơ; khổ điện thoại 375 px không tràn ngang; không có lỗi trong console.

**Chưa thử:** bản dùng chung với tài khoản quản trị thật và tài khoản điều dưỡng (nút phải ẩn – dùng cùng cơ chế quyền với các nút quản trị khác); dán vào Zalo thật; in ra giấy thật; trường hợp chia lúc trước 6 giờ sáng (chỉ đọc lại mã).

**Hạn chế:** sinh viên chỉ biết kịp nếu điều dưỡng bấm Ra khoa đúng lúc và bác sĩ mở bảng, gửi tin trước 6 giờ sáng.

---

## 2.8-thu3 — 10/11/2026 — Bảng "Có gì mới" cho điều dưỡng

- **File:** `phien-ban/v2.8-thu3/XepGiuong_KhoaNgoai.html` · nhãn git `v2.8-thu3`.
- **Bối cảnh:** bác sĩ duyệt bản 2.8-thu2 và yêu cầu trước khi đưa lên web thêm một bảng thông báo tính năng mới cho các chị điều dưỡng, hiện ở lần thao tác đầu tiên mỗi ngày, trong 1 tuần. Bản 2.8-thu2 chưa từng lên web; bản này gồm cả 2.8-thu2.
- **Máy chủ:** không đổi.

**Mới so với 2.8-thu2:**

1. Bảng **"Có gì mới trong app"** hiện khi mở app (sau khi đăng nhập xong) hoặc ở lần bấm đầu tiên trong ngày nếu app để mở qua đêm; đang mở bảng khác thì đợi đến lần bấm sau. Mỗi người mỗi ngày một lần (bản dùng chung theo tài khoản, bản một máy và bản xem thử theo máy), từ 10/11 đến hết 16/11/2026. Ghi nhớ trong `localStorage` (khóa `….news`, chỉ có mã tài khoản và ngày).
2. Chỉ hiện với điều dưỡng, điều dưỡng trưởng, quản trị viên (không hiện với bác sĩ, chỉ xem). Nội dung: cách sửa bấm nhầm "Chuyển đi mổ" (điều dưỡng: lỡ bấm "Mổ về" thì báo điều dưỡng trưởng; điều dưỡng trưởng, quản trị: thấy nút "Xóa lượt này"), lưu ý đừng dùng "Mổ về" để sửa; nhắc gợi ý mã ICD-10 ở ô Chẩn đoán (từ bản 2.7).
3. Lần sau có tính năng mới: đổi `NEWS` (id, ngày bắt đầu, số ngày) và nội dung trong `newsShow()`.

**Đã thử:** bản xem thử: mở lần đầu trong ngày thì hiện; đóng, bấm tiếp, tải lại trang thì không hiện lại; giả ngày đã xem là hôm qua thì hiện lại; khổ điện thoại 375 px không tràn ngang; tab mới không có lỗi trong console.

**Chưa thử:** bản dùng chung với tài khoản điều dưỡng (nội dung dòng 2 khác điều dưỡng trưởng), tài khoản bác sĩ (không hiện); trường hợp app để mở qua đêm (chỉ đọc lại mã).

---

## 2.8-thu2 — 10/11/2026 — Sửa lượt đi mổ bấm nhầm

- **File:** `phien-ban/v2.8-thu2/XepGiuong_KhoaNgoai.html` · nhãn git `v2.8-thu2`.
- **Bối cảnh:** điều dưỡng trưởng báo (09/11/2026): điều dưỡng bấm nhầm "Chuyển đi mổ" cho một người bệnh không đi mổ, rồi bấm "Mổ về" để đưa lại. Lượt đi mổ không có thật vẫn nằm trong hồ sơ nên báo cáo giao ca tính thêm một lượt chuyển mổ và một lượt mổ về; mặt bệnh tính là "có đi mổ". Việc này hay xảy ra; trước bản này không có cách sửa trong app.
- **Máy chủ:** không đổi.

**Mới so với 2.8-thu1** – hồ sơ người bệnh, dòng "Đi mổ" liệt kê từng lượt và có nút sửa:

1. **Còn đang đi mổ (chưa bấm "Mổ về"):** nút **"Bấm nhầm – hủy"** (điều dưỡng, điều dưỡng trưởng, quản trị). Lượt đi mổ bị bỏ, người bệnh về lại giường cũ (giường cũ đã có người thì vào danh sách chờ).
2. **Đã lỡ bấm "Mổ về":** nút **"Xóa lượt này (bấm nhầm)"** (chỉ điều dưỡng trưởng và quản trị viên, vì làm thay đổi số liệu báo cáo đã qua). Giường giữ nguyên.
3. Cả hai đều hỏi xác nhận và ghi một dòng vào nhật ký ("Hủy đi mổ (bấm nhầm)…", "Xóa lượt đi mổ bấm nhầm…"); dòng nhật ký cũ giữ nguyên. Báo cáo giao ca, tổng hợp trong ngày, mặt bệnh tự tính lại.
4. Người đã ra khoa: vào Lịch sử → Hoàn tác ra khoa → xóa lượt đi mổ → cho ra khoa lại (ghi đúng giờ ra khoa cũ).

**Đã thử:** bản xem thử: hủy lượt đang đi mổ (về lại giường 616 – G2), xóa lượt đã mổ về; báo cáo giao ca từ 3 lượt "chuyển khoa khác (gồm chuyển mổ)" còn 1, mất dòng mổ về; nhật ký có dòng sửa.

**Chưa thử:** trên máy chủ thật với tài khoản điều dưỡng, điều dưỡng trưởng (quyền chỉ khác ở `ROLE_ACTS`, máy chủ không đổi).

**Lỗi lúc làm (đã sửa trước khi phát hành):** câu hỏi xác nhận bị chèn dấu xuống dòng thật vào chuỗi JS làm app không chạy – phát hiện khi thử trên trình duyệt.

---

## 2.8-thu1 — 04/11/2026 — Báo cáo mặt bệnh; công suất Tiêu hóa riêng

- **File:** `phien-ban/v2.8-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.8-thu1`.
- **Bối cảnh:** bác sĩ báo phần gợi ý ICD (2.7) đã dùng được; yêu cầu (1) công suất chỉ tính bệnh tiêu hóa, không gộp Thần kinh; (2) thêm báo cáo thống kê mặt bệnh của khoa.
- **Máy chủ:** không đổi.

**Mới so với 2.7-thu1**

1. **Lưu lượng – công suất Tiêu hóa riêng:**
   - Dòng Tiêu hóa (Nam, Nữ, cả nhóm) nay so với 42 giường khu Tiêu hóa: công suất, ô vàng/đỏ, chỉ tính người bệnh tiêu hóa.
   - Thần kinh vẫn ghi "chung khu Tiêu hóa".
   - Dòng "Cả khu Tiêu hóa (Tiêu hóa + Thần kinh nằm chung)" giữ lại để biết giường khu đó thực sự được dùng bao nhiêu.
   - Bảng theo kỳ: Niệu, Tiêu hóa mỗi nhóm 5 cột (thêm Công suất); Cả khu Tiêu hóa còn 2 cột (cao nhất, công suất). Excel thêm cột công suất.
2. **Báo cáo → Mặt bệnh của khoa** (mới):
   - Theo tháng, quý, năm; tính người bệnh **vào khoa** hoặc **ra khoa** trong kỳ; nút ‹ Trước / Sau ›.
   - **Bảng 1 – theo nhóm bệnh**, chia 5 phần: Tiêu hóa – gan mật tụy; Tiết niệu – sinh dục nam; Thần kinh – cột sống; Chấn thương; Lồng ngực, mạch máu, phần mềm và bệnh khác. Mỗi nhóm: số người, tỷ lệ, Nam, Nữ, tuổi TB, có đi mổ, ngày nằm TB, chuyển viện, xin về/trốn viện, tử vong.
   - **Bảng 2 – 20 mã ICD-10 gặp nhiều nhất** (người có mã).
   - **Bảng 3 – chẩn đoán chưa xếp được nhóm** (ghi bằng chữ), để bổ sung mã.
   - In khổ A4 ngang, xuất Excel.
3. **Xếp nhóm theo chẩn đoán chính** (phần đầu ô chẩn đoán, trước dấu ; + /):
   - Có mã ICD → theo mã. Không có mã → theo chữ, hiểu viết tắt hay dùng (VRT, TVB, sỏi NQ, sỏi OMC, CTSN, MTDMC, TKMP…). Rồi đến mã ICD trong file a.xls, rồi thử danh mục ICD gợi ý.
   - Ngày 04/11/2026 sơ đồ chung chỉ khoảng 1/3 hồ sơ có mã nên phải xếp được theo chữ.
   - Mã 3 ký tự nằm giữa chữ không được lấy làm mã (tránh nhầm đốt sống T12, D12).
4. **Lưu thêm:**
   - Mã ICD trong file a.xls lưu riêng ở hồ sơ (`icd`), để chẩn đoán có sửa thành chữ vẫn còn mã của bệnh viện.
   - Kho hồ sơ ra khoa rút gọn (quá 300 người) thêm mã ICD, nhóm bệnh, tuổi, có mổ – vẫn không có họ tên, không có chẩn đoán bằng chữ.

**Đã thử:**
- Bản xem thử: hơn 110 kiểu chẩn đoán ghi bằng chữ, mã, chữ viết tắt; đã sửa các chỗ khớp nhầm (tĩnh mạch ↔ tinh mạc, viêm tuyến ↔ viêm tụy…).
- Báo cáo theo tháng/quý/năm, vào/ra khoa, nút trước/sau.
- Rút gọn hơn 300 hồ sơ ra khoa (dòng kho có đủ ô mới).
- Lưu lượng: Tiêu hóa + Thần kinh = Cả khu Tiêu hóa; công suất khớp phép chia.
- Khổ điện thoại không tràn ngang.

**Chưa thử:** in giấy thật, Excel trên máy ở khoa, số liệu thật (chưa đọc chẩn đoán trên máy chủ – xem bảng 3 để biết chẩn đoán nào chưa xếp được).

---

## 2.7-thu1 — 04/11/2026 — Gợi ý mã ICD-10 khi gõ chẩn đoán

- **File:** `phien-ban/v2.7-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.7-thu1`.
- **Bối cảnh:** bác sĩ muốn khi nhân viên gõ chẩn đoán bằng chữ hoặc tên cơ quan ("ruột thừa", "đại tràng"…), app gợi ý các mã ICD-10 liên quan để chọn.
- **Máy chủ:** không đổi.

**Mới so với 2.6-thu4**

1. **Ô Chẩn đoán có danh sách gợi ý** (bảng nhận bệnh và sửa thông tin):
   - Gõ tên bệnh, tên cơ quan hoặc mã: "ruột thừa", "đại tràng", "sỏi thận", "K35"… Không cần gõ dấu; gõ có dấu thì app lọc đúng dấu (trĩ ≠ trí, thận ≠ thần).
   - Hiểu chữ viết tắt hay dùng: VRT, TVB, CTSN, CTCS, XHTH, THA, ĐTĐ, TVĐĐ, HMNT, NKVM, TKMP, TMMP, sỏi OMC, sonde JJ, K (= ung thư)…
   - Chọn bằng chuột/ngón tay, hoặc phím mũi tên lên/xuống rồi Enter; Esc đóng danh sách.
   - Chọn xong, ô ghi "Tên bệnh (mã)", vd "Viêm ruột thừa cấp tính kèm viêm phúc mạc khu trú (K35.3)". Ghi thêm bên phải được (vd "P"). Nhiều chẩn đoán: gõ dấu ";" rồi gõ chẩn đoán tiếp theo.
   - Không có mã phù hợp thì vẫn ghi chẩn đoán bằng chữ như cũ.
2. **Chuyên khoa theo mã:** chọn mã cho chẩn đoán chính khi chưa chọn chuyên khoa thì app chọn sẵn (Niệu, Thần kinh, Tiêu hóa); đã chọn khác thì nhắc kiểm tra. Mã không đoán được chuyên khoa (vd tăng huyết áp) thì không nhắc.
3. **Mã lấy từ file a.xls** nay hiện kèm tên bệnh, vd "K81.0" thành "Viêm túi mật cấp tính (K81.0)". Hồ sơ cũ chỉ có mã thì khi mở "Sửa" cũng được thêm tên.
4. **Danh mục:** 2.177 mã các nhóm bệnh khoa Ngoại hay gặp (tiêu hóa, gan mật tụy, tiết niệu – sinh dục nam, thần kinh – cột sống, chấn thương, lồng ngực – mạch máu, u, triệu chứng, biến chứng sau mổ, bệnh kèm thường gặp). Tên bệnh theo danh mục ICD-10 ban hành kèm TT 06/2026/TT-BYT (áp dụng từ 01/07/2026), lấy từ bản điện tử của HL7 Việt Nam. 262 mã hay dùng ở khoa được xếp lên đầu. Tạo lại bằng `cong-cu/tao-icd.py`.

**Đã thử:** bản xem thử: hơn 60 kiểu gõ (có dấu, không dấu, viết tắt, gõ mã, gõ dở chữ); chọn bằng phím và chuột; nhiều chẩn đoán; chuyên khoa chọn sẵn và lời nhắc; đọc file a mẫu TH1 (mã K81.0 hiện kèm tên); sửa hồ sơ chỉ có mã; khổ điện thoại 375 px. Mỗi lần gõ tìm dưới 6 ms trên máy thử.

**Chưa thử:** máy Win7 ở khoa (máy chậm hơn), iPhone/iPad thật.

**Hạn chế:** danh mục chỉ gồm các nhóm bệnh khoa Ngoại hay gặp, không đủ 15.000 mã. File app nặng thêm khoảng 150 KB.

---

## 2.6-thu4 — 04/11/2026 — Báo cáo lưu lượng: tách riêng Thần kinh

- **File:** `phien-ban/v2.6-thu4/XepGiuong_KhoaNgoai.html` · nhãn git `v2.6-thu4`.
- **Bối cảnh:** bác sĩ muốn bệnh ngoại thần kinh có phần riêng trong báo cáo lưu lượng và công suất giường, giống ngoại niệu.
- **Máy chủ:** không đổi. Kèm theo commit `8ab776e` (`thiet-lap.sql` cấp rõ quyền cho `service_role`, theo thông báo của Supabase về bảng mới từ 30/10/2026).

**Mới so với 2.6-thu3**

1. **Ba nhóm riêng: Niệu, Tiêu hóa, Thần kinh.** Mỗi nhóm có vào, ra, nằm trung bình, cao nhất, ngày nằm trung bình, yêu cầu phòng dịch vụ, tách Nam/Nữ. LN-MM (đang ẩn) tính chung nhóm Tiêu hóa.
2. **So với giường:**
   - Thần kinh chưa có phòng riêng, nằm chung các phòng khu Tiêu hóa.
   - Thêm dòng/cột **"Khu Tiêu hóa (Tiêu hóa + Thần kinh)"** để so với 42 giường của khu: công suất và ô vàng/đỏ như trước.
   - Niệu vẫn so với 23 giường của khu Niệu.
3. **Bảng theo từng kỳ:** Niệu · Tiêu hóa · Thần kinh (mỗi nhóm 4 cột) · Khu Tiêu hóa (nằm TB, cao nhất, công suất) · Toàn khoa.
4. **Xuất Excel:** thêm các cột Thần kinh và Khu Tiêu hóa.
5. **In:** báo cáo này in khổ A4 ngang, chữ nhỏ lại để đủ 18 cột.

**Đã thử:** bản xem thử (dữ liệu mẫu 70 ngày): Tiêu hóa + Thần kinh cộng lại khớp dòng Khu Tiêu hóa (số vào, nằm trung bình); Niệu + Khu Tiêu hóa khớp Toàn khoa.

**Chưa thử:** in ra giấy thật (khổ ngang), tệp Excel mở trên máy ở khoa.

---

## 2.6-thu3 — 20/10/2026 — Sửa màu nút trên thanh báo phiên bản mới

- **File:** `phien-ban/v2.6-thu3/XepGiuong_KhoaNgoai.html` · nhãn git `v2.6-thu3`.
- **Lỗi** (bác sĩ báo kèm ảnh): hai nút "Tải lại" và "Để sau" trên thanh báo phiên bản mới có chữ trắng trên nền trắng, không đọc được. Lỗi có từ bản 2.4-thu1: nút lấy màu chữ trắng của thanh thông báo.
- **Sửa:** "Tải lại" chữ xanh đậm trên nền trắng; "Để sau" chữ trắng, viền trắng.
- **Đã thử:** cho máy thử báo một bản giả 2.6-thu9; thanh hiện đủ chữ trên hai nút.
- **Lưu ý:** màn hình đang mở bản cũ vẫn thấy nút trống; ô trắng bên trái là "Tải lại".

---

## 2.6-thu2 — 20/10/2026 — Chúc mừng ngày Phụ nữ Việt Nam

- **File:** `phien-ban/v2.6-thu2/XepGiuong_KhoaNgoai.html` · nhãn git `v2.6-thu2`.
- **Bối cảnh:** bác sĩ muốn trong ngày 20/10 app hiện lẵng hoa, pháo hoa giấy và lời chúc mừng, ngẫu nhiên khi thao tác.

**Mới so với 2.6-thu1**

1. **Chỉ trong ngày 20/10** (năm nào cũng vậy):
   - Lẵng hoa vẽ bằng SVG, hoa nở lần lượt.
   - Pháo hoa giấy bằng canvas, không dùng thư viện ngoài.
   - Một trong 10 lời chúc chọn ngẫu nhiên, ký tên khoa.
2. **Khi nào hiện:**
   - Lần đầu mở app trong ngày (trên mỗi máy).
   - Mỗi lần bấm nút có 30% khả năng hiện, hai lần cách nhau ít nhất 30 giây.
   - Nút "Hoa 20/10" trên đầu trang để xem lại.
3. **Không cản việc:**
   - Tự tắt sau 6 giây; bấm vào ô lời chúc hoặc phím Esc để tắt sớm.
   - Phần pháo giấy bấm xuyên qua được.
   - Không có trong bản in. Máy đặt chế độ giảm chuyển động thì không bắn pháo giấy.
4. Thêm `?hoa` vào địa chỉ để xem thử vào ngày khác.

**Đã thử:**
- **Bản xem thử:**
  - Hiện khi mở; nút "Hoa 20/10".
  - Ngẫu nhiên khi bấm nút, có khoảng nghỉ 30 giây.
  - Đóng bằng bấm và Esc.
  - Các nút vẫn mở chức năng bình thường.
- **Khổ điện thoại:** không tràn ngang.

**Chưa thử:** máy Windows 7 ở khoa (pháo giấy dùng canvas, khoảng 200 mảnh trong 4 giây).

---

## 2.6-thu1 — 18/10/2026 — Người bệnh nằm lâu, sơ kết 15 ngày điều trị

- **File:** `phien-ban/v2.6-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.6-thu1`.
- **Bối cảnh:** bác sĩ cần biết ca nào nằm quá 7 ngày, ca nào từ ngày 15 (phải làm tờ sơ kết 15 ngày điều trị), và đánh dấu đã làm; bác sĩ quản lý khoa nắm các ca nằm lâu.
- **Máy chủ:** không đổi cấu trúc. Dấu sơ kết nằm trong hồ sơ người bệnh (`p.sk`); bác sĩ được lưu, vì trigger chỉ chặn bác sĩ đổi giường, ra khoa, báo cáo, kho lưu lượng.
- **Cùng ngày, trên máy chủ thật (theo yêu cầu, không phải mã nguồn):** cập nhật danh sách bác sĩ, điều dưỡng và chức danh; đổi tên bác sĩ phụ trách đã ghi trên hồ sơ và tên tài khoản cho khớp (xem CLAUDE.md ngoài kho).

**Mới so với 2.5-thu1**

1. **Ngày nằm** = ngày thứ mấy kể từ ngày vào khoa (ngày vào là ngày thứ 1), tính cả người đang đi mổ, chờ giường.
2. **Trên sơ đồ:**
   - **Nhãn trên giường:** N8–N14 viền vàng; từ N15 nền đỏ nếu chưa làm sơ kết, xám nếu đã làm.
   - **Thẻ "Nằm trên 7 ngày":** số người nằm trên 7 ngày, số người từ ngày 15, số chưa sơ kết. Bấm vào thẻ để mở danh sách.
   - **Dải nhắc:** những người từ ngày 15 chưa sơ kết, kèm giường, ngày nằm, bác sĩ phụ trách.
3. **Báo cáo → Người bệnh nằm lâu:**
   - Hai nhóm: từ ngày 15 (có ô đánh dấu "đã làm tờ sơ kết") và trên 7 ngày (ghi ngày đến hạn sơ kết).
   - Lọc theo bác sĩ phụ trách; bác sĩ đăng nhập thì tự lọc các ca của mình.
   - In / Lưu PDF, Xuất Excel.
4. **Sơ kết lặp lại** ở ngày 30, 45… (lần 2, lần 3…). Dấu ghi người đánh dấu và giờ; bỏ dấu thì hỏi lại; mỗi lần đánh dấu ghi vào nhật ký.
5. **Ai đánh dấu được:** bác sĩ, điều dưỡng, điều dưỡng trưởng, quản trị. Tài khoản chỉ xem thì không.
6. **Hồ sơ người bệnh** có dòng "Sơ kết 15 ngày". **Danh sách in và Excel** ghi "ngày thứ N, chưa/đã sơ kết 15 ngày" ở cột ghi chú.
7. **Tên đăng nhập tự tạo** bỏ được chức danh "CNĐD", "CĐĐD" (cả khi không có dấu chấm).
8. **Bản xem thử:** 4 người mẫu nằm lâu (N9, N11, N17 chưa sơ kết, N19 đã sơ kết).

**Đã thử**

- **Bản xem thử:** nhãn giường, thẻ, dải nhắc, danh sách hai nhóm, lọc bác sĩ; đánh dấu từ hồ sơ người bệnh thì nhãn, thẻ, dải nhắc cập nhật; ghi chú trong danh sách in.
- **Máy chủ giả lập:** bác sĩ đăng nhập thấy danh sách tự lọc ca của mình; đánh dấu được, máy chủ lưu kèm tên. Bảng xem trước tài khoản tạo đúng tên đăng nhập cho 20 người mới.
- **Máy chủ thật:** đã kiểm hàm so giường của trigger không xét `sk`.
- **Khổ điện thoại:** không tràn ngang.

**Chưa thử:** bỏ dấu (hộp hỏi lại) trên máy thật; in ra giấy; điện thoại, iPad thật; máy Windows 7 ở khoa.

**Hạn chế:** ngày nằm tính từ ngày vào khoa; người chuyển từ khoa khác đến chưa tính những ngày nằm ở khoa trước.

---

## 2.5-thu1 — 18/10/2026 — Báo cáo lưu lượng người bệnh theo chuyên khoa

- **File:** `phien-ban/v2.5-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.5-thu1`.
- **Bối cảnh:** bác sĩ cần số liệu Niệu và Tiêu hóa (+ Thần kinh) theo ngày, tuần, tháng để phân bổ phòng cho phù hợp.
- **Máy chủ:** trigger chặn bác sĩ sửa mục `flowArc` (thiếu mục = rỗng); `thiet-lap.sql` đã cập nhật.

**Mới so với 2.4-thu1**

1. **Báo cáo → Lưu lượng người bệnh theo chuyên khoa.** Xem theo ngày (31 ngày), theo tuần (12 tuần, thứ Hai → Chủ nhật) hoặc theo tháng (12 tháng); "‹ Trước / Sau ›" để xem các khoảng cũ hơn.
   - **Bảng 1 – tổng hợp cả khoảng đang xem**, từng khu và từng giới:
     - giường đang phân (riêng giới + dùng chung), vào, ra;
     - nằm trung bình, cao nhất, công suất;
     - ngày nằm trung bình, số yêu cầu phòng dịch vụ.
     - Ô vàng: số cao nhất của một giới vượt số giường riêng của giới đó. Ô đỏ: vượt cả giường dùng chung.
   - **Bảng 2 – từng ngày / tuần / tháng:** vào, ra, nằm trung bình, cao nhất của Niệu và Tiêu hóa + Thần kinh, kèm số Nam · Nữ; nằm trung bình và công suất toàn khoa.
   - In / Lưu PDF, Xuất Excel (đủ số theo giới và theo từng chuyên khoa).
2. **Cách tính:**
   - Tính lại mỗi lần mở, từ giờ vào khoa và giờ ra khoa.
   - Người đi mổ vẫn tính là có mặt (giường được giữ); đi mổ rồi không về thì tính đến lúc đi mổ. Người chờ giường cũng tính.
   - Ngày tính từ 0 giờ đến 24 giờ. Giường đang phân lấy theo Cài đặt hiện tại.
3. **Lưu số liệu lâu dài:**
   - Lịch sử ra khoa vẫn giữ 300 hồ sơ đầy đủ như trước.
   - Hồ sơ cũ hơn không còn bị bỏ hẳn: được rút thành một dòng **không có họ tên** (chuyên khoa, giới, giờ vào, giờ ra, nơi nhận, loại phòng yêu cầu, hình thức ra) trong mục `flowArc`, giữ 400 ngày (khoảng 80–100 KB sau một năm).
4. **Ngày bắt đầu tính** (`flowFrom`):
   - Tự lấy theo lần nhận bệnh đầu tiên còn trong nhật ký: với sơ đồ chung là **16/10/2026**, ngày đưa cả khoa vào app. Trước ngày đó chưa có đủ người bệnh nên không tính.
   - Quản trị viên đổi được bằng nút "Đổi ngày" trong báo cáo.
5. **Bản xem thử** có thêm lịch sử giả 70 ngày (không họ tên) để xem báo cáo.

**Đã thử**

- **Bản xem thử:**
  - Ngày, tuần, tháng và chuyển kỳ đều chạy; khoảng trước ngày bắt đầu không hiện.
  - Số vào, ra, nằm trung bình, cao nhất của hai ngày được đối chiếu với một phép tính độc lập (quét từng phút): khớp.
  - Khổ điện thoại: bảng cuộn ngang trong khung, trang không bị tràn.
- **Bản một máy:** có 300 người đã ra khoa, cho thêm một người ra. Lịch sử vẫn 300; người cũ nhất được rút gọn đúng (đi mổ không về tính đến lúc đi mổ). Dòng quá 400 ngày bị bỏ. Ngày bắt đầu tự nhận là 16/10/2026.
- **Máy chủ giả lập:**
  - Bác sĩ lưu được lần đầu (thêm ngày bắt đầu).
  - Điều dưỡng trưởng cho ra khoa: hồ sơ cũ được rút gọn, máy chủ nhận.
  - Nút "Đổi ngày" chỉ quản trị viên thấy.
- **Máy chủ thật (thử rồi hủy, không để lại dữ liệu):**
  - Bác sĩ thêm ngày bắt đầu và kho rỗng: được.
  - Bác sĩ sửa kho: bị chặn.
  - Điều dưỡng cho ra khoa kèm kho: được.
  - Bác sĩ sửa thông tin, giữ nguyên kho: được.

**Chưa thử:** nút "Đổi ngày" (hộp hỏi ngày) và lệnh in trên máy thật; điện thoại, iPad thật; máy Windows 7 ở khoa.

**Hạn chế:**
- Số liệu chỉ có từ 16/10/2026, cần vài tuần mới đủ để kết luận.
- Không biết lịch sử nằm nhờ hay đổi phòng của từng người, chỉ biết số người theo khu và giới.
- Người đổi chuyên khoa giữa chừng được tính theo chuyên khoa cuối.

---

## 2.4-thu1 — 16/10/2026 — Xem mật khẩu, xóa hồ sơ nhập trùng/nhầm, rà soát trùng tên, tìm không dấu, 619 nam nữ chung, báo phiên bản mới

- **File:** `phien-ban/v2.4-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.4-thu1`.
- **Bối cảnh:** bản dùng chung đã chạy chính thức ở khoa. Bác sĩ báo:
  - Một ca bị nhập 2 lần; ca thừa đã phải cho "xuất viện" nên làm sai số liệu.
  - Một ca do khoa khác nhập nhầm trên phần mềm bệnh viện.
- **Máy chủ:**
  - Thêm vai trò `headnurse` (điều dưỡng trưởng) vào bảng `staff`, các quy tắc RLS và Edge Function `quan-ly-tai-khoan`.
  - Trigger chỉ cho quản trị viên và điều dưỡng trưởng thay đổi mục `deleted`.
  - Điều kiện chặn bác sĩ sửa `reports` nay coi "thiếu mục" như "rỗng".
  - `thiet-lap.sql` đã cập nhật.

**Mới so với 2.3-thu2**

1. **Nút con mắt** ở ô mật khẩu (đăng nhập, đổi mật khẩu): bấm để xem mật khẩu đang gõ, bấm lần nữa để ẩn.
2. **Xóa hồ sơ** (chỉ quản trị viên và điều dưỡng trưởng):
   - Nút "Xóa…" có trong hồ sơ người bệnh và trong Lịch sử, dùng được cho cả người đã ra khoa.
   - Bắt chọn lý do (nhập trùng / nhập nhầm / khác) và ghi rõ.
   - Hồ sơ đã xóa không tính vào sơ đồ, báo cáo, Excel. Hồ sơ vẫn nằm ở **Lịch sử → Hồ sơ đã xóa**, khôi phục được.
   - Đọc file a: người đã xóa mà bệnh viện vẫn còn thì hiện ở mục riêng, không bị coi là bệnh mới.
3. **Rà soát trùng:**
   - **Lúc nhận bệnh:** nếu đã có người cùng họ tên (không kể dấu) và cùng năm sinh, app hỏi lại. Cùng người thì bấm Hủy; khác người thì bấm OK, app đánh dấu "trùng".
   - **Trên sơ đồ:** dải đỏ "Có thể nhập trùng" kèm nút **Rà soát**. Bảng rà soát có "Xóa bản thừa…" và "Khác người – giữ cả".
   - **Mã bệnh nhân là căn cứ:** hai hồ sơ mỗi bên một mã khác nhau được coi là hai người khác nhau.
   - **Người cùng họ tên** có dấu "trùng" ở giường, có ghi chú trong hồ sơ và danh sách in, để đối chiếu mã khi thao tác.
4. **Phòng 619 "Nam nữ chung"** (giới mới `mix`, chọn được trong Cài đặt): nhận cả Nam và Nữ, vẫn là phòng dự phòng. 618 (Nam), 620 (Nữ) giữ nguyên; người đang nằm không bị chuyển.
5. **Tìm kiếm:**
   - Gõ không dấu được; khi gõ hiện danh sách kết quả, tên trùng đứng đầu, bấm vào là mở hồ sơ.
   - Tìm được cả theo mã bệnh nhân, số phòng, bác sĩ, chẩn đoán.
6. **Báo phiên bản mới:**
   - Màn hình đang mở tự kiểm file `phien-ban.txt` 10 phút một lần và khi mở lại tab.
   - Có bản mới thì hiện thanh "Đã có phiên bản mới … Tải lại / Để sau"; app không tự tải lại.
   - Mỗi lần phát hành phải sửa file này.

**Đã thử**

- **Bản một máy và bản xem thử:**
  - Nút con mắt; tìm "dung", "ngothikim" ra đúng người, tên trùng lên đầu.
  - Hai hồ sơ trùng: hiện dải đỏ và bảng rà soát; xóa có bắt ghi lý do; khôi phục được; "Khác người" làm hết cảnh báo.
  - Nhận mới cùng họ tên: app hỏi lại, Hủy thì không lưu.
  - Xóa người có mã rồi đọc file a: người đó nằm ở mục "đã xóa nhưng bệnh viện vẫn còn", không thành bệnh mới.
  - Phòng 619 hiện "Nam nữ chung"; thanh báo phiên bản mới hiện đúng.
- **Máy chủ giả lập:** điều dưỡng không thấy nút Xóa; tự gửi lệnh xóa thì bị máy chủ từ chối. Điều dưỡng trưởng xóa được. Điều dưỡng vẫn lưu thao tác thường bình thường.
- **Máy chủ thật (thử rồi hủy, không để lại dữ liệu):**
  - Điều dưỡng, bác sĩ sửa mục `deleted` thì bị từ chối; điều dưỡng trưởng được.
  - Điều dưỡng thêm mục rỗng và làm thao tác thường vẫn được.

**Chưa thử:** điện thoại, iPad thật; máy Windows 7 ở khoa.

**Lưu ý:** các màn hình đang mở bản cũ (2.3-thu2 trở về trước) chưa có thanh báo phiên bản, lần này cần bấm F5 một lần.

---

## 2.3-thu2 — 16/10/2026 — Mở nhầm file mẫu ở bản thật: hỏi chuyển sang bản xem thử

- **File:** `phien-ban/v2.3-thu2/XepGiuong_KhoaNgoai.html` · nhãn git `v2.3-thu2`.
- **Lý do sửa:**
  - Bác sĩ đổi file TH1 thành "a" rồi mở trang `…/XepGiuong_KhoaNgoai.html` không có đuôi `#mau`, tức là bản dùng trên máy chứ không phải bản xem thử. App từ chối file mẫu (đúng như thiết kế) nhưng thông báo không chỉ cách làm tiếp.
  - Trang đó còn dữ liệu mẫu cũ từ trước bản 2.3, khi bản xem thử và bản một máy còn lưu chung.
- **Mới:** gặp file mẫu ở bản thật, app vẫn không đọc, nhưng hỏi "Mở bản xem thử?". Bấm OK là chuyển sang `#mau` (bản xem thử có dữ liệu mẫu mới, có mã); bấm Hủy để xuất lại file thật.
- **Đã thử:** mở trang không có `#mau`, đọc file TH1 → app hỏi → OK → sang bản xem thử, dữ liệu của bản một máy không bị đụng tới; đọc lại TH1 ở bản xem thử thì mở bảng nhận bệnh 1/3.
- **Kịch bản tập huấn** thêm bước kiểm tra địa chỉ có `#mau`.

---

## 2.3-thu1 — 15/10/2026 — Nhận ra ca nhập tay sai/thiếu tên, bản xem thử để tập huấn

- **File:** `phien-ban/v2.3-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.3-thu1`. Máy chủ không đổi.
- **Bộ tập huấn** (ngoài kho, vì có file .xls): thư mục `tap-huan-xep-giuong` cạnh thư mục `xep-giuong`, gồm 5 file `a_TH1…TH5.xls` tên giả, mã giả 99…, và `KICH-BAN-TAP-HUAN.md`.

**Mới so với 2.2-thu2**

- **Đối chiếu ca nhập tay lúc gấp.** Trước đây app chỉ nhận ra khi trùng đúng họ tên (không kể dấu). Nay có thêm mục **"Có thể là người đã nhập tay lúc gấp"** cho các trường hợp:
  - Họ tên nhập thiếu, kể cả có cách gọi ở đầu như "Bà Lụa" ↔ Phạm Thị Lụa. Chỉ xét ca nhận trong 3 ngày nếu chỉ có một chữ tên.
  - Gõ sai 1–2 chữ, ví dụ Khanh ↔ Khang.
  - Cùng họ tên nhưng khác năm sinh.
  - Luôn phải cùng giới; năm sinh lệch quá 2 năm thì không xét.
  - Người nhận bệnh bấm **Đúng người – gắn mã** (có hỏi xác nhận) hoặc **Không phải**.
  - Có ca cần xác nhận thì app hiện bảng đối chiếu trước, không mở ngay bảng nhận bệnh, để tránh nhận trùng.
- **Khi gắn mã:** sửa họ tên, năm sinh, giới theo bệnh viện; điền thêm nơi chuyển đến và mã ICD nếu lúc nhập còn trống; nhật ký ghi lại tên cũ đã nhập.
- **Bản xem thử (`#mau`):**
  - Lưu riêng (khóa `xepgiuong.khoangoai.mau`), không bao giờ nối máy chủ. Nhờ vậy mở bản xem thử trên máy đang dùng bản một máy thật không đụng tới dữ liệu thật.
  - Tự nạp lại dữ liệu mẫu mới khi đổi phiên bản dữ liệu mẫu (`SAMPLE_VER`).
  - Dữ liệu mẫu có mã bệnh nhân giả, để tập "Cập nhật bệnh mới". Dải vàng có nút **Nạp lại dữ liệu mẫu**.
  - Nhớ file a riêng với bản thật; không cảnh báo file cũ.
- **Chặn lẫn file:**
  - File mẫu tập huấn có dòng "FILE MẪU TẬP HUẤN": bản thật từ chối đọc.
  - Bản xem thử chỉ đọc file mẫu, không đọc danh sách thật của bệnh viện.

**Đã thử** (trình duyệt, bản xem thử với 5 file mẫu)

- **TH1:** 3 bệnh mới mở lần lượt, lưu đủ; đọc lại thì báo không có bệnh mới.
- **TH2:** nhập tay "Nguyen Van Hai", "Bà Lụa", "Võ Minh Khanh". App nhận ra đủ 3 người; gắn mã thì sửa đúng họ tên, năm sinh, điền nơi chuyển đến và ICD, giường giữ nguyên. "Không phải" đưa người đó sang bệnh mới.
- **TH3:** 3 người không còn trong danh sách; người đang đi mổ có ghi chú.
- **TH4:** sai năm sinh, sai dấu, người đã cho ra viện mà bệnh viện vẫn còn.
- **TH5:** 26 người, hiện danh sách trước; đưa tất cả vào danh sách chờ đúng; gợi ý 16 Tiêu hóa, 8 Niệu, 2 Thần kinh.
- **Chặn lẫn file:** bản thật từ chối file mẫu; bản xem thử từ chối file không phải file mẫu. Dữ liệu bản xem thử không ghi vào chỗ lưu của bản thật.

**Chưa thử**

- Chưa thử trên máy Windows 7 ở khoa.

---

## 2.2-thu2 — 15/10/2026 — Đi mổ tính như chuyển khoa, thêm "Trốn viện"

- **File:** `phien-ban/v2.2-thu2/XepGiuong_KhoaNgoai.html` · nhãn git `v2.2-thu2`. Máy chủ không đổi.

**Mới so với 2.2-thu1** (theo quyết định của bác sĩ ngày 15/10/2026)

- **Đi mổ trong báo cáo giao ca:**
  - Đi mổ tính là "Chuyển khoa khác" (ghi chú "Chuyển mổ"); mổ về tính là "Khoa khác chuyển đến" (nơi chuyển đến "Phòng mổ (mổ về)"). Đi rồi về trong cùng kỳ thì có cả hai dòng.
  - Người đang ở phòng mổ lúc 7 giờ không tính vào "Còn cuối kỳ".
  - Đi mổ rồi không về khoa (chuyển hồi sức, tử vong…) chỉ tính một lần là chuyển mổ; ghi chú nêu kết cục.
- **Ghi từng lần đi mổ** (`p.ops`): giờ đi và giờ về. Bấm "Mổ về" nay luôn mở bảng xếp giường có ô **thời điểm mổ về**; giường cũ còn dùng được thì đã chọn sẵn, chỉ cần bấm Xác nhận.
- **Hình thức ra khoa "Trốn viện"**, tính vào "Ra khoa khác" cùng "Xin về". "Tử vong" vẫn là cột riêng như mẫu.
- **Đối chiếu file bệnh viện:** người đang đi mổ mà không có trong file được ghi chú là có thể đang ở khoa gây mê, nút đổi thành "Không về…".

**Đã thử** (bản một máy, dữ liệu mẫu)

- Báo cáo có dòng chuyển mổ và mổ về; người đang ở phòng mổ không tính vào "Còn cuối kỳ"; đối chiếu khớp. Số còn cuối kỳ của ngày trước vẫn bằng số cũ đầu kỳ của ngày sau.
- Mổ về: giường cũ được chọn sẵn; giờ về sớm hơn giờ đi bị chặn; lưu đúng giờ về.
- Đi mổ rồi "Không về" (chuyển khoa hồi sức): chỉ tăng một ở "Chuyển khoa khác".
- Trốn viện: vào cột "Ra khoa khác".

**Chưa thử**

- Như 2.2-thu1: chưa thử trên máy ở khoa, chưa in giấy thật, chưa thử với tài khoản điều dưỡng thật.

**Hạn chế**

- Những lần đi mổ ghi ở bản 2.2-thu1 mà đã về thì không có giờ về, nên không vào báo cáo. Hiện máy chủ chưa có người bệnh nào nên không ảnh hưởng.

---

## 2.2-thu1 — 15/10/2026 — Báo cáo bệnh trong ngày (giao ca 7 giờ), bấm chọn bác sĩ, giờ vào/ra khoa

- **File:** `phien-ban/v2.2-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.2-thu1`.
- **Máy chủ:**
  - Quy tắc `private.ward_state_check` thêm một điều: bác sĩ không sửa được báo cáo giao ca (`thiet-lap.sql` đã cập nhật).
  - Sơ đồ chung được thêm danh sách 13 điều dưỡng lấy từ bảng tài khoản.

**Mới so với 2.1-thu1**

- **Nút "Báo cáo"** (thay nút "Danh sách ngày") mở ra hai mục: *Báo cáo bệnh trong ngày* và *Danh sách người bệnh* (như cũ).
- **Báo cáo bệnh trong ngày** theo mẫu giao ca của bác sĩ. Kỳ báo cáo từ 7:00 hôm trước đến 7:00 ngày báo cáo; mở buổi sáng là báo cáo vừa chốt, từ trưa trở đi là báo cáo của ca đang chạy. Xem lại được 45 ngày.
  1. **Tổng hợp số lượng:** Cũ đầu kỳ · Nhập mới (cấp cứu, phòng khám) · Khoa khác chuyển đến · Xuất viện · Chuyển khoa · Chuyển viện · Tử vong · Ra khoa khác (xin về) · Còn cuối kỳ. App tự tính, có dòng đối chiếu Cũ + Vào − Ra = Còn, số còn theo chuyên khoa, số lượt đi mổ.
  2. **Nhập mới/chuyển đến:** họ tên – mã, tuổi/giới, giờ vào, nơi chuyển đến, chẩn đoán, buồng/giường; điều dưỡng ghi "tình trạng và việc cần theo dõi".
  3. **Xuất viện**, rồi từng nhóm chuyển khoa, chuyển viện, tử vong, ra khoa khác; điều dưỡng ghi tình trạng, hồ sơ/hướng dẫn đã bàn giao, ghi chú.
  4. **Đêm trực và sự việc phát sinh** theo 5 nhóm (người bệnh nặng, sự cố chăm sóc, an ninh trật tự, thiết bị/điện nước, khác); nhóm không có ghi "Không ghi nhận trong ca trực".
  - **Cuối trang:** công việc cần tiếp tục, người tiếp nhận, thời điểm bàn giao, chỗ ký hai bên.
  - **Lưu, in, quyền:** ô điều dưỡng ghi tự lưu sau khi gõ, lưu theo từng ô; nếu máy khác vừa lưu thì ô vẫn được ghi lại, không phải gõ lại. In hoặc lưu PDF khổ A4. Chỉ điều dưỡng và quản trị viên ghi được; bác sĩ và tài khoản chỉ xem thì xem và in.
- **Giờ vào khoa** (bắt buộc khi nhận bệnh mới, mặc định là lúc nhận; lấy từ file a khi cập nhật bệnh mới).
- **Thời điểm ra khoa, đi mổ:** mặc định là lúc bấm, sửa được khi ghi muộn. Không cho ghi giờ ở tương lai hay sớm hơn lúc vào khoa.
- **Bác sĩ phụ trách: bấm chọn** từ danh sách của khoa; tên chưa có thì chọn "Khác (gõ tên)…".
- **Danh sách điều dưỡng** trong Cài đặt mục 3, cạnh danh sách bác sĩ; điều dưỡng tạo tài khoản mới được tự thêm vào.

**Đã thử**

- **Bản một máy, dữ liệu mẫu:**
  - Số liệu báo cáo khớp đối chiếu; số còn cuối kỳ của ngày trước bằng số cũ đầu kỳ của ngày sau.
  - Ghi tay, thêm sự việc, ghi việc cần tiếp tục: đều lưu đúng.
  - Bản in có đủ các mục và chỗ ký.
  - Nhận bệnh mới có chọn bác sĩ "Khác", giờ "7g15": lưu đúng; giờ sai (25:00) bị chặn.
  - Ra khoa ghi lùi giờ: lưu đúng; giờ sớm hơn lúc vào, giờ ở tương lai: bị chặn.
- **Bản dùng chung trên máy chủ giả lập:**
  - Máy khác lưu đúng lúc đang ghi báo cáo: phần báo cáo được ghi lại, phần của máy kia vẫn còn, không hiện cảnh báo.
  - Thao tác thường bị máy khác lưu trước: vẫn cảnh báo như cũ.
  - Tài khoản bác sĩ: báo cáo chỉ xem.
- **Cơ sở dữ liệu thật** (thử rồi hủy, không để lại dữ liệu): bác sĩ sửa báo cáo bị từ chối, bác sĩ sửa phần khác vẫn được, điều dưỡng sửa báo cáo được.

**Chưa thử**

- Chưa thử trên máy Windows 7 ở khoa, chưa in ra giấy thật, chưa thử với tài khoản điều dưỡng thật.

**Hạn chế**

- **Số liệu tính theo giờ đã ghi trên app:** nếu ra viện trên phần mềm bệnh viện mà chưa bấm ra khoa trên app thì báo cáo sẽ thiếu. Nên bấm "Cập nhật bệnh mới" trước khi in để đối chiếu.
- **Người nhận trước bản này chưa có giờ vào khoa:** tạm tính là 7:00 ngày vào, có ghi "(chưa ghi giờ)".
- **Đi mổ không tính là ra khoa:** người đang ở phòng mổ vẫn tính trong "Còn cuối kỳ", số lượt đi mổ ghi riêng.
- **Buồng/giường trong báo cáo** là vị trí hiện tại, không phải vị trí lúc 7 giờ.
- **Lịch sử ra khoa giữ 300 người gần nhất**, nên báo cáo của những ngày quá xa có thể thiếu.

---

## 2.1-thu1 — 15/10/2026 — Lấy bệnh mới từ phần mềm bệnh viện, phân khu mới, phòng dự phòng, danh sách khoa

- **File:** `phien-ban/v2.1-thu1/XepGiuong_KhoaNgoai.html` · nhãn git `v2.1-thu1`. Máy chủ: cơ sở dữ liệu và Edge Function không đổi; sơ đồ chung trên máy chủ được cập nhật phân khu mới (lúc đó chưa có người bệnh nào).

**Mới so với 2.0-thu4**

- **Phân khu mới** (bác sĩ quyết định 15/10/2026):
  - Niệu: 612 (Nam), 614 (Nữ), 610 (linh hoạt), 609 (Nam), 608 (Nữ), 607 (linh hoạt), tổng 23 giường.
  - Tiêu hóa và Thần kinh: các phòng còn lại, giới như cũ, 618 thành Nam; tổng 42 giường, kể cả 619.
  - Tạm bỏ chuyên khoa Lồng ngực – Mạch máu (ẩn khỏi lựa chọn, hồ sơ cũ vẫn giữ).
  - Kiểm tra "Niệu đủ phòng Nam/Nữ" nay chỉ xét phòng 3, 4, 6 giường.
- **Phòng dự phòng** (619): chỉ được gợi ý khi các phòng khác đã hết giường đúng giới. Có thẻ "Dự phòng" trên sơ đồ, cảnh báo khi tự chọn, nhắc chuyển ra khi có giường thường. Bật/tắt trong Cài đặt.
- **Nút "Cập nhật bệnh mới"** (máy bàn), đọc file `a.xls` (Danh sách bệnh nhân hiện diện) xuất từ phần mềm bệnh viện:
  - Nhận ra các cột theo nội dung, vì file không có dòng tiêu đề.
  - Bệnh mới mở lần lượt bảng nhận bệnh điền sẵn, gợi ý chuyên khoa theo ICD, gợi ý giường; nhiều hơn 10 người thì hiện danh sách trước, có nút đưa tất cả vào danh sách chờ.
  - Bảng đối chiếu: ca nhập tay trùng tên (gắn mã), thông tin sai khác (sửa theo bệnh viện), người không còn trong danh sách (ra khoa), người đã ra khoa nhưng vẫn còn trong danh sách.
  - Nhắc khi file cũ; Chrome/Edge nhớ file đã chọn.
- **Mã bệnh nhân** của phần mềm bệnh viện: lưu cho từng người, nhập tay được, chặn trùng mã, có trong file Excel xuất ra và tìm kiếm được.
- **Danh sách khoa:** "Khoa chuyển đến" khi nhận bệnh, "Chuyển đến khoa" (bắt buộc) khi chuyển khoa; hiện trong hồ sơ, lịch sử, file Excel. Sửa trong Cài đặt mục 4; khoa mới trong file a được tự thêm.

**Đã thử**

- **Với file thử cùng cấu trúc, tên giả** (8 người), ở bản một máy trên khổ màn hình máy bàn:
  - Bệnh mới mở lần lượt và điền sẵn đúng; lưu, bỏ qua, dừng giữa chừng đều đúng.
  - Ca nhập tay được nhận ra và gắn mã; sai năm sinh được báo và sửa; người không còn trong danh sách được báo.
  - "Đưa tất cả vào danh sách chờ" chạy đúng; khoa mới "Nội Thận" được tự thêm.
- **Phòng 619:** không nằm trong 6 gợi ý đầu khi còn giường khác; tự chọn có cảnh báo; có đề xuất "rời phòng dự phòng".
- **Chuyển khoa:** bắt buộc ghi khoa; hiện trong lịch sử.
- **Với file `a.xls` thật của khoa** (đọc trên máy này, không lưu, không gửi đi): nhận đủ 50 người; mã, năm sinh, giới, giờ vào, khoa chuyển đến khớp với file; gợi ý 31 Tiêu hóa, 17 Niệu, 2 Thần kinh.

**Chưa thử**

- Chưa thử trên máy ở khoa (Windows 7, Chrome 109), nhất là bước Chrome nhớ file a.
- Chưa thử ở bản dùng chung với tài khoản điều dưỡng thật.
- Chưa thử với file có người bệnh mới thật xen giữa người cũ.

**Hạn chế đã biết**

- Phần mềm bệnh viện không xuất chẩn đoán bằng chữ và bác sĩ phụ trách, nên chỉ có mã ICD; cần gõ thêm nếu muốn.
- Gợi ý chuyên khoa theo ICD có thể sai, ví dụ chấn thương cột sống thắt lưng S32; người nhận bệnh phải kiểm tra.
- Bộ đọc Excel tải từ internet (cdn.sheetjs.com) ở lần dùng đầu; mất mạng thì không đọc được file, vẫn nhập tay được.
- Khi đã nhập tên người bệnh thật lên bản dùng chung, dữ liệu nằm trên máy chủ Supabase ở Singapore; cần bệnh viện đồng ý.

---

## 2.0-thu4 — 14/10/2026 — Sửa cách tạo tên đăng nhập và mật khẩu ban đầu

- **File:** `phien-ban/v2.0-thu4/XepGiuong_KhoaNgoai.html` · nhãn git `v2.0-thu4`. Máy chủ (cơ sở dữ liệu, Edge Function) không đổi so với 2.0-thu3.

**Sửa so với 2.0-thu3**

- Chức danh `CKI`, `CKII`, `CK1`, `CK2` viết không có dấu chấm (vd "BS. CKII Phạm Ngọc Tảo") trước đây bị tính là một phần của tên, cho ra tên đăng nhập sai. Nay được bỏ đúng: `PNTao`.
- Người tên hai chữ cái (Vũ, Mỹ, My) có mật khẩu ban đầu `Vu@1234` chỉ 7 ký tự, bị từ chối vì dưới 8 ký tự. Nay thêm một số: `Vu@12345`.

**Đã thử:** dán danh sách 30 người của khoa (lấy từ sơ đồ tổ chức) vào mục Tài khoản trên máy chủ giả lập. Tên đăng nhập không trùng, mật khẩu đều đủ 8 ký tự, vai trò đúng; tạo đủ 29 tài khoản (một dòng `qt` chỉ thêm vào danh sách bác sĩ); 15 bác sĩ được đưa vào danh sách bác sĩ phụ trách. Chưa tạo trên máy chủ thật.

---

## 2.0-thu3 — 14/10/2026 — Đăng nhập bằng mã, phân quyền theo vai trò, dùng được trên iPhone/iPad

- **File:** `phien-ban/v2.0-thu3/` (app, `chung.html`, `icon-180.png`, `thiet-lap.sql`, `quan-ly-tai-khoan/index.ts`) · nhãn git `v2.0-thu3`
- **Dùng ở đâu:** bản dùng chung trên web (`…/chung.html`), dùng thử với dữ liệu mẫu.

**Mới so với 2.0-thu2**

- **Đăng nhập bằng mã** do quản trị viên cấp (vd `LNKhoi`), không cần email; quản trị viên vẫn dùng email.
- **Bốn vai trò:**
  - Quản trị: một người, dr.lekimlong@gmail.com.
  - Điều dưỡng: nhận bệnh, xếp và chuyển giường, đi mổ, ra khoa, sửa thông tin.
  - Bác sĩ: xem và bổ sung thông tin, không xếp giường.
  - Chỉ xem.
- **Máy chủ kiểm quyền theo nội dung thay đổi:** bác sĩ đổi giường, nhận bệnh hay cho ra khoa bị từ chối; chỉ quản trị viên đổi được phân khu và tên khoa.
- **Mục "Tài khoản" cho quản trị viên:**
  - Dán danh sách để tạo hàng loạt; app gợi ý tên đăng nhập và mật khẩu ban đầu theo quy ước `Tên@1234`.
  - In phiếu tài khoản; đổi vai trò, khóa/mở khóa, đặt lại mật khẩu.
  - Tạo bằng Edge Function `quan-ly-tai-khoan` trên máy chủ; khóa quản trị của Supabase không tới trình duyệt.
- **Bắt buộc đổi mật khẩu ở lần đăng nhập đầu** và sau mỗi lần được đặt lại; có nút "Đổi mật khẩu" cho mọi người.
- **Nếu vai trò bị đổi trong lúc đang mở app:** máy chủ từ chối, app báo, tự tải lại sơ đồ và cập nhật vai trò.
- **Giao diện màn hình hẹp:**
  - Điện thoại và iPad dọc: phòng xếp thành thẻ, không phải kéo ngang; nút và ô giường to hơn khi dùng tay chạm; chữ ô nhập 16px để iPhone không tự phóng to.
  - iPad ngang: thấy đủ sơ đồ hành lang.
  - Biểu tượng riêng khi "Thêm vào Màn hình chính".
- **Cơ sở dữ liệu:** bảng `staff` có thêm `login_id`, `must_change`, `active`; vai trò đổi từ `edit/view` sang `admin/nurse/doctor/view`; hàm kiểm quyền chuyển vào schema `private` (không gọi được qua API).

**Đã thử và chưa thử**

- **Trên cơ sở dữ liệu thật** (người dùng giả lập, hủy sau khi chạy):
  - Từng vai trò đọc và ghi đúng quyền; bác sĩ bị chặn khi đổi giường, nhận bệnh, cho ra khoa.
  - Điều dưỡng bị chặn khi đổi phân khu; không thêm được quản trị viên thứ hai; tài khoản bị khóa không đọc được gì.
  - Công cụ rà bảo mật của Supabase chỉ còn một nhắc về tính năng chặn mật khẩu đã lộ; tôi chưa bật tính năng này.
- **Phần quản lý tài khoản trên máy chủ thật:** đã thử người chưa đăng nhập và mã giả đều bị từ chối, và Supabase nhận địa chỉ nội bộ `…@khoangoai.invalid` (kiểm bằng lệnh không tạo tài khoản). **Chưa tạo tài khoản thật nào**; lần tạo đầu do quản trị viên làm.
- **Với máy chủ giả lập:**
  - Quản trị tạo hàng loạt, in phiếu, đổi vai trò, khóa, đặt lại mật khẩu.
  - Điều dưỡng đăng nhập lần đầu bị bắt đổi mật khẩu, rồi nhận bệnh được.
  - Bác sĩ chỉ thấy nút "Sửa thông tin"; tài khoản chỉ xem không sửa được gì; tài khoản bị khóa không vào được.
- **Giao diện:** đã thử bằng cách giả lập khổ màn hình iPhone (375 px), iPad dọc (768 px), iPad ngang (1180 px) trên máy tính. **Chưa thử trên iPhone, iPad thật.**

**Hạn chế đã biết**

- Mật khẩu ban đầu theo quy ước dễ đoán cho tới khi người dùng đổi.
- Không có "quên mật khẩu" tự phục vụ; phải nhờ quản trị viên.
- Các hạn chế của 2.0-thu1 vẫn còn: cần mạng; tên người bệnh trên máy chủ ở nước ngoài, chưa mã hóa.

---

## 2.0-thu2 — 13/10/2026 — Nối với dự án Supabase thật của khoa

- **File:** `phien-ban/v2.0-thu2/` (app, `chung.html`, `thiet-lap.sql`) · nhãn git `v2.0-thu2`
- **Dùng ở đâu:** để bác sĩ đăng nhập thử với dự án Supabase thật, bằng dữ liệu mẫu. Chưa dùng tại khoa.
- **Dự án Supabase:** `xep-giuong-khoa-ngoai` (mã `wcnxauujoraohokntryt`, vùng Singapore, gói miễn phí), tạo ngày 13/10/2026.

**Mới so với 2.0-thu1**

- Địa chỉ dự án và khóa công khai của khoa được đặt sẵn trong app.
- Một file chạy ba kiểu theo cách mở: mở thường là bản một máy; `chung.html` (đuôi `#chung`) là bản dùng chung có đăng nhập; `index.html` (đuôi `#mau`) là bản xem thử.
- Cài đặt có nút "Chuyển máy này sang dùng chung", không phải gõ địa chỉ và khóa.
- Hàm `my_role()` trong cơ sở dữ liệu chuyển sang chạy với quyền của người gọi, theo cảnh báo bảo mật của Supabase.

**Đã thử và chưa thử**

- Đã cài `thiet-lap.sql` vào dự án thật; công cụ rà bảo mật của Supabase không còn cảnh báo nào.
- Đã thử quy tắc bảo mật ngay trên cơ sở dữ liệu thật với ba loại người dùng giả lập (dữ liệu thử được hủy sau khi chạy): người chưa đăng nhập và người không thuộc khoa không đọc, không ghi được gì; quyền `view` đọc được, không ghi được; quyền `edit` lưu được, không xóa được sơ đồ, không tự thêm người; lưu với số version cũ bị từ chối; bản lưu đầu ngày được tạo.
- Đã gọi địa chỉ thật từ bên ngoài bằng khóa công khai: bị từ chối đúng như mong muốn; trình duyệt gọi được.
- Lúc phát hành chưa có lần đăng nhập thật nào từ app. Tài khoản đầu tiên (BS.KimLong, quyền `edit`) được cấp quyền cùng ngày; việc đăng nhập thử do bác sĩ tự làm.
- Bản web trên GitHub được cập nhật lên bản này ngày 13/10/2026; link đăng nhập: https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/chung.html
- Chưa thử trên iPad và điện thoại.

**Hạn chế đã biết:** như bản 2.0-thu1.

---

## 2.0-thu1 — 13/10/2026 — Bản thử dùng chung nhiều máy qua Supabase

- **File:** `phien-ban/v2.0-thu1/XepGiuong_KhoaNgoai.html` và `thiet-lap.sql` · nhãn git `v2.0-thu1`
- **Dùng ở đâu:** chưa dùng tại khoa. Để bác sĩ xem thử cách đăng nhập và dùng chung dữ liệu, với dữ liệu mẫu.
- **Dữ liệu:** khi chưa kết nối thì y như bản 1.0 (trong trình duyệt). Khi kết nối Supabase thì lưu trên máy chủ Supabase, không để lại trong trình duyệt.

**Mới so với 1.0**

- Màn hình đăng nhập bằng email và mật khẩu; tài khoản do người quản trị tạo trên Supabase.
- Hai loại quyền: `edit` được sửa, `view` chỉ xem và in. Quyền được kiểm tra ở cả giao diện lẫn máy chủ.
- Cả sơ đồ lưu chung một chỗ; máy khác thấy thay đổi sau khoảng 6 giây.
- Chống ghi đè: hai máy sửa cùng lúc thì máy lưu sau bị từ chối, sơ đồ tự tải lại và báo làm lại.
- Báo đỏ khi mất kết nối và tự thử lại; tự gia hạn phiên đăng nhập.
- Nhật ký ghi tên người thao tác.
- Máy chủ tự giữ một bản mỗi ngày trong 60 ngày.
- Cài đặt có mục kết nối/ngắt kết nối cho riêng từng máy; "Khôi phục từ file" dùng để đưa dữ liệu bản một máy lên.
- Chưa kết nối thì mọi thứ chạy như bản 1.0.

**Cách bật:** xem `supabase/HUONG-DAN.md`.

**Đã thử và chưa thử**

- Đã thử với một máy chủ giả lập chạy trên máy tính: đăng nhập sai/đúng, lưu, máy khác sửa, hai máy sửa cùng lúc, hết hạn phiên, máy chủ ngừng nhận, đăng xuất, tài khoản chỉ xem, tài khoản chưa được cấp quyền, ngắt kết nối. Tất cả đúng.
- **Chưa thử với Supabase thật** vì chưa có dự án. File `thiet-lap.sql` chưa được chạy lần nào.
- Chưa thử trên iPad và điện thoại.

**Hạn chế đã biết**

- Cần mạng để lưu. Thay đổi làm lúc mất mạng có thể bị bỏ nếu máy khác đã sửa trong lúc đó.
- Mỗi thao tác gửi cả sơ đồ lên máy chủ; với một khoa 65 giường thì nhẹ, nhưng không hợp để mở rộng ra nhiều khoa trong cùng một dòng dữ liệu.
- Tên người bệnh nằm trên máy chủ ở nước ngoài dưới dạng đọc được; chưa có mã hóa tại máy. Cần bệnh viện đồng ý trước khi nhập dữ liệu thật.
- Đổi mật khẩu và tạo tài khoản phải làm trong trang Supabase, chưa có trong app.

---

## 1.0 — 13/10/2026 — Bản triển khai đầu tại khoa

- **File:** `phien-ban/v1.0/XepGiuong_KhoaNgoai.html` · nhãn git `v1.0`
- **Dùng ở đâu:** một máy tính tại quầy điều dưỡng khoa Ngoại, giai đoạn đầu triển khai.
- **Dữ liệu:** lưu trong trình duyệt của máy đó, không gửi lên mạng, không cần internet.

**Có gì**

- Sơ đồ 17 phòng, 65 giường đúng vị trí thực tế; phân khu Tiêu hóa 33 giường, Niệu 32 giường.
- Khu Niệu luôn có phòng Nam và phòng Nữ cho cả bốn loại phòng 2, 3, 4, 6 giường; phòng Tiêu hóa tự tách Nam/Nữ theo người vào trước.
- Phòng 2–3 giường là phòng dịch vụ, chỉ gợi ý khi người bệnh yêu cầu.
- Gợi ý giường khi nhận bệnh; cho nằm nhờ khu kia khi hết giường và tự đề xuất chuyển về khi có giường.
- Ghi nơi nhận bệnh (cấp cứu, phòng khám, khoa khác/phòng mổ) và hình thức ra khoa (xuất viện, chuyển khoa, đi mổ, xin về, chuyển viện, tử vong).
- Đi mổ có giữ giường; mổ về trả lại giường cũ nếu còn.
- Danh sách người bệnh trong ngày: theo chuyên khoa, theo bác sĩ, theo phòng, hoặc riêng một bác sĩ; in, lưu PDF, xuất Excel; có dòng tổng hợp vào/ra/đi mổ trong ngày.
- Danh sách chờ giường, tìm kiếm, lịch sử ra khoa có hoàn tác, nhật ký thao tác.
- Tự lưu sau mỗi thao tác; mỗi ngày tự giữ một bản đầu ngày trong máy và tự tải một file sao lưu về thư mục Downloads.

**Cách cài ở máy khoa**

1. Chép file `XepGiuong_KhoaNgoai.html` vào một thư mục cố định trên máy (ví dụ `D:\XepGiuong\`).
2. Bấm đúp để mở bằng Chrome hoặc Edge; nên tạo lối tắt ra màn hình.
3. Vào Cài đặt → mục 3 để nhập danh sách bác sĩ của khoa.

**Khi nâng cấp lên bản mới:** bấm "Sao lưu ra file ngay" trước, rồi chép đè file mới vào **đúng thư mục và tên file cũ**. Dữ liệu nằm trong trình duyệt nên vẫn còn; file sao lưu là phương án dự phòng.

**Hạn chế đã biết**

- Chỉ dùng trên một máy; máy khác mở file sẽ thấy dữ liệu riêng của máy đó.
- Không chạy được khi chép file vào iPad/iPhone (chỉ xem trước được).
- Nếu trình duyệt bị xóa dữ liệu duyệt web thì mất dữ liệu trong máy; khi đó khôi phục từ file sao lưu.
- Chưa thử in ra giấy thật và chưa thử trên máy của khoa.
- Danh sách bác sĩ chưa được nhập sẵn.

---

## Trước 1.0 — 12–13/10/2026 — Các bản nháp (không phát hành)

Các bước dựng dẫn đến bản 1.0, không có bản sao riêng:

- 12/10: bản đầu tiên – sơ đồ, gợi ý giường, nằm nhờ, đề xuất chuyển, danh sách ngày.
- 12/10: đổi phân khu để Niệu có cả phòng 6 giường Nam và Nữ (616, 617).
- 12/10: thêm phòng dịch vụ, sao lưu tự động, in danh sách riêng một bác sĩ.
- 12/10: thêm nơi nhận bệnh, hình thức ra khoa, đi mổ có giữ giường, tổng hợp trong ngày.
- 13/10: đưa bản xem thử giao diện lên GitHub (https://drlekimlong-svg.github.io/xep-giuong-khoa-ngoai/), tự nạp dữ liệu mẫu.
