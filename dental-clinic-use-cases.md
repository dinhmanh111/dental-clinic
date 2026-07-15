# Đặc tả chức năng hệ thống DentalPro

Tài liệu này tổng hợp các nhóm chức năng và use case chính của hệ thống quản lý phòng khám nha khoa DentalPro.

## Thông tin thiết kế

**Tên hệ thống:** DentalPro Clinic Management

**Mục tiêu:** Xây dựng hệ thống web quản lý phòng khám nha khoa, hỗ trợ đặt lịch, tiếp đón, khám bệnh, thanh toán, báo cáo doanh thu và tính lương bác sĩ.

**Định hướng triển khai hiện tại:**

- Frontend: React, Vite, TailwindCSS, React Router.
- Backend: Node.js, Express, Prisma.
- Database: MySQL.
- Ngôn ngữ giao diện: Tiếng Việt.
- Branding: DentalPro.

**Nguyên tắc thiết kế:**

- Giữ giao diện hiện tại, không redesign toàn bộ.
- Tách mã nguồn thành component tái sử dụng.
- Mỗi màn hình có trách nhiệm rõ ràng: danh sách, chi tiết, form nhập liệu, báo cáo.
- Các thao tác thêm/sửa/xóa phải có validate phía client và phía server.
- Các nghiệp vụ tài chính như hóa đơn, thanh toán, lương phải lưu lịch sử, tránh xóa cứng dữ liệu quan trọng.

## Phân tích tổng quan dành cho triển khai web

### Các nhóm người dùng

| Vai trò | Mô tả | Quyền chính |
| --- | --- | --- |
| Admin | Quản trị hệ thống | Quản lý người dùng, bác sĩ, dịch vụ, lịch, báo cáo, lương |
| Doctor | Bác sĩ | Xem lịch khám, khám bệnh, cập nhật hồ sơ bệnh án, xem lương cá nhân nếu được cấp quyền |
| Receptionist | Lễ tân | Đăng ký lịch khám, check-in, quản lý bệnh nhân |
| Accountant | Thu ngân/Kế toán | Lập hóa đơn, ghi nhận thanh toán, xem báo cáo tài chính, xử lý lương |
| Customer | Khách hàng/Bệnh nhân | Đăng ký tài khoản, đặt lịch, xem/đổi/hủy lịch hẹn |

**Ghi chú kỹ thuật:** Backend hiện có enum `UserRole` gồm `ADMIN`, `DOCTOR`, `RECEPTIONIST`, `ACCOUNTANT`. Nếu triển khai tài khoản bệnh nhân đăng nhập độc lập, cần bổ sung role `CUSTOMER` hoặc thiết kế bảng tài khoản bệnh nhân riêng.

### Điều hướng frontend đề xuất

| Route | Màn hình | Vai trò truy cập | Ghi chú |
| --- | --- | --- | --- |
| `/login` | Đăng nhập | Tất cả | Đã có route |
| `/register` | Đăng ký | Customer | Hiện đang trỏ về `LoginPage`, nên tách `RegisterPage` khi triển khai UC 1.1 |
| `/` | Dashboard | Admin, Receptionist, Accountant, Doctor | Đã có route |
| `/patients` | Danh sách bệnh nhân | Admin, Receptionist, Doctor | Đã có route |
| `/patients/:id` | Chi tiết bệnh nhân | Admin, Receptionist, Doctor | Đã có route |
| `/appointments` | Lịch khám | Admin, Receptionist, Doctor, Customer | Đã có route |
| `/doctors` | Danh sách bác sĩ | Admin | Đã có route |
| `/doctors/:id` | Chi tiết bác sĩ | Admin, Doctor | Đã có route |
| `/treatments` | Điều trị/Hồ sơ khám | Admin, Doctor | Đã có route |
| `/treatments/:id` | Chi tiết điều trị | Admin, Doctor | Đã có route |
| `/invoices` | Hóa đơn | Admin, Accountant | Đã có route |
| `/invoices/:id` | Chi tiết hóa đơn | Admin, Accountant | Đã có route |
| `/reports` | Báo cáo doanh thu | Admin, Accountant | Đã có route |
| `/settings` | Cài đặt hệ thống | Admin | Đã có route |
| `/payroll` | Tính lương bác sĩ | Admin, Accountant | Hiện route đang dùng `ReportsPage`, nên tách `PayrollPage` khi triển khai UC4 |

### Kiến trúc màn hình chuẩn

Mỗi màn hình nghiệp vụ nên dùng cấu trúc nhất quán:

- **Header:** Tên màn hình, mô tả ngắn, hành động chính.
- **Toolbar:** Ô tìm kiếm, bộ lọc, nút xuất dữ liệu nếu có.
- **Data Table:** Danh sách dữ liệu, trạng thái, thao tác nhanh.
- **Form Drawer/Modal:** Thêm mới hoặc chỉnh sửa nhanh.
- **Detail Page:** Thông tin chi tiết, lịch sử, tab liên quan.
- **Empty State:** Thông báo khi chưa có dữ liệu.
- **Error State:** Thông báo lỗi bằng tiếng Việt, có hành động thử lại.

### API response chuẩn

Backend nên trả dữ liệu theo cấu trúc thống nhất:

```json
{
  "data": {},
  "message": "Thao tác thành công",
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100
  }
}
```

Khi có lỗi validate:

```json
{
  "message": "Dữ liệu không hợp lệ",
  "errors": [
    {
      "field": "phone",
      "message": "Số điện thoại phải có 10-11 chữ số"
    }
  ]
}
```

## Nhóm chức năng 1: Quản lý hệ thống và danh mục

Nhóm chức năng này đóng vai trò nền tảng, quản trị các thành phần cốt lõi của phần mềm như tài khoản người dùng, phân quyền truy cập, thông tin nhân sự và dịch vụ phòng khám.

### UC 1.1: Đăng ký tài khoản

**Đối tượng sử dụng:** Khách hàng/Bệnh nhân

**Mô tả:** Cho phép khách hàng mới tự tạo tài khoản cá nhân trên website phòng khám để sử dụng dịch vụ đặt lịch trực tuyến.

**Form nhập liệu:**

- Tên đăng nhập
- Email
- Mật khẩu
- Xác nhận mật khẩu
- Số điện thoại

**Quy tắc và kiểm tra tính hợp lệ:**

