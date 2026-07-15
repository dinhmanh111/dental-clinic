# Checklist tính năng DentalPro

Tài liệu này đối chiếu yêu cầu trong `dental-clinic-use-cases.md` / `dental-clinic-use-cases.pdf` với code hiện tại của dự án DentalPro.

## Quy ước trạng thái

| Trạng thái | Ý nghĩa |
| --- | --- |
| `Hoàn thành tốt` | Đã có backend, frontend, route, phân quyền và luồng sử dụng chính hoạt động tương đối đầy đủ. |
| `Đã có, cần hoàn thiện` | Đã có một phần chức năng nhưng còn thiếu nghiệp vụ nâng cao, UI chuyên sâu, validation, báo cáo, xuất file hoặc dữ liệu phụ trợ. |
| `Chưa hoàn thành` | Chưa có màn hình hoặc API đủ dùng cho use case. |
| `Còn sót` | Chức năng được nhắc trong yêu cầu nhưng hiện chưa được triển khai rõ ràng. |

## Tổng quan nhanh

| Nhóm chức năng | Mức độ hiện tại | Nhận xét |
| --- | --- | --- |
| Quản lý hệ thống và danh mục | `Đã có, cần hoàn thiện` | Đã có auth, users, doctors, services, settings, customer account liên kết bệnh nhân. Còn thiếu một số rule nâng cao. |
| Quản lý lịch khám và lịch trực | `Đã có, cần hoàn thiện` | Đã có appointments, holidays, work shifts, doctor schedules. Cần hoàn thiện lọc nâng cao, giới hạn chỗ, lịch trực chi tiết hơn. |
| Tiếp đón và khám bệnh | `Đã có, cần hoàn thiện` | Đã có check-in, hàng chờ hôm nay, số thứ tự, treatments, dental chart, invoices/payments. Chưa có thuốc, X-quang và capacity đầy đủ. |
| Tính lương bác sĩ | `Đã có, cần hoàn thiện` | Đã có payroll settings, generate, monthly/yearly reports. Công thức hiện đang theo base salary/treatment/overtime, chưa khớp hoàn toàn công thức hệ số bác sĩ + hệ số bệnh nhân trong tài liệu cũ. |
| Dashboard và báo cáo | `Hoàn thành tốt` | Dashboard dùng dữ liệu thật, nhiều chart, reports API. Cần xuất PDF/Excel thật nếu muốn hoàn chỉnh production. |
| Phân quyền và bảo mật | `Đã có, cần hoàn thiện` | Đã có JWT, auth context, role middleware, 403, ACCOUNTANT/CUSTOMER routing. Cần hardening thêm cho production. |

## Checklist chi tiết theo use case

### UC 1.1. Đăng ký tài khoản

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Route `/register` public | `Hoàn thành tốt` | Có `RegisterPage` và route public. |
| API `POST /api/auth/register` | `Hoàn thành tốt` | Có backend auth register, mã hóa mật khẩu. |
| Validate email, password, số điện thoại | `Hoàn thành tốt` | Có validate backend/frontend cho name, email, password và phone khi register. |
| Đăng ký khách hàng/bệnh nhân tự phục vụ | `Hoàn thành tốt` | Register tạo `CUSTOMER` và tự tạo/liên kết hồ sơ `Patient`. |
| Kiểm tra trùng email/số điện thoại | `Hoàn thành tốt` | Backend kiểm tra trùng email user và trùng email/số điện thoại bệnh nhân khi register. |

### UC 1.2. Đăng nhập

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Trang đăng nhập | `Hoàn thành tốt` | Có `LoginPage`. |
| API login | `Hoàn thành tốt` | Có JWT, payload gồm id/email/name/role/doctorId/patientId. |
| Lưu phiên đăng nhập frontend | `Hoàn thành tốt` | Có auth context, localStorage token/user. |
| Redirect theo role | `Hoàn thành tốt` | Có protected routes và 403. |
| Logout | `Hoàn thành tốt` | Có nút logout trên top navbar. |

