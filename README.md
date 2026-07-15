# DentalPro Clinic Management

DentalPro là hệ thống quản lý phòng khám nha khoa gồm bệnh nhân, lịch hẹn, bác sĩ, điều trị, hóa đơn, thanh toán, bảng lương và báo cáo.

## Công nghệ

- Frontend: React, Vite, TailwindCSS, React Router
- Backend: Node.js, Express, Prisma
- Database: MySQL
- Auth: JWT + role-based access control

## Cài đặt

Yêu cầu:

- Node.js 20+
- MySQL 8+
- npm

```bash
npm install
npm --prefix frontend install
npm --prefix backend install
```

## Cấu hình database

Tạo file `backend/.env`:

```bash
DATABASE_URL="mysql://root:password@localhost:3306/dental_clinic"
PORT=4000
JWT_SECRET="change-me-in-production"
JWT_EXPIRES_IN="7d"
BCRYPT_SALT_ROUNDS=12
CLIENT_ORIGINS="http://localhost:5173,http://127.0.0.1:5173"
```

Tạo database MySQL:

```sql
CREATE DATABASE dental_clinic CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

Chạy migration và seed dữ liệu demo:

```bash
npm run backend:prisma:migrate
npm run backend:seed
```

Seed tạo dữ liệu thực tế gồm 50 bệnh nhân, 10 bác sĩ, 100 lịch hẹn, 100 hồ sơ điều trị, 50 hóa đơn và dữ liệu bảng lương.

## Chạy ứng dụng

Backend:

```bash
npm run backend:dev
```

Frontend:

```bash
npm run dev
```

Mặc định frontend chạy ở `http://localhost:5173`, backend ở `http://127.0.0.1:4000`.

## Tài khoản demo

Mật khẩu chung: `password123`

| Vai trò | Email | Quyền |
| --- | --- | --- |
| ADMIN | `admin@dentalpro.com` | Toàn quyền |
| RECEPTIONIST | `reception@dentalpro.com` | Bệnh nhân, lịch hẹn, hóa đơn, thanh toán, dashboard, báo cáo |
| DOCTOR | `doctor@dentalpro.com` | Bệnh nhân liên quan, lịch hẹn được phân công, hồ sơ điều trị được phân công, dashboard giới hạn |
| ACCOUNTANT | `accountant@dentalpro.com` | Dashboard, hóa đơn, thanh toán, báo cáo, bảng lương |
| CUSTOMER | `customer@dentalpro.com` | Xem, đặt, đổi và hủy lịch hẹn của chính mình |

## API overview

Tất cả response thành công dùng dạng:

```json
{ "data": {} }
```

Các nhóm API chính:

- `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`
- `GET /api/dashboard/summary`
- `GET/POST/PUT/DELETE /api/patients`
- `GET/POST/PUT/DELETE /api/appointments`
- `GET/POST/PUT/DELETE /api/doctors`
- `GET/POST/PUT/DELETE /api/treatments`
- `GET/POST/PUT/DELETE /api/invoices`
- `POST /api/payments`
- `GET/PUT /api/payroll/settings`
- `GET /api/payroll/monthly`
- `POST /api/payroll/generate`
- `GET /api/payroll/yearly`
- `GET /api/payroll/doctors/:doctorId/yearly`
- `GET /api/reports/summary`

## Phân quyền

- `ADMIN`: toàn quyền toàn hệ thống.
- `RECEPTIONIST`: bệnh nhân, lịch hẹn, hóa đơn, thanh toán, dashboard, báo cáo.
- `DOCTOR`: chỉ xem bệnh nhân liên quan, lịch hẹn và điều trị được phân công, dashboard giới hạn.
- `ACCOUNTANT`: dashboard, hóa đơn, thanh toán, báo cáo, bảng lương; không quản lý người dùng.
- `CUSTOMER`: trang lịch hẹn tự phục vụ, chỉ thao tác trên lịch hẹn của hồ sơ bệnh nhân được liên kết.

Các route backend đều đi qua JWT auth và middleware role tương ứng.

## Kiểm tra

```bash
npm run build
npm run lint
cd backend && node -e "import('./src/app.js').then(() => console.log('backend import ok'))"
```

## Screenshots

Thêm ảnh chụp màn hình vào thư mục tài liệu khi chuẩn bị release:

- Dashboard
- Bệnh nhân và sơ đồ răng
- Lịch hẹn
- Hóa đơn
- Bảng lương
- Báo cáo