- Tên đăng nhập có độ dài từ 3-50 ký tự, chỉ chứa chữ cái và số.
- Mật khẩu bắt buộc từ 6 ký tự trở lên.
- Trường "Xác nhận mật khẩu" phải trùng khớp với mật khẩu.
- Số điện thoại phải đủ 10-11 chữ số.
- Hệ thống kiểm tra trùng lặp Email và Số điện thoại.
- Nếu thông tin hợp lệ, hệ thống mã hóa bảo mật mật khẩu trước khi lưu vào Cơ sở dữ liệu (DB).

### UC 1.2: Đăng nhập

**Mô tả:** Kiểm tra và xác thực danh tính để người dùng truy cập vào trang quản trị hoặc trang cá nhân dựa trên vai trò.

**Các vai trò hỗ trợ phân quyền:**

- Quản trị viên (Admin)
- Bác sĩ (Doctor)
- Nhân viên lễ tân/Thu ngân (Staff)
- Khách hàng/Bệnh nhân (Customer)

**Form nhập liệu:**

- Tên đăng nhập (Username)
- Mật khẩu (Password)

### UC 1.3: Quản lý người dùng

**Đối tượng sử dụng:** Admin

**Mô tả:** Admin thực hiện quản lý, kiểm soát toàn bộ tài khoản đăng nhập trên hệ thống phòng khám.

**Tính năng chi tiết:**

- Xem danh sách tài khoản
- Thêm mới tài khoản
- Sửa thông tin tài khoản
- Xóa tài khoản người dùng

**Dữ liệu quản lý:**

- Tên đăng nhập (Username)
- Mật khẩu (Password)
- Vai trò (Role)

### UC 1.4: Quản lý bác sĩ và nhân viên

**Đối tượng sử dụng:** Admin

**Mô tả:** Quản lý hồ sơ thông tin cá nhân và chuyên môn của đội ngũ bác sĩ/nhân viên, đồng thời liên kết hồ sơ của họ với tài khoản hệ thống tương ứng.

**Tính năng chi tiết:**

- Thêm mới hồ sơ
- Cập nhật thông tin cá nhân hoặc chuyên môn
- Xóa hồ sơ

**Dữ liệu quản lý:**

- Mã số bác sĩ
- Họ tên
- Điện thoại
- Thông tin chuyên môn
- Tài khoản liên kết

**Quy tắc nghiệp vụ:**

- Nếu Admin để trống trường "Mã số" khi thêm mới, hệ thống tự động sinh mã theo quy tắc định trước, ví dụ: `BS-001`, `BS-002`.
- Hệ thống tự động lọc danh sách thả xuống, chỉ hiển thị những tài khoản có vai trò là "Bác sĩ" chưa được liên kết với bất kỳ hồ sơ bác sĩ nào khác.

### UC 1.5: Quản lý dịch vụ và bảng giá

**Đối tượng sử dụng:** Admin

**Mô tả:** Quản lý danh mục các gói dịch vụ nha khoa và thiết lập giá tiền minh bạch theo từng mốc thời gian.

**Tính năng chi tiết:**

- Xem danh sách dịch vụ kèm giá hiện tại
- Chọn một dịch vụ để xem chi tiết lịch sử đổi giá
- Thiết lập giá mới

**Form thiết lập giá mới:**

- Giá mới
- Ngày bắt đầu áp dụng
- Ngày kết thúc (tùy chọn)
- Ghi chú

**Quy tắc nghiệp vụ:**

- Mỗi dịch vụ chỉ được có duy nhất 1 mức giá có hiệu lực tại một thời điểm.
- Giá dịch vụ nhập vào phải luôn lớn hơn 0.
- Không được phép xóa lịch sử thay đổi giá.
- Hệ thống tự động cập nhật ngày kết thúc của giá cũ nếu có giá mới chèn vào.

## Nhóm chức năng 2: Quản lý lịch khám và lịch trực

Nhóm chức năng này hỗ trợ điều phối vận hành, thiết lập thời gian biểu của phòng khám và điều phối quá trình đặt hẹn khám của bệnh nhân.

### UC 2.1: Thiết lập các ngày nghỉ

**Đối tượng sử dụng:** Admin

**Mô tả:** Thiết lập danh sách ngày phòng khám nghỉ hoặc ngày bác sĩ nghỉ phép để tránh việc bệnh nhân đăng ký trùng vào ngày không làm việc.

**Tính năng chi tiết:**

- Thêm mới ngày nghỉ
- Cập nhật thông tin ngày nghỉ
- Xóa ngày nghỉ khỏi hệ thống

**Dữ liệu quản lý:**

- Mã ngày nghỉ
- Ngày nghỉ
- Lý do nghỉ
- Phạm vi áp dụng: Toàn phòng khám hoặc từng Bác sĩ cụ thể
- Trạng thái

**Quy tắc nghiệp vụ:**

- Không được trùng lặp ngày nghỉ trong hệ thống.
- Không được phép xóa ngày nghỉ nếu ngày đó hiện đang được sử dụng trong lịch trực của bác sĩ hoặc lịch khám của bệnh nhân.

### UC 2.2: Thiết lập ca làm việc

**Đối tượng sử dụng:** Admin

**Mô tả:** Định nghĩa khung thời gian của các ca khám trong ngày nhằm phục vụ việc sắp xếp lịch làm việc.

**Tính năng chi tiết:**

- Thêm ca làm việc
- Sửa ca làm việc
- Xóa ca làm việc

**Dữ liệu quản lý:**

- Mã ca
- Tên ca
- Giờ bắt đầu
- Giờ kết thúc
- Trạng thái

**Quy tắc nghiệp vụ:**

- Giờ kết thúc bắt buộc phải lớn hơn giờ bắt đầu.
- Các ca làm việc được thiết lập không được trùng chéo khoảng thời gian với nhau.

### UC 2.3: Đăng ký lịch trực của bác sĩ

**Đối tượng sử dụng:** Admin

**Mô tả:** Phân bổ, sắp xếp ca trực làm việc hàng ngày cho từng bác sĩ tại phòng khám.

**Tính năng chi tiết:**

- Thêm mới lịch trực
- Điều chỉnh hoặc sửa đổi lịch trực
- Xóa lịch trực

**Dữ liệu chọn:**

- Chọn Bác sĩ
- Chọn Ngày trực
- Chọn Ca trực

**Quy tắc nghiệp vụ:**

- Hệ thống chặn không cho phép đăng ký lịch trực của bác sĩ vào những ngày nghỉ đã được thiết lập trước đó.

### UC 2.4: Đăng ký lịch khám