### UC 1.3. Quản lý người dùng

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách user | `Hoàn thành tốt` | Có `/settings` và backend `/api/users`. |
| Thêm user | `Hoàn thành tốt` | Có API và UI settings. |
| Sửa user | `Hoàn thành tốt` | Có API update. |
| Khóa/mở user | `Hoàn thành tốt` | Có `PATCH /api/users/:id/status`. |
| Xóa user | `Còn sót` | Tài liệu yêu cầu xóa, hiện thiên về khóa/mở để an toàn hơn. |
| Liên kết user bác sĩ | `Đã có, cần hoàn thiện` | Model `User.doctorId` có. Cần UI liên kết rõ hơn khi tạo/sửa user. |

### UC 1.4. Quản lý bác sĩ và nhân viên

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách bác sĩ | `Hoàn thành tốt` | Có `DoctorsPage`, filter tất cả/đang hoạt động/tạm nghỉ. |
| Thêm/sửa bác sĩ | `Hoàn thành tốt` | Có modal thêm/sửa và validate. |
| Xóa bác sĩ | `Hoàn thành tốt` | Có chặn xóa khi đã có lịch hẹn/điều trị/lương. |
| Chi tiết bác sĩ | `Hoàn thành tốt` | Có `DoctorDetailPage`. |
| Tự sinh mã bác sĩ | `Đã có, cần hoàn thiện` | Frontend tự sinh theo timestamp; nên chuyển về backend theo sequence `BS-001`. |
| Liên kết tài khoản bác sĩ | `Đã có, cần hoàn thiện` | DB có quan hệ, nhưng UI quản lý liên kết chưa thật rõ. |

### UC 1.5. Quản lý dịch vụ và bảng giá

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách dịch vụ | `Hoàn thành tốt` | Có backend `/api/services`, frontend settings. |
| Thêm/sửa dịch vụ | `Hoàn thành tốt` | Có API và UI. |
| Thêm lịch sử giá | `Hoàn thành tốt` | Có `ServicePrice`. |
| Chỉ một giá hiệu lực tại một thời điểm | `Hoàn thành tốt` | Backend tự đóng giá cũ khi thêm giá mới và chặn overlap không hợp lệ. |
| Không xóa lịch sử giá | `Hoàn thành tốt` | Không có route xóa lịch sử giá; dữ liệu giá được lưu theo version. |

## Nhóm 2. Quản lý lịch khám và lịch trực

### UC 2.1. Thiết lập ngày nghỉ

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API ngày nghỉ | `Hoàn thành tốt` | Có module `holidays`. |
| Thêm/sửa/xóa ngày nghỉ | `Đã có, cần hoàn thiện` | Có API; UI nằm trong settings nếu đã nối đầy đủ. |
| Ngày nghỉ toàn phòng khám/từng bác sĩ | `Hoàn thành tốt` | Model có `scope` và `doctorId`. |
| Chặn đặt lịch vào ngày nghỉ | `Hoàn thành tốt` | Appointment controller có `ensureNoHoliday`. |
| Chặn xóa ngày nghỉ đang sử dụng | `Hoàn thành tốt` | Backend kiểm tra lịch trực và lịch hẹn chưa hủy trước khi xóa/thiết lập ngày nghỉ. |

### UC 2.2. Thiết lập ca làm việc

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API ca làm việc | `Hoàn thành tốt` | Có module `work-shifts`. |
| Thêm/sửa ca | `Hoàn thành tốt` | Có API. |
| Xóa ca | `Đã có, cần hoàn thiện` | Cần kiểm tra chặn xóa nếu đã dùng trong lịch trực. |
| Validate giờ kết thúc > giờ bắt đầu | `Hoàn thành tốt` | Có validation. |
| Chặn trùng chéo ca | `Hoàn thành tốt` | Backend kiểm tra overlap thời gian giữa các ca `ACTIVE`. |

