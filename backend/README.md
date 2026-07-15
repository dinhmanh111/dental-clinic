# DentalPro Backend

Node.js + Express API for the DentalPro clinic management system.

## Database Setup

This backend uses Prisma with MySQL. The Prisma datasource is configured in `prisma/schema.prisma`:

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

Create a local `.env` file from the example:

```bash
cp .env.example .env
```

Keep `.env` local. It contains database credentials and JWT secrets and should not be committed.

Set `DATABASE_URL` with this MySQL format:

```env
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DATABASE_NAME"
```

Local MySQL example:

```env
DATABASE_URL="mysql://root:password@localhost:3306/dentalpro"
```

If your password contains special characters such as `@`, `#`, `:`, `/`, or spaces, URL-encode them. For example, `p@ss word` becomes `p%40ss%20word`.

Create the MySQL database before running Prisma:

```sql
CREATE DATABASE dentalpro CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

## Install And Run

Install dependencies from the `backend/` folder:

```bash
npm install
```

Generate Prisma Client:

```bash
npm run prisma:generate
```

Create tables with Prisma migrations:

```bash
npm run prisma:migrate
```

Seed sample data:

```bash
npm run seed
```

Start the API in development mode:

```bash
npm run dev
```

The default API URL is `http://127.0.0.1:4000`.

Health check:

```bash
curl http://127.0.0.1:4000/health
```

Expected response:

```json
{"status":"ok","service":"dentalpro-api"}
```

## Environment Variables

- `DATABASE_URL`: MySQL connection string used by Prisma.
- `PORT`: API port. Defaults to `4000`.
- `HOST`: API host. Defaults to `127.0.0.1`.
- `CLIENT_ORIGIN`: Frontend origins allowed by CORS. Use commas for multiple origins.
- `JWT_SECRET`: Secret used to sign JWT tokens. Change this before production.
- `JWT_EXPIRES_IN`: JWT lifetime, for example `7d`.
- `BCRYPT_SALT_ROUNDS`: Password hashing cost. Defaults to `12`.

## Auth

Seeded admin account:

- Email: `admin@dentalpro.com`
- Password: `password123`

Use `POST /api/auth/login` to get a JWT token, then call protected APIs with:

```http
Authorization: Bearer <token>
```