**Đối tượng sử dụng:** Bệnh nhân hoặc Lễ tân

**Mô tả:** Bệnh nhân tự đặt lịch hẹn trước qua trang web, hoặc Lễ tân nhập đặt lịch hộ cho bệnh nhân liên hệ qua tổng đài.

**Form nhập liệu:**

- Họ tên bệnh nhân
- Ngày sinh
- Giới tính
- Số điện thoại
- Địa chỉ
- Triệu chứng ban đầu
- Chọn Ngày khám
- Chọn Ca khám

**Chức năng bổ trợ: Tra cứu, đổi và hủy lịch khám**

**Tìm kiếm và lọc:**

- Tra cứu danh sách lịch hẹn khám theo Mã lịch khám, Họ tên, Số điện thoại.
- Lọc nhanh theo Ngày khám và Trạng thái lịch khám.

**Xem chi tiết:**

- Thông tin bệnh nhân
- Thông tin bác sĩ điều trị
- Ngày khám
- Ca khám
- Triệu chứng ban đầu
- Trạng thái lịch khám hiện tại

**Hành động:**

- Đổi lịch hẹn
- Hủy lịch hẹn khi có yêu cầu thay đổi từ phía bệnh nhân

## Nhóm chức năng 3: Tiếp đón và khám bệnh

Đây là nhóm chức năng lõi phục vụ quy trình chuyên môn lâm sàng diễn ra trực tiếp tại phòng khám nha khoa.

### UC 3.1: Tiếp đón người đến khám (Check-in)

**Đối tượng sử dụng:** Lễ tân

**Mô tả:** Tiếp nhận bệnh nhân khi họ đến phòng khám, xác nhận thông tin lịch hẹn hoặc thiết lập hồ sơ để đưa vào danh sách chờ khám trong ngày.

**Quy trình nghiệp vụ trên giao diện:**

1. Lễ tân xem danh sách bệnh nhân chờ khám trong ngày.
2. Đối với bệnh nhân cũ, nhập Mã bệnh nhân hoặc Số điện thoại để hệ thống tự động truy xuất hồ sơ.
3. Đối với bệnh nhân mới, hệ thống hiển thị form nhập thông tin gồm Họ tên, Ngày sinh, Giới tính, Số điện thoại, Địa chỉ.
4. Sau khi bấm lưu, hệ thống tự động sinh Mã bệnh nhân mới.
5. Lễ tân chọn Bác sĩ khám hoặc Dịch vụ khám, chọn Ca khám còn trống và nhấn nút "Check-in".

**Hệ thống xử lý:**

- Tạo phiếu khám.
- Tự động cấp Số thứ tự khám.
- Đẩy bệnh nhân vào danh sách chờ khám.
- Cập nhật số lượng chỗ trống của ca làm việc.

**Tính năng đi kèm:**

- Sửa thông tin bệnh nhân nhanh.
- Hủy check-in: xóa bệnh nhân ra khỏi danh sách chờ khám trong ngày và hoàn trả lại số lượng chỗ trong ca khám.

**Ràng buộc lỗi:**

- Ca khám đã đạt số lượng tối đa.
- Số điện thoại sai định dạng.
- Thiếu thông tin bắt buộc.
- Bệnh nhân đã thực hiện check-in trước đó trong ngày.

### UC 3.2: Khám bệnh và cập nhật hồ sơ bệnh án

**Đối tượng sử dụng:** Bác sĩ

**Mô tả:** Ghi nhận toàn bộ thông tin khám lâm sàng, chẩn đoán bệnh và ra chỉ định điều trị y tế cho bệnh nhân.

**Quy trình nghiệp vụ trên giao diện:**

1. Bác sĩ chọn một bệnh nhân từ danh sách chờ khám.
2. Hệ thống hiển thị đầy đủ Thông tin bệnh nhân, Lịch sử khám bệnh trước đó và Thông tin lịch hẹn.

**Form cập nhật hồ sơ khám:**

- Triệu chứng
- Chẩn đoán
- Dịch vụ thực hiện
- Thuốc kê đơn
- Ghi chú
- Gửi chỉ định chụp X-Quang hoặc xét nghiệm cận lâm sàng nếu cần

**Ràng buộc nghiệp vụ:**

- Khi bác sĩ nhấn nút "Lưu hồ sơ khám", hệ thống bắt buộc kiểm tra phải có thông tin Chẩn đoán.
- Phải có ít nhất một dịch vụ điều trị/khám được lựa chọn.
- Lưu thành công, trạng thái bệnh nhân tự động chuyển sang "Đã khám".

### UC 3.3: Thanh toán và lập hóa đơn

**Đối tượng sử dụng:** Thu ngân

**Mô tả:** Lập hóa đơn tính tiền và thu phí khám chữa bệnh của bệnh nhân ngay sau khi hoàn tất quy trình khám bệnh.

**Quy trình nghiệp vụ:**

1. Thu ngân bấm chọn chức năng thanh toán.
2. Hệ thống tự động truy xuất toàn bộ dữ liệu từ hồ sơ khám, gồm các dịch vụ y tế đã sử dụng và các loại thuốc đã được bác sĩ kê đơn.
3. Hệ thống hiển thị chi tiết và tính tổng số tiền cần thanh toán.

**Xử lý hệ thống:**

- Lưu dữ liệu hóa đơn.
- Cập nhật trạng thái thanh toán của bệnh nhân sang "Đã thanh toán".
- Cho phép xuất file PDF hóa đơn trực quan để in hoặc tải về máy.
- Cung cấp chức năng phụ "Hủy thanh toán" để thu ngân chuyển trạng thái về "Chưa thanh toán" khi phát hiện sai sót.

### UC 3.4: Xem báo cáo doanh thu và thống kê

**Đối tượng sử dụng:** Quản lý/Admin

**Mô tả:** Theo dõi, giám sát doanh số hoạt động định kỳ của phòng khám nha khoa.

**Bộ lọc đầu vào:**

- Theo ngày
- Theo tháng
- Theo năm
- Khoảng thời gian tùy chọn

**Thông tin đầu ra hiển thị:**

- Tổng doanh thu thu về
- Tổng số lượng hóa đơn đã xuất
- Dịch vụ được sử dụng nhiều nhất
- Biểu đồ doanh thu trực quan dạng đường hoặc cột

**Tính năng đi kèm:**

- Xuất PDF báo cáo thống kê doanh thu

**Ràng buộc kiểm tra:**