### UC 2.3. Đăng ký lịch trực bác sĩ

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API lịch trực | `Hoàn thành tốt` | Có module `doctor-schedules`. |
| Thêm/sửa/xóa lịch trực | `Đã có, cần hoàn thiện` | Có API, UI chưa nổi bật thành trang riêng. |
| Chặn trùng bác sĩ-ca-ngày | `Hoàn thành tốt` | Prisma unique theo `doctorId, workShiftId, workDate`. |
| Chặn lịch trực vào ngày nghỉ | `Đã có, cần hoàn thiện` | Cần kiểm tra module doctor-schedules đã dùng holiday rule chưa. |

### UC 2.4. Đăng ký lịch khám

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách lịch hẹn | `Hoàn thành tốt` | Có `AppointmentsPage`. |
| Tạo lịch hẹn | `Hoàn thành tốt` | Có API và UI. |
| Sửa/đổi lịch hẹn | `Hoàn thành tốt` | Có API update. |
| Hủy lịch hẹn | `Hoàn thành tốt` | Có cancel; khách hàng chỉ hủy lịch của chính mình. |
| Lọc theo trạng thái/ngày | `Đã có, cần hoàn thiện` | Cần kiểm tra UI có đủ filter theo ngày/trạng thái chưa. |
| Tra cứu theo mã/họ tên/SĐT | `Đã có, cần hoàn thiện` | Search hiện có ở một số trang, cần chuẩn hóa trong AppointmentsPage. |
| Bệnh nhân tự đặt lịch public | `Hoàn thành tốt` | Khách hàng đăng nhập bằng role `CUSTOMER` có thể xem, đặt, đổi, hủy lịch của chính mình ở trang lịch hẹn. |
| Chọn ca khám còn trống | `Còn sót` | Chưa có capacity/slot management rõ ràng. |

## Nhóm 3. Tiếp đón và khám bệnh

### UC 3.1. Tiếp đón người đến khám/check-in

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API check-in lịch hẹn | `Hoàn thành tốt` | Có `PATCH /api/appointments/:id/check-in`. |
| Chặn check-in lịch đã hủy | `Hoàn thành tốt` | Có rule backend. |
| Chặn bệnh nhân check-in trùng trong ngày | `Hoàn thành tốt` | Có kiểm tra duplicate. |
| Danh sách bệnh nhân chờ khám trong ngày | `Hoàn thành tốt` | Có API `/api/appointments/queue/today` và panel hàng chờ hôm nay trên trang lịch hẹn. |
| Tự cấp số thứ tự khám | `Hoàn thành tốt` | API trả `queueNumber` theo thứ tự lịch hẹn trong ngày. |
| Cập nhật số lượng chỗ trống ca khám | `Còn sót` | Chưa có capacity. |
| Hủy check-in và hoàn trả slot | `Còn sót` | Chưa có luồng hoàn chỉnh. |

### UC 3.2. Khám bệnh và cập nhật hồ sơ bệnh án

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách hồ sơ điều trị | `Hoàn thành tốt` | Có `TreatmentsPage`. |
| Thêm/sửa hồ sơ điều trị | `Hoàn thành tốt` | Có API, UI, validation. |
| Chi tiết điều trị | `Hoàn thành tốt` | Có `TreatmentDetailPage`. |
| Liên kết bệnh nhân/bác sĩ | `Hoàn thành tốt` | Model `Treatment` có `patientId`, `doctorId`. |
| Số răng điều trị | `Hoàn thành tốt` | Có `toothNumber` và dental chart 32 răng ở patient detail. |
| Lịch sử điều trị theo răng | `Hoàn thành tốt` | Patient detail lọc theo răng. |
| Bắt buộc chẩn đoán và dịch vụ | `Đã có, cần hoàn thiện` | Có description JSON, nhưng cần rule chẩn đoán/dịch vụ chặt hơn. |
| Thuốc kê đơn | `Còn sót` | Chưa có model prescription/medicine. |
| Chỉ định X-quang/cận lâm sàng | `Còn sót` | Chưa có model/file/upload/ordering. |
| Tự chuyển trạng thái bệnh nhân sang đã khám | `Còn sót` | Chưa có trạng thái patient/treatment flow đủ rõ. |

