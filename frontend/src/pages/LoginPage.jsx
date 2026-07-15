import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { getApiErrorMessage, login } from '../services/api'

const REMEMBER_EMAIL_KEY = 'dentalpro_remembered_email'

const roleHomePaths = {
  ADMIN: '/',
  RECEPTIONIST: '/',
  ACCOUNTANT: '/',
  DOCTOR: '/',
  CUSTOMER: '/portal',
}

const roleAllowedPaths = {
  ADMIN: ['/', '/patients', '/appointments', '/doctors', '/treatments', '/invoices', '/payroll', '/reports', '/settings'],
  RECEPTIONIST: ['/', '/patients', '/appointments', '/invoices', '/reports'],
  ACCOUNTANT: ['/', '/patients', '/invoices', '/payroll', '/reports'],
  DOCTOR: ['/', '/patients', '/appointments', '/treatments'],
  CUSTOMER: ['/portal', '/appointments', '/treatments/', '/invoices/'],
}

const getLoginRedirectPath = (role, fromPath) => {
  const homePath = roleHomePaths[role] || '/'
  const allowedPaths = roleAllowedPaths[role] || [homePath]

  if (!fromPath || fromPath === '/login' || fromPath === '/register' || fromPath === '/forbidden') {
    return homePath
  }

  return allowedPaths.some((path) => (path.endsWith('/') ? fromPath.startsWith(path) : fromPath === path || fromPath.startsWith(`${path}/`))) ? fromPath : homePath
}

const getRememberedEmail = () => {
  try {
    return localStorage.getItem(REMEMBER_EMAIL_KEY) || ''
  } catch {
    return ''
  }
}

const LoginPage = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { setSession } = useAuth()
  const rememberedEmail = getRememberedEmail()
  const [email, setEmail] = useState(rememberedEmail || '')
  const [password, setPassword] = useState('')
  const [rememberAccount, setRememberAccount] = useState(Boolean(rememberedEmail))
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const data = await login({ email, password })
      if (rememberAccount) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim())
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY)
      }
      setSession(data)
      navigate(getLoginRedirectPath(data.user?.role, location.state?.from?.pathname), { replace: true })
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Đăng nhập không thành công.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-main flex items-center justify-center p-0 md:p-6">
      <main className="w-full h-full max-w-max-content-width mx-auto flex flex-col md:flex-row bg-bg-card rounded-none md:rounded-3xl overflow-hidden shadow-2xl min-h-[600px]">
        <section className="hidden lg:flex lg:w-3/5 bg-primary relative items-end p-12 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
          <img
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-overlay"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAZxZY36FIg2ZjvKaUwXj6VMuYH7MFduyHxj2i3rVGmVhv652BLrUWtMsaQzptj5TJ2fhKn0RRf1l8jTwmbrxsAwmXm1aUY9B-tPax5OYAPfEgOIAgjIdi5GXJC3M48SVGTdOn4m0a3HJl1Xi0YRa9CnsNST-7OnlTDZjyRVusUrTgS3fBogQpwExJ4dvzySmIILnm5pyAbDWem7QqM2l7QHwAtL05i2XBfzrZ8N0nKOtJx5gZ_kACy2GHUSGLm6GDic9-JjAWegUjY"
          />
          <div className="relative z-10 text-white">
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-4xl">medical_services</span>
              <h1 className="text-4xl font-bold tracking-tight">DentalPro</h1>
            </div>
            <p className="max-w-md text-lg opacity-80 leading-relaxed">
              Hệ thống quản lý phòng khám nha khoa hiện đại, tối ưu hóa quy trình chăm sóc khách hàng.
            </p>
          </div>
        </section>
        <section className="w-full lg:w-2/5 flex flex-col justify-center items-center px-6 py-12 md:px-16 bg-white">
          <div className="w-full max-w-sm">
            <div className="mb-10 text-center lg:text-left">
              <h2 className="text-2xl font-bold text-text-primary mb-2">Chào mừng trở lại</h2>
              <p className="text-sm text-text-secondary">Nhập thông tin của bạn để truy cập hệ thống.</p>
            </div>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="email">
                  Email công việc
                </label>
                <input
                  id="email"
                  className="w-full h-11 border-border-input rounded-xl px-4 text-sm focus:ring-primary/20"
                  placeholder="name@clinic.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="password">
                  Mật khẩu
                </label>
                <input
                  id="password"
                  className="w-full h-11 border-border-input rounded-xl px-4 text-sm focus:ring-primary/20"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </div>
              <label className="flex w-fit items-center gap-2 text-sm text-text-secondary">
                <input
                  className="h-4 w-4 rounded border-border-input text-primary focus:ring-primary/20"
                  type="checkbox"
                  checked={rememberAccount}
                  onChange={(event) => setRememberAccount(event.target.checked)}
                />
                <span>Ghi nhớ tài khoản</span>
              </label>
              {error && <p className="text-xs font-bold text-error">{error}</p>}
              <button
                className="w-full h-12 bg-primary text-white font-bold rounded-xl shadow-lg hover:bg-primary-hover active:scale-95 transition-all"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
              </button>
            </form>
            <div className="mt-8 text-center">
              <p className="text-xs text-text-muted">
                Chưa có tài khoản?{' '}
                <Link to="/register" className="text-primary font-bold hover:underline">
                  Đăng ký ngay
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default LoginPage