- Hệ thống báo lỗi "Khoảng thời gian không hợp lệ" nếu ngày bắt đầu lớn hơn ngày kết thúc.
- Hiển thị "Không có dữ liệu thống kê" nếu khoảng thời gian chọn không phát sinh doanh thu.

## Nhóm chức năng 4: Tính lương bác sĩ

Nhóm chức năng này hỗ trợ DentalPro thiết lập quy tắc tính tiền làm thêm, lập phiếu lương và xem các báo cáo tiền lương của bác sĩ theo tháng hoặc theo năm.

### UC 4.1: Thiết lập mức tiền cơ bản cho một giờ

**Đối tượng sử dụng:** Admin/Quản lý

**Mô tả:** Cho phép quản lý thiết lập số tiền cơ bản cho một giờ làm việc dùng trong công thức tính lương bác sĩ.

**Dữ liệu nhập:**

- Số tiền một giờ
- Ngày bắt đầu áp dụng
- Ngày kết thúc áp dụng (tùy chọn)
- Ghi chú

**Quy tắc nghiệp vụ:**

- Số tiền một giờ phải lớn hơn 0.
- Tại một thời điểm chỉ có một mức tiền cơ bản đang có hiệu lực.
- Không được xóa lịch sử thay đổi mức tiền một giờ.

### UC 4.2: Thiết lập hệ số ca làm việc các ngày trong tuần

**Đối tượng sử dụng:** Admin/Quản lý

**Mô tả:** Thiết lập hệ số ca làm việc theo từng khung giờ và từng ngày trong tuần để phản ánh ca hành chính, ngoài giờ hoặc cuối tuần.

**Dữ liệu nhập:**

- Tên ca làm việc
- Ngày áp dụng trong tuần
- Giờ bắt đầu
- Giờ kết thúc
- Hệ số ca làm việc
- Trạng thái

**Quy tắc nghiệp vụ:**

- Hệ số ca làm việc trong giờ hành chính thường là `1.0`.
- Hệ số ca ngoài giờ hành chính hoặc cuối tuần thường nằm trong khoảng `1.0` đến `1.5`.
- Giờ kết thúc phải lớn hơn giờ bắt đầu.
- Không được cấu hình trùng thời gian cho cùng một ca trong cùng một ngày.

### UC 4.3: Nhập hệ số các ca cần xử lý phức tạp trong tháng

**Đối tượng sử dụng:** Admin/Quản lý hoặc Nhân viên phụ trách lương

**Mô tả:** Ghi nhận hệ số mức độ khó của các trường hợp bệnh nhân mà bác sĩ đã xử lý trong từng ca làm việc.

**Dữ liệu nhập:**

- Tháng áp dụng
- Bác sĩ
- Ca làm việc
- Danh sách bệnh nhân
- Mức độ khó của từng bệnh nhân
- Hệ số bệnh nhân tương ứng

**Quy tắc nghiệp vụ:**

- Với ca bệnh nhân thông thường, hệ số bệnh nhân bằng `0`.
- Với ca bệnh nhân phức tạp, hệ số bệnh nhân có thể từ `0.1` đến `0.5`.
- Tổng hệ số bệnh nhân của một ca bằng tổng hệ số mức độ khó của tất cả bệnh nhân trong ca đó.
- Mỗi bệnh nhân trong cùng một ca chỉ được ghi nhận một hệ số mức độ khó.

### UC 4.4: Lập phiếu lương cho một bác sĩ trong 1 tháng

**Đối tượng sử dụng:** Admin/Quản lý hoặc Nhân viên phụ trách lương

**Mô tả:** Tính tổng tiền lương làm thêm của một bác sĩ trong một tháng dựa trên toàn bộ các ca làm việc đã được ghi nhận.

**Dữ liệu đầu vào:**

- Bác sĩ
- Tháng lập lương
- Danh sách ca làm việc trong tháng
- Hệ số bác sĩ
- Hệ số ca làm việc
- Tổng hệ số bệnh nhân theo từng ca
- Số tiền một giờ đang áp dụng

**Thông tin đầu ra:**

- Mã phiếu lương
- Thông tin bác sĩ
- Tháng lập lương
- Chi tiết từng ca làm việc
- Tiền làm thêm từng ca
- Tổng tiền lương trong tháng
- Trạng thái phiếu lương

**Quy tắc nghiệp vụ:**

- Chỉ lập phiếu lương cho các ca đã hoàn tất và có dữ liệu hợp lệ.
- Không được lập trùng phiếu lương cho cùng một bác sĩ trong cùng một tháng.
- Phiếu lương đã xác nhận chỉ được điều chỉnh thông qua chức năng hủy hoặc tạo phiếu điều chỉnh.

### UC 4.5: Báo cáo tiền lương tất cả bác sĩ trong 1 tháng

**Đối tượng sử dụng:** Admin/Quản lý

**Mô tả:** Tổng hợp tiền lương của toàn bộ bác sĩ trong một tháng để phục vụ kiểm tra, đối soát và chi trả.

**Bộ lọc đầu vào:**

- Tháng
- Năm
- Khoa/nhóm chuyên môn (tùy chọn)
- Trạng thái phiếu lương

**Thông tin đầu ra:**

- Danh sách bác sĩ
- Tổng số ca làm việc
- Tổng số giờ quy đổi
- Tổng tiền lương từng bác sĩ
- Tổng tiền lương toàn phòng khám trong tháng

**Tính năng đi kèm:**

- Xuất PDF báo cáo lương tháng
- Xuất Excel danh sách lương

### UC 4.6: Báo cáo tiền lương của một bác sĩ trong một năm

**Đối tượng sử dụng:** Admin/Quản lý hoặc Bác sĩ được phân quyền

**Mô tả:** Xem thống kê tiền lương của một bác sĩ theo từng tháng trong một năm.

**Bộ lọc đầu vào:**

- Bác sĩ
- Năm

**Thông tin đầu ra:**

- Tổng tiền lương cả năm
- Tiền lương từng tháng
- Tổng số ca làm việc trong năm
- Tổng số giờ quy đổi trong năm
- Biểu đồ lương theo tháng

**Tính năng đi kèm:**

- Xuất PDF báo cáo lương năm của bác sĩ

### UC 4.7: Báo cáo tiền lương tất cả bác sĩ trong 1 năm

**Đối tượng sử dụng:** Admin/Quản lý