### UC 3.3. Thanh toán và lập hóa đơn

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Danh sách hóa đơn | `Hoàn thành tốt` | Có `InvoicesPage`. |
| Chi tiết hóa đơn | `Hoàn thành tốt` | Có `InvoiceDetailPage`. |
| Lập hóa đơn nhiều dòng | `Hoàn thành tốt` | Notes lưu items JSON. |
| Thanh toán hóa đơn | `Hoàn thành tốt` | Có `Payment`, trạng thái `UNPAID/PARTIALLY_PAID/PAID`. |
| Chặn thanh toán vượt số dư | `Hoàn thành tốt` | Đã cải thiện trước đó. |
| Hiển thị số dư còn lại | `Hoàn thành tốt` | Có remaining balance. |
| Hủy hóa đơn | `Hoàn thành tốt` | Dùng status `VOID`. |
| Xuất PDF hóa đơn | `Còn sót` | Chưa có export PDF thật. |
| Tự truy xuất dịch vụ từ hồ sơ khám | `Đã có, cần hoàn thiện` | Có liên kết treatment records nhưng chưa tự động hóa đầy đủ. |

### UC 3.4. Báo cáo doanh thu và thống kê

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API báo cáo | `Hoàn thành tốt` | Có `/api/reports/summary`. |
| Doanh thu theo tháng/năm | `Hoàn thành tốt` | Có reports page/chart. |
| Thống kê lịch hẹn | `Hoàn thành tốt` | Có appointment statistics. |
| Hiệu suất bác sĩ | `Hoàn thành tốt` | Có doctor performance. |
| Thống kê điều trị | `Hoàn thành tốt` | Có treatment statistics. |
| Biểu đồ trực quan | `Hoàn thành tốt` | Có nhiều chart dashboard/reports. |
| Xuất PDF báo cáo | `Đã có, cần hoàn thiện` | Có nút `window.print`, chưa phải export PDF chuyên nghiệp. |
| Validate khoảng thời gian không hợp lệ | `Hoàn thành tốt` | Backend reject `startDate > endDate` ở reports validation. |

## Nhóm 4. Tính lương bác sĩ

### UC 4.1. Thiết lập mức tiền cơ bản cho một giờ

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API settings payroll | `Hoàn thành tốt` | Có `GET/PUT /api/payroll/settings`. |
| Form cấu hình frontend | `Hoàn thành tốt` | Có trong `PayrollPage`. |
| Validate số tiền > 0 | `Hoàn thành tốt` | Có zod validation. |
| Lưu lịch sử mức tiền | `Đã có, cần hoàn thiện` | Có `BaseHourlyRate`, nhưng UI history chưa rõ. |

### UC 4.2. Thiết lập hệ số ca làm việc các ngày trong tuần

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Hệ số theo ngày trong tuần | `Hoàn thành tốt` | Có trong payroll settings. |
| Work shift coefficient | `Hoàn thành tốt` | Có `WorkShift.coefficient`. |
| Validate hệ số | `Hoàn thành tốt` | Có nonnegative validation. |
| Chặn trùng khung giờ theo ngày | `Còn sót` | Chưa có rule overlap sâu. |

### UC 4.3. Hệ số ca/bệnh nhân phức tạp

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Model `ShiftPatientDifficulty` | `Hoàn thành tốt` | Có model và unique patient per schedule. |
| API ghi nhận độ khó bệnh nhân | `Hoàn thành tốt` | Có `/doctor-schedules/:id/patient-difficulties`. |
| UI nhập hệ số bệnh nhân phức tạp | `Đã có, cần hoàn thiện` | UI payroll hiện chuyển sang treatment coefficients, chưa nổi bật form hệ số bệnh nhân theo ca như tài liệu cũ. |
| Validate hệ số 0-0.5 | `Đã có, cần hoàn thiện` | Cần kiểm tra validation backend có max 0.5 chưa. |

