import { Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

const ForbiddenPage = () => {
  const { user } = useAuth()
  const homePath = user?.role === 'CUSTOMER' ? '/portal' : '/'

  return (
    <div className="min-h-screen bg-bg-main flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-bg-card border border-border-base rounded-2xl shadow-sm p-8 text-center">
        <div className="w-14 h-14 rounded-xl bg-red-50 text-error flex items-center justify-center mx-auto mb-5">
          <span className="material-symbols-outlined">lock</span>
        </div>
        <h1 className="text-2xl font-bold text-text-primary">Không có quyền truy cập</h1>
        <p className="text-text-secondary text-sm mt-2">Tài khoản của bạn không được cấp quyền sử dụng chức năng này.</p>
        <Link className="inline-flex mt-6 px-5 py-2.5 rounded-xl bg-primary text-white font-bold" to={homePath}>
          {user?.role === 'CUSTOMER' ? 'Về trang của tôi' : 'Về tổng quan'}
        </Link>
      </div>
    </div>
  )
}

export default ForbiddenPage