**Mô tả:** Tổng hợp tiền lương của toàn bộ bác sĩ trong một năm để phục vụ quản trị chi phí nhân sự.

**Bộ lọc đầu vào:**

- Năm
- Khoa/nhóm chuyên môn (tùy chọn)

**Thông tin đầu ra:**

- Danh sách bác sĩ
- Tổng tiền lương từng bác sĩ trong năm
- Tiền lương theo từng tháng
- Tổng tiền lương toàn phòng khám trong năm
- Bác sĩ có tổng tiền lương cao nhất
- Biểu đồ so sánh lương theo tháng hoặc theo bác sĩ

**Tính năng đi kèm:**

- Xuất PDF báo cáo tổng hợp năm
- Xuất Excel dữ liệu chi tiết

### Công thức tính tiền làm thêm theo ca

Tiền làm thêm mỗi ca làm việc của một bác sĩ tại phòng khám nha khoa DentalPro được tính như sau:

```text
Tiền_làm_thêm_một_ca = Số_giờ_quy_đổi * Hệ_số_bác_sĩ * Số_tiền_một_giờ
```

Trong đó:

```text
Số_giờ_quy_đổi = Số_giờ_mỗi_ca * (Hệ_số_ca_làm_việc + Tổng_hệ_số_bệnh_nhân)
```

**Hệ số bác sĩ theo học hàm, học vị:**

| Trình độ/Học hàm | Hệ số bác sĩ |
| --- | ---: |
| Đại học | 1.3 |
| Thạc sĩ | 1.5 |
| Tiến sĩ | 1.7 |
| Phó giáo sư | 2.0 |
| Giáo sư | 2.5 |

**Hệ số ca làm việc:**

- Ca trong giờ hành chính: thường là `1.0`.
- Ca ngoài giờ hành chính hoặc cuối tuần: thường từ `1.0` đến `1.5`.

**Hệ số bệnh nhân:**

- Bệnh nhân thông thường: `0`.
- Bệnh nhân phức tạp: từ `0.1` đến `0.5`.
- Tổng hệ số bệnh nhân bằng tổng hệ số của tất cả bệnh nhân bác sĩ đã xử lý trong ca.

### Yêu cầu chương trình tính tiền theo một ca làm việc

Chương trình cần nhập dữ liệu của một ca làm việc của bác sĩ và in ra số tiền cần thanh toán cho bác sĩ trong ca đó.

**Dữ liệu cần nhập:**

- Thông tin bác sĩ: Họ tên, mã số, bằng cấp.
- Thông tin ca làm việc: Tên ca, giờ bắt đầu, giờ kết thúc, hệ số ca.
- Danh sách bệnh nhân: Họ và tên, mã số bệnh nhân, mức độ khó.
- Số tiền một giờ.

**Dữ liệu cần xử lý:**

- Xác định hệ số bác sĩ theo bằng cấp.
- Tính số giờ mỗi ca từ giờ bắt đầu và giờ kết thúc.
- Tính tổng hệ số bệnh nhân từ danh sách bệnh nhân.
- Tính số giờ quy đổi.
- Tính tiền làm thêm một ca.

**Dữ liệu cần in ra:**

- Thông tin bác sĩ
- Thông tin ca làm việc
- Danh sách bệnh nhân và hệ số mức độ khó
- Số giờ thực tế
- Số giờ quy đổi
- Số tiền một giờ
- Tổng tiền cần thanh toán

### Ví dụ tính tiền với số tiền một giờ là 200.000 VND

Giả định ca làm việc sáng là ca trong giờ hành chính nên hệ số ca làm việc bằng `1.0`. Mức bệnh nhân khó nhất có hệ số bằng `0.5`.

#### Trường hợp 1

**Dữ liệu đầu vào:**

- Bác sĩ trình độ Đại học, hệ số bác sĩ `1.3`.
- Ca sáng từ 8h đến 11h, số giờ mỗi ca là `3`.
- Hệ số ca làm việc là `1.0`.
- Có 3 bệnh nhân thông thường, mỗi bệnh nhân có hệ số `0`.
- Tổng hệ số bệnh nhân là `0`.
- Số tiền một giờ là `200.000 VND`.

**Tính toán:**

```text
Số_giờ_quy_đổi = 3 * (1.0 + 0) = 3
Tiền_làm_thêm_một_ca = 3 * 1.3 * 200.000 = 780.000 VND
```

**Kết quả:** Tiền cần thanh toán cho bác sĩ là **780.000 VND**.

#### Trường hợp 2

**Dữ liệu đầu vào:**

- Bác sĩ trình độ Giáo sư, hệ số bác sĩ `2.5`.
- Ca sáng từ 10h đến 12h, số giờ mỗi ca là `2`.
- Hệ số ca làm việc là `1.0`.
- Có 2 bệnh nhân ở mức khó nhất, mỗi bệnh nhân có hệ số `0.5`.
- Tổng hệ số bệnh nhân là `1.0`.
- Số tiền một giờ là `200.000 VND`.

**Tính toán:**

```text
Số_giờ_quy_đổi = 2 * (1.0 + 1.0) = 4
Tiền_làm_thêm_một_ca = 4 * 2.5 * 200.000 = 2.000.000 VND
```

**Kết quả:** Tiền cần thanh toán cho bác sĩ là **2.000.000 VND**.

## Thiết kế dữ liệu đề xuất

Phần này mô tả các bảng dữ liệu cần có để đáp ứng đầy đủ các use case. Một số bảng đã tồn tại trong Prisma schema hiện tại, một số bảng cần bổ sung khi triển khai các nghiệp vụ mới.

### Bảng dữ liệu hiện có

| Bảng/Model | Mục đích | Liên quan use case |
| --- | --- | --- |
| `User` | Tài khoản đăng nhập và phân quyền | UC 1.2, UC 1.3 |
| `Patient` | Hồ sơ bệnh nhân | UC 2.4, UC 3.1, UC 3.2 |
| `Doctor` | Hồ sơ bác sĩ | UC 1.4, UC 2.3, UC 3.2, UC4 |
| `Appointment` | Lịch hẹn khám | UC 2.4, UC 3.1 |
| `Treatment` | Hồ sơ điều trị | UC 3.2 |
| `Invoice` | Hóa đơn | UC 3.3, UC 3.4 |
| `Payment` | Thanh toán | UC 3.3 |
| `Payroll` | Phiếu lương tổng hợp | UC 4.4, UC 4.5, UC 4.6, UC 4.7 |

### Bảng dữ liệu cần bổ sung