### UC 4.4. Lập phiếu lương một bác sĩ trong một tháng

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API generate payroll | `Hoàn thành tốt` | Có `POST /api/payroll/generate`. |
| Form chọn bác sĩ/tháng/năm | `Hoàn thành tốt` | Có trong frontend. |
| Chặn tạo lại phiếu đã PAID | `Hoàn thành tốt` | Backend có rule. |
| Tính base salary/treatment bonus/overtime | `Hoàn thành tốt` | Đang dùng công thức mới theo yêu cầu gần đây. |
| Công thức cũ theo hệ số bác sĩ + hệ số bệnh nhân | `Đã có, cần hoàn thiện` | Các trường legacy còn có, nhưng công thức hiện không khớp 100% tài liệu UC4 ban đầu. |
| Chi tiết từng ca | `Hoàn thành tốt` | Có `PayrollItem`. |

### UC 4.5. Báo cáo lương tất cả bác sĩ trong một tháng

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API monthly payroll | `Hoàn thành tốt` | Có `GET /api/payroll/monthly`. |
| Dashboard payroll cards | `Hoàn thành tốt` | Tổng lương, bác sĩ đã lập, treatment bonus, overtime. |
| Bảng lương tháng | `Hoàn thành tốt` | Có table. |
| Filter khoa/trạng thái | `Còn sót` | Chưa có lọc chuyên khoa/trạng thái nâng cao. |
| Xuất PDF/Excel | `Còn sót` | Chưa có export thật. |

### UC 4.6. Báo cáo lương một bác sĩ trong một năm

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API yearly by doctor | `Hoàn thành tốt` | Có `GET /api/payroll/doctors/:doctorId/yearly`. |
| UI chọn bác sĩ/năm | `Hoàn thành tốt` | Có trong PayrollPage. |
| Hiển thị từng tháng | `Hoàn thành tốt` | Có monthly cards. |
| Biểu đồ lương theo tháng | `Đã có, cần hoàn thiện` | Hiện là cards; nên bổ sung chart. |
| Xuất PDF | `Còn sót` | Chưa có. |

### UC 4.7. Báo cáo lương tất cả bác sĩ trong một năm

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| API yearly all doctors | `Hoàn thành tốt` | Có `GET /api/payroll/yearly`. |
| UI bảng tổng hợp năm | `Hoàn thành tốt` | Có table yearly report. |
| Tổng lương toàn phòng khám | `Hoàn thành tốt` | Có totalSalary. |
| Bác sĩ có lương cao nhất | `Đã có, cần hoàn thiện` | Có thể suy ra từ data, UI chưa highlight riêng. |
| Biểu đồ so sánh | `Còn sót` | Chưa có chart lương năm. |
| Xuất PDF/Excel | `Còn sót` | Chưa có. |

## Dashboard và UX chung

| Hạng mục | Trạng thái | Ghi chú |
| --- | --- | --- |
| Dashboard dữ liệu thật | `Hoàn thành tốt` | Có `/api/dashboard/summary`. |
| Cards tổng quan click được | `Hoàn thành tốt` | Cards điều hướng sang patients/appointments/reports/doctors. |
| Chart nhiều kiểu | `Hoàn thành tốt` | Có area line, rounded bar, donut, horizontal ranking. |
| Top doctors/top services/recent activity | `Hoàn thành tốt` | Có backend và frontend. |
| Loading/empty/error states | `Hoàn thành tốt` | Có components dùng chung. |
| Responsive mobile | `Đã có, cần hoàn thiện` | Có bottom nav, responsive layout. Cần test thủ công thêm trên nhiều viewport. |
| Toast notifications | `Hoàn thành tốt` | Có toast. |
| Confirm delete dialogs | `Hoàn thành tốt` | Có ở nhiều trang chính. |
| 403/404 pages | `Hoàn thành tốt` | Có `ForbiddenPage`, `NotFoundPage`. |

## Phân quyền hiện tại

