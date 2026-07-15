import { Link } from 'react-router-dom'

const NotFoundPage = () => (
  <div className="min-h-screen bg-bg-main flex items-center justify-center p-6">
    <div className="w-full max-w-md bg-bg-card border border-border-base rounded-2xl shadow-sm p-8 text-center">
      <div className="w-14 h-14 rounded-xl bg-primary-light text-primary flex items-center justify-center mx-auto mb-5">
        <span className="material-symbols-outlined">search_off</span>
      </div>
      <h1 className="text-2xl font-bold text-text-primary">Không tìm thấy trang</h1>
      <p className="text-text-secondary text-sm mt-2">Đường dẫn bạn truy cập không tồn tại trong hệ thống DentalPro.</p>
      <Link className="inline-flex mt-6 px-5 py-2.5 rounded-xl bg-primary text-white font-bold" to="/">
        Về tổng quan
      </Link>
    </div>
  </div>
)

export default NotFoundPage