#### `Service`

Quản lý danh mục dịch vụ nha khoa.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `code` | String | Mã dịch vụ, unique |
| `name` | String | Tên dịch vụ |
| `description` | Text | Mô tả |
| `status` | Enum | `ACTIVE`, `INACTIVE` |
| `createdAt` | DateTime | Ngày tạo |
| `updatedAt` | DateTime | Ngày cập nhật |

#### `ServicePrice`

Lưu lịch sử giá dịch vụ theo thời gian.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `serviceId` | Int | Liên kết dịch vụ |
| `price` | Decimal | Giá áp dụng |
| `startDate` | DateTime | Ngày bắt đầu hiệu lực |
| `endDate` | DateTime? | Ngày kết thúc hiệu lực |
| `note` | Text? | Ghi chú |

**Ràng buộc:** Một dịch vụ chỉ có một giá hiệu lực tại cùng một thời điểm.

#### `Holiday`

Quản lý ngày nghỉ của phòng khám hoặc bác sĩ.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `date` | DateTime | Ngày nghỉ |
| `reason` | String | Lý do nghỉ |
| `scope` | Enum | `CLINIC`, `DOCTOR` |
| `doctorId` | Int? | Có giá trị khi nghỉ theo bác sĩ |
| `status` | Enum | `ACTIVE`, `INACTIVE` |

#### `WorkShift`

Quản lý ca làm việc.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `code` | String | Mã ca |
| `name` | String | Tên ca |
| `startTime` | String | Giờ bắt đầu, ví dụ `08:00` |
| `endTime` | String | Giờ kết thúc, ví dụ `11:00` |
| `coefficient` | Decimal | Hệ số ca |
| `status` | Enum | `ACTIVE`, `INACTIVE` |

#### `DoctorSchedule`

Quản lý lịch trực của bác sĩ.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `doctorId` | Int | Bác sĩ |
| `workShiftId` | Int | Ca trực |
| `workDate` | DateTime | Ngày trực |
| `status` | Enum | `SCHEDULED`, `COMPLETED`, `CANCELLED` |

**Ràng buộc:** Unique theo `doctorId`, `workShiftId`, `workDate`.

#### `DoctorCoefficient`

Quản lý hệ số bác sĩ theo bằng cấp/học hàm.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `degree` | String | Bằng cấp/học hàm |
| `coefficient` | Decimal | Hệ số bác sĩ |
| `status` | Enum | `ACTIVE`, `INACTIVE` |

**Dữ liệu mặc định:**

| Bằng cấp/Học hàm | Hệ số |
| --- | ---: |
| Đại học | 1.3 |
| Thạc sĩ | 1.5 |
| Tiến sĩ | 1.7 |
| Phó giáo sư | 2.0 |
| Giáo sư | 2.5 |

#### `BaseHourlyRate`

Quản lý số tiền cơ bản cho một giờ làm việc.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `amount` | Decimal | Số tiền một giờ |
| `startDate` | DateTime | Ngày bắt đầu áp dụng |
| `endDate` | DateTime? | Ngày kết thúc áp dụng |
| `note` | Text? | Ghi chú |

#### `ShiftPatientDifficulty`

Ghi nhận hệ số bệnh nhân trong một ca làm việc.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `doctorScheduleId` | Int | Ca làm việc cụ thể |
| `patientId` | Int | Bệnh nhân |
| `difficultyLevel` | Enum | `NORMAL`, `MEDIUM`, `HARD`, `VERY_HARD` |
| `coefficient` | Decimal | Hệ số từ `0` đến `0.5` |
| `note` | Text? | Ghi chú |

#### `PayrollItem`

Lưu chi tiết từng ca trong phiếu lương.

| Trường | Kiểu dữ liệu | Ghi chú |
| --- | --- | --- |
| `id` | Int | Khóa chính |
| `payrollId` | Int | Phiếu lương |
| `doctorScheduleId` | Int | Ca làm việc |
| `actualHours` | Decimal | Số giờ thực tế |
| `shiftCoefficient` | Decimal | Hệ số ca |
| `patientCoefficientTotal` | Decimal | Tổng hệ số bệnh nhân |
| `convertedHours` | Decimal | Số giờ quy đổi |
| `doctorCoefficient` | Decimal | Hệ số bác sĩ |
| `hourlyRate` | Decimal | Số tiền một giờ |
| `amount` | Decimal | Tiền làm thêm của ca |

**Ghi chú kỹ thuật:** Model `Payroll` hiện tại chỉ có `baseSalary`, `bonus`, `deductions`, `netSalary`. Để đáp ứng UC4 theo công thức làm thêm từng ca, cần bổ sung `PayrollItem` hoặc mở rộng model hiện tại bằng bảng chi tiết.

## Thiết kế API đề xuất

Các endpoint nên đặt dưới prefix `/api`. Tất cả endpoint quản trị cần xác thực JWT và kiểm tra role.

### Auth

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Đăng ký tài khoản bệnh nhân | Public |
| `POST` | `/api/auth/login` | Đăng nhập | Public |
| `GET` | `/api/auth/me` | Lấy thông tin người dùng hiện tại | Authenticated |
| `POST` | `/api/auth/logout` | Đăng xuất | Authenticated |

### Người dùng

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `GET` | `/api/users` | Danh sách tài khoản | Admin |
| `POST` | `/api/users` | Tạo tài khoản | Admin |
| `GET` | `/api/users/:id` | Chi tiết tài khoản | Admin |
| `PUT` | `/api/users/:id` | Cập nhật tài khoản | Admin |
| `PATCH` | `/api/users/:id/status` | Khóa/mở tài khoản | Admin |

### Bác sĩ

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `GET` | `/api/doctors` | Danh sách bác sĩ | Admin, Receptionist, Doctor |
| `POST` | `/api/doctors` | Thêm bác sĩ | Admin |
| `GET` | `/api/doctors/:id` | Chi tiết bác sĩ | Admin, Doctor |
| `PUT` | `/api/doctors/:id` | Cập nhật bác sĩ | Admin |
| `PATCH` | `/api/doctors/:id/status` | Đổi trạng thái | Admin |