| Vai trò | Trạng thái | Ghi chú |
| --- | --- | --- |
| ADMIN | `Hoàn thành tốt` | Full access phần lớn module. |
| RECEPTIONIST | `Hoàn thành tốt` | Patients, appointments, invoices, dashboard, reports. |
| DOCTOR | `Hoàn thành tốt` | Patients liên quan, appointments/treatments được phân công, dashboard giới hạn. |
| ACCOUNTANT | `Hoàn thành tốt` | Có quyền dashboard, hóa đơn, thanh toán, báo cáo, payroll; không có settings user management. |
| CUSTOMER | `Đã có, cần hoàn thiện` | Có register liên kết bệnh nhân và portal lịch hẹn cơ bản; chưa có portal xem hóa đơn/hồ sơ điều trị riêng. |

## Các chức năng đã hoàn thành tốt

- Đăng nhập, đăng ký, JWT, auth context.
- Phân quyền role cơ bản và trang 403/404.
- Dashboard dữ liệu thật, chart đẹp hơn, cards điều hướng được.
- Quản lý bệnh nhân: danh sách, thêm/sửa/xóa, filter trạng thái, search bỏ dấu, chi tiết bệnh nhân.
- Dental chart 32 răng và lịch sử điều trị theo răng.
- Quản lý bác sĩ: danh sách, thêm/sửa/xóa, filter trạng thái, search bỏ dấu, chi tiết bác sĩ.
- Quản lý lịch hẹn cơ bản: danh sách, tạo/sửa/hủy/check-in.
- Quản lý điều trị cơ bản: danh sách, tạo/sửa, chi tiết, liên kết bệnh nhân/bác sĩ/răng.
- Hóa đơn và thanh toán: tính tổng, trạng thái thanh toán, số dư còn lại, chống thanh toán vượt số dư.
- Báo cáo tổng hợp: doanh thu, lịch hẹn, bác sĩ, điều trị.
- Payroll workflow chính: settings, generate, monthly/yearly reports.
- Seed data thực tế: 50 patients, 10 doctors, 100 appointments, 100 treatments, 50 invoices, payroll records.

## Các chức năng đã có nhưng cần hoàn thiện thêm

- Customer portal: đã có lịch hẹn tự phục vụ, cần bổ sung xem hóa đơn/hồ sơ điều trị nếu muốn đầy đủ hơn.
- User management: cần UI liên kết user-doctor rõ hơn, chưa có delete user.
- Appointment filter/search: nên chuẩn hóa như patient/doctor search.
- Doctor schedule UI: nên có trang riêng hoặc tab rõ ràng hơn.
- Reports export: hiện có print, chưa có PDF/Excel thật.
- Payroll: công thức mới đã dùng được, nhưng chưa khớp hoàn toàn công thức UC4 cũ theo hệ số bác sĩ + hệ số bệnh nhân.
- Responsive: đã cải thiện, nhưng cần QA thủ công trên mobile/tablet.

## Các chức năng chưa hoàn thành hoặc còn sót

- Capacity/chỗ trống của ca khám.
- Hủy check-in và hoàn trả slot.
- Thuốc kê đơn/prescription.
- Chỉ định X-quang/cận lâm sàng.
- Xuất PDF hóa đơn thật.
- Xuất PDF/Excel báo cáo doanh thu.
- Xuất PDF/Excel bảng lương.
- Highlight bác sĩ có lương cao nhất trong báo cáo năm.
- Biểu đồ payroll theo tháng/năm.

## Ưu tiên hoàn thiện đề xuất

1. Bổ sung prescription và X-quang/cận lâm sàng nếu muốn sát quy trình khám bệnh.
2. Bổ sung portal customer nâng cao: xem hóa đơn, lịch sử điều trị, hồ sơ cá nhân.
3. Hoàn thiện capacity/chỗ trống và hủy check-in hoàn trả slot.
4. Chuẩn hóa export PDF/Excel cho hóa đơn, báo cáo, payroll.
5. Hoàn thiện payroll theo đúng công thức UC4 nếu giảng viên yêu cầu bám công thức cũ.
