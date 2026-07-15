import dotenv from 'dotenv'

dotenv.config()

const weakJwtSecrets = new Set(['dev-only-secret', 'dentalpro_secret_key', 'secret', 'password', 'password123'])

const getJwtSecret = () => {
  const jwtSecret = process.env.JWT_SECRET?.trim()

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required. Vui lòng cấu hình JWT_SECRET trong backend/.env.')
  }

  if (jwtSecret.length < 32 || weakJwtSecrets.has(jwtSecret)) {
    throw new Error('JWT_SECRET is too weak. Vui lòng dùng chuỗi bí mật mạnh, tối thiểu 32 ký tự.')
  }

  return jwtSecret
}

export const env = {
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || '127.0.0.1',
  clientOrigins: (process.env.CLIENT_ORIGINS || process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwtSecret: getJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  bcryptSaltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 12),
}