### Bệnh nhân và lịch khám

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `GET` | `/api/patients` | Danh sách bệnh nhân | Admin, Receptionist, Doctor |
| `POST` | `/api/patients` | Tạo bệnh nhân | Admin, Receptionist |
| `GET` | `/api/patients/:id` | Chi tiết bệnh nhân | Admin, Receptionist, Doctor |
| `PUT` | `/api/patients/:id` | Cập nhật bệnh nhân | Admin, Receptionist |
| `GET` | `/api/appointments` | Danh sách lịch khám | Admin, Receptionist, Doctor |
| `POST` | `/api/appointments` | Tạo lịch khám | Admin, Receptionist, Customer |
| `PUT` | `/api/appointments/:id` | Đổi lịch khám | Admin, Receptionist, Customer |
| `PATCH` | `/api/appointments/:id/cancel` | Hủy lịch khám | Admin, Receptionist, Customer |
| `PATCH` | `/api/appointments/:id/check-in` | Check-in bệnh nhân | Receptionist |

### Điều trị và hóa đơn

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `GET` | `/api/treatments` | Danh sách hồ sơ điều trị | Admin, Doctor |
| `POST` | `/api/treatments` | Tạo hồ sơ điều trị | Doctor |
| `PUT` | `/api/treatments/:id` | Cập nhật hồ sơ điều trị | Doctor |
| `PATCH` | `/api/treatments/:id/complete` | Hoàn tất điều trị | Doctor |
| `GET` | `/api/invoices` | Danh sách hóa đơn | Admin, Accountant |
| `POST` | `/api/invoices` | Lập hóa đơn | Accountant |
| `POST` | `/api/invoices/:id/payments` | Ghi nhận thanh toán | Accountant |
| `PATCH` | `/api/invoices/:id/void` | Hủy hóa đơn | Admin, Accountant |

### Tính lương

| Method | Endpoint | Mục đích | Role |
| --- | --- | --- | --- |
| `GET` | `/api/payroll/base-hourly-rates` | Danh sách mức tiền một giờ | Admin, Accountant |
| `POST` | `/api/payroll/base-hourly-rates` | Thiết lập mức tiền một giờ | Admin |
| `GET` | `/api/payroll/doctor-coefficients` | Danh sách hệ số bác sĩ | Admin, Accountant |
| `POST` | `/api/payroll/doctor-coefficients` | Thêm hệ số bác sĩ | Admin |
| `GET` | `/api/work-shifts` | Danh sách ca làm việc | Admin, Receptionist |
| `POST` | `/api/work-shifts` | Tạo ca làm việc | Admin |
| `GET` | `/api/doctor-schedules` | Danh sách lịch trực | Admin, Doctor |
| `POST` | `/api/doctor-schedules` | Đăng ký lịch trực | Admin |
| `POST` | `/api/doctor-schedules/:id/patient-difficulties` | Nhập hệ số bệnh nhân trong ca | Admin, Accountant |
| `POST` | `/api/payroll/generate` | Lập phiếu lương tháng cho bác sĩ | Admin, Accountant |
| `GET` | `/api/payroll` | Danh sách phiếu lương | Admin, Accountant |
| `GET` | `/api/payroll/:id` | Chi tiết phiếu lương | Admin, Accountant, Doctor |
| `PATCH` | `/api/payroll/:id/confirm` | Xác nhận phiếu lương | Admin |
| `PATCH` | `/api/payroll/:id/cancel` | Hủy phiếu lương | Admin |
| `GET` | `/api/payroll/reports/monthly` | Báo cáo lương tất cả bác sĩ trong tháng | Admin, Accountant |
| `GET` | `/api/payroll/reports/doctor-yearly` | Báo cáo lương một bác sĩ trong năm | Admin, Accountant, Doctor |
| `GET` | `/api/payroll/reports/yearly` | Báo cáo lương tất cả bác sĩ trong năm | Admin, Accountant |

## Thiết kế frontend theo component

### Component dùng chung

| Component | Mục đích |
| --- | --- |
| `PageShell` | Layout chung cho trang quản trị |
| `DataTable` | Bảng dữ liệu có phân trang, loading, empty state |
| `SearchInput` | Ô tìm kiếm có debounce |
| `FilterBar` | Khu vực lọc dữ liệu |
| `StatusBadge` | Hiển thị trạng thái bằng nhãn màu |
| `ConfirmDialog` | Xác nhận hành động quan trọng |
| `FormField` | Trường nhập liệu chuẩn hóa label/error |
| `CurrencyInput` | Nhập số tiền |
| `DateRangePicker` | Chọn khoảng thời gian báo cáo |
| `ExportButton` | Xuất PDF/Excel |

### Component cho UC4

| Component | Mục đích |
| --- | --- |
| `PayrollPage` | Trang chính tính lương |
| `HourlyRateSettings` | Thiết lập mức tiền một giờ |
| `DoctorCoefficientTable` | Quản lý hệ số bác sĩ |
| `WorkShiftCoefficientForm` | Thiết lập hệ số ca làm việc |
| `PatientDifficultyEditor` | Nhập hệ số bệnh nhân phức tạp theo ca |
| `PayrollGenerateForm` | Lập phiếu lương cho bác sĩ trong tháng |
| `PayrollDetail` | Xem chi tiết phiếu lương |
| `PayrollMonthlyReport` | Báo cáo lương tất cả bác sĩ trong tháng |
| `DoctorYearlyPayrollReport` | Báo cáo lương một bác sĩ trong năm |
| `PayrollYearlyReport` | Báo cáo lương tất cả bác sĩ trong năm |

### Luồng màn hình UC4

1. Admin vào `/payroll`.
2. Chọn tab "Cấu hình" để thiết lập số tiền một giờ, hệ số bác sĩ và hệ số ca.
3. Chọn tab "Hệ số bệnh nhân" để nhập mức độ khó theo từng ca đã hoàn tất.
4. Chọn tab "Lập phiếu lương", chọn bác sĩ, tháng, năm.
5. Hệ thống hiển thị danh sách ca hợp lệ và tính thử tổng tiền.
6. Admin xác nhận tạo phiếu lương.
7. Kế toán hoặc Admin xem báo cáo theo tháng/năm và xuất file khi cần.

## Quy tắc validate chi tiết

### Validate chung

- Trường bắt buộc không được để trống.
- Số điện thoại phải có 10-11 chữ số.
- Email phải đúng định dạng.
- Ngày bắt đầu không được lớn hơn ngày kết thúc.
- Số tiền, hệ số, số giờ phải là số dương.
- Các thao tác xóa dữ liệu nghiệp vụ quan trọng nên chuyển sang trạng thái `INACTIVE`, `CANCELLED` hoặc `VOID`.

### Validate UC4

