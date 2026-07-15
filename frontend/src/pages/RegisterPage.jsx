import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getApiErrorMessage, register } from '../services/api'

const RegisterPage = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!formData.name.trim() || !formData.email.trim() || !formData.phone.trim() || !formData.password) {
      setError('Vui lòng nhập đầy đủ họ tên, email, số điện thoại và mật khẩu.')
      return
    }

    if (formData.password.length < 8) {
      setError('Mật khẩu phải có ít nhất 8 ký tự.')
      return
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Xác nhận mật khẩu không khớp.')
      return
    }

    setIsSubmitting(true)

    try {
      const data = await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
      })
      if (data?.user) {
        navigate('/login', { replace: true })
      }
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Đăng ký không thành công.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-bg-main flex items-center justify-center p-0 md:p-6">
      <main className="w-full h-full max-w-max-content-width mx-auto flex flex-col md:flex-row bg-bg-card rounded-none md:rounded-3xl overflow-hidden shadow-2xl min-h-[640px]">
        <section className="hidden lg:flex lg:w-3/5 bg-primary relative items-end p-12 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 to-transparent"></div>
          <img
            alt=""
            className="absolute inset-0 w-full h-full object-cover opacity-30 mix-blend-overlay"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuAZxZY36FIg2ZjvKaUwXj6VMuYH7MFduyHxj2i3rVGmVhv652BLrUWtMsaQzptj5TJ2fhKn0RRf1l8jTwmbrxsAwmXm1aUY9B-tPax5OYAPfEgOIAgjIdi5GXJC3M48SVGTdOn4m0a3HJl1Xi0YRa9CnsNST-7OnlTDZjyRVusUrTgS3fBogQpwExJ4dvzySmIILnm5pyAbDWem7QqM2l7QHwAtL05i2XBfzrZ8N0nKOtJx5gZ_kACy2GHUSGLm6GDic9-JjAWegUjY"
          />
          <div className="relative z-10 text-white">
            <div className="flex items-center gap-3 mb-4">
              <span className="material-symbols-outlined text-4xl">dentistry</span>
              <h1 className="text-4xl font-bold tracking-tight">DentalPro</h1>
            </div>
            <p className="max-w-md text-lg opacity-85 leading-relaxed">Tạo tài khoản để đặt lịch khám và theo dõi thông tin chăm sóc nha khoa.</p>
          </div>
        </section>

        <section className="w-full lg:w-2/5 flex flex-col justify-center items-center px-6 py-12 md:px-16 bg-white">
          <div className="w-full max-w-sm">
            <div className="mb-8 text-center lg:text-left">
              <h2 className="text-2xl font-bold text-text-primary mb-2">Tạo tài khoản</h2>
              <p className="text-sm text-text-secondary">Đăng ký tài khoản bệnh nhân DentalPro.</p>
            </div>

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="name">
                  Họ và tên
                </label>
                <input id="name" name="name" className="w-full h-11 border border-border-input rounded-xl px-4 text-sm" value={formData.name} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="email">
                  Email
                </label>
                <input id="email" name="email" className="w-full h-11 border border-border-input rounded-xl px-4 text-sm" type="email" value={formData.email} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="phone">
                  Số điện thoại
                </label>
                <input id="phone" name="phone" className="w-full h-11 border border-border-input rounded-xl px-4 text-sm" value={formData.phone} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="password">
                  Mật khẩu
                </label>
                <input id="password" name="password" className="w-full h-11 border border-border-input rounded-xl px-4 text-sm" type="password" value={formData.password} onChange={handleChange} />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-text-primary" htmlFor="confirmPassword">
                  Xác nhận mật khẩu
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  className="w-full h-11 border border-border-input rounded-xl px-4 text-sm"
                  type="password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                />
              </div>

              {error && <p className="text-xs font-bold text-error">{error}</p>}

              <button className="w-full h-12 bg-primary text-white font-bold rounded-xl shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
              </button>
            </form>

            <div className="mt-8 text-center">
              <p className="text-xs text-text-muted">
                Đã có tài khoản?{' '}
                <Link to="/login" className="text-primary font-bold hover:underline">
                  Đăng nhập
                </Link>
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default RegisterPage