- Số tiền một giờ phải lớn hơn `0`.
- Hệ số bác sĩ phải lớn hơn `0`.
- Hệ số ca làm việc phải nằm trong khoảng `1.0` đến `1.5`, trừ khi Admin có quyền cấu hình ngoại lệ.
- Hệ số bệnh nhân phải nằm trong khoảng `0` đến `0.5`.
- Ca làm việc phải có giờ kết thúc lớn hơn giờ bắt đầu.
- Một bác sĩ không được có hai lịch trực trùng cùng ngày và cùng ca.
- Không được lập phiếu lương khi thiếu mức tiền một giờ đang hiệu lực.
- Không được lập phiếu lương khi bác sĩ chưa có hệ số bằng cấp/học hàm.
- Không được lập trùng phiếu lương cho cùng bác sĩ, cùng tháng, cùng năm.
- Phiếu lương đã thanh toán không được sửa trực tiếp.

## Trạng thái nghiệp vụ

### Trạng thái lịch khám

| Trạng thái | Ý nghĩa |
| --- | --- |
| `SCHEDULED` | Đã đặt lịch |
| `CONFIRMED` | Đã xác nhận |
| `COMPLETED` | Đã khám xong |
| `CANCELLED` | Đã hủy |

### Trạng thái điều trị

| Trạng thái | Ý nghĩa |
| --- | --- |
| `PLANNED` | Đã lên kế hoạch |
| `IN_PROGRESS` | Đang điều trị |
| `COMPLETED` | Hoàn tất |
| `CANCELLED` | Đã hủy |

### Trạng thái hóa đơn

| Trạng thái | Ý nghĩa |
| --- | --- |
| `DRAFT` | Nháp |
| `UNPAID` | Chưa thanh toán |
| `PARTIALLY_PAID` | Thanh toán một phần |
| `PAID` | Đã thanh toán |
| `VOID` | Đã hủy |

### Trạng thái phiếu lương

| Trạng thái | Ý nghĩa |
| --- | --- |
| `PENDING` | Chờ xác nhận |
| `PAID` | Đã chi trả |
| `CANCELLED` | Đã hủy |

## Tiêu chí nghiệm thu

### Nghiệm thu quản lý hệ thống

- Admin tạo, sửa, khóa/mở tài khoản thành công.
- Hệ thống phân quyền đúng theo vai trò.
- Người dùng không có quyền không truy cập được màn hình quản trị.
- Tài khoản đăng ký mới không được trùng email hoặc số điện thoại.

### Nghiệm thu lịch khám và tiếp đón

- Lễ tân tạo lịch khám, đổi lịch, hủy lịch thành công.
- Hệ thống không cho đặt lịch vào ngày nghỉ.
- Check-in tạo được phiếu khám và đưa bệnh nhân vào danh sách chờ.
- Không cho check-in trùng một bệnh nhân trong cùng ngày.

### Nghiệm thu khám bệnh và thanh toán

- Bác sĩ lưu hồ sơ khám khi có chẩn đoán và ít nhất một dịch vụ.
- Thu ngân lập hóa đơn từ hồ sơ khám đã hoàn tất.
- Thanh toán cập nhật đúng trạng thái hóa đơn.
- Báo cáo doanh thu hiển thị đúng theo khoảng thời gian lọc.

### Nghiệm thu tính lương bác sĩ

- Admin thiết lập được số tiền một giờ và hệ số bác sĩ.
- Admin thiết lập được hệ số ca làm việc theo ngày/giờ.
- Hệ thống tính đúng số giờ quy đổi theo công thức.
- Hệ thống tính đúng tiền làm thêm từng ca.
- Hệ thống lập phiếu lương tháng cho một bác sĩ và không cho lập trùng.
- Báo cáo lương tháng hiển thị đủ tất cả bác sĩ.
- Báo cáo lương năm của một bác sĩ hiển thị đủ 12 tháng.
- Báo cáo lương năm toàn phòng khám tổng hợp đúng theo từng bác sĩ.
- Kết quả ví dụ trong tài liệu phải khớp:
  - Bác sĩ Đại học, ca 8h-11h, 3 bệnh nhân thường: `780.000 VND`.
  - Bác sĩ Giáo sư, ca 10h-12h, 2 bệnh nhân khó nhất: `2.000.000 VND`.

## Kế hoạch triển khai đề xuất

### Giai đoạn 1: Hoàn thiện nền tảng

- Chuẩn hóa auth, role và protected routes.
- Tách `RegisterPage` khỏi `LoginPage`.
- Chuẩn hóa component dùng chung: table, form, dialog, filter, badge.
- Hoàn thiện validate backend cho các module hiện có.

### Giai đoạn 2: Hoàn thiện nghiệp vụ phòng khám

- Bổ sung quản lý dịch vụ và lịch sử giá dịch vụ.
- Bổ sung quản lý ngày nghỉ và ca làm việc.
- Hoàn thiện check-in, danh sách chờ khám.
- Hoàn thiện luồng khám bệnh đến lập hóa đơn.

### Giai đoạn 3: Triển khai tính lương bác sĩ

- Bổ sung bảng dữ liệu UC4 vào Prisma schema.
- Tạo module backend cho hourly rate, doctor coefficient, work shift, doctor schedule, payroll item.
- Tạo `PayrollPage` và các component con.
- Tách route `/payroll` khỏi `ReportsPage`.
- Thêm báo cáo lương tháng/năm và xuất file.

### Giai đoạn 4: Kiểm thử và bàn giao

- Kiểm thử validate form.
- Kiểm thử phân quyền theo role.
- Kiểm thử công thức tính lương bằng dữ liệu mẫu.
- Kiểm thử báo cáo doanh thu và báo cáo lương.
- Kiểm thử responsive trên desktop và mobile.

## Checklist kỹ thuật trước khi hoàn thành

- Giao diện hiển thị tiếng Việt nhất quán.
- Sidebar có đủ menu cho các nhóm chức năng đã triển khai.
- Route không bị trùng hoặc trỏ sai page.
- API có validate input đầy đủ.
- API có xử lý lỗi thống nhất.
- Prisma schema có unique/index cho các dữ liệu cần chống trùng.
- Các thao tác tài chính có lưu lịch sử.
- Các báo cáo có trạng thái loading, empty và error.
- Build frontend không lỗi.
- Lint frontend/backend không lỗi.
- Seed data có đủ bác sĩ, bệnh nhân, lịch khám, hóa đơn và dữ liệu lương mẫu.
