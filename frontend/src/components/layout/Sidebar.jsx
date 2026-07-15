import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'

const navItems = [
  { path: '/', icon: 'dashboard', label: 'Tổng quan', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'] },
  { path: '/portal', icon: 'home_health', label: 'Của tôi', roles: ['CUSTOMER'] },
  { path: '/patients', icon: 'person', label: 'Bệnh nhân', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'] },
  { path: '/appointments', icon: 'event', label: 'Lịch hẹn', roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER'] },
  { path: '/doctors', icon: 'medical_services', label: 'Bác sĩ', roles: ['ADMIN'] },
  { path: '/treatments', icon: 'medical_information', label: 'Điều trị', roles: ['ADMIN', 'DOCTOR'] },
  { path: '/invoices', icon: 'receipt_long', label: 'Hóa đơn', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
  { path: '/payroll', icon: 'account_balance_wallet', label: 'Bảng lương', roles: ['ADMIN', 'ACCOUNTANT'] },
  { path: '/reports', icon: 'bar_chart', label: 'Báo cáo', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
]

const Sidebar = () => {
  const location = useLocation()
  const { user } = useAuth()
  const visibleItems = navItems.filter((item) => item.roles.includes(user?.role))
  const canOpenSettings = user?.role === 'ADMIN'

  return (
    <aside className="fixed bottom-0 left-0 z-[60] flex w-full flex-col gap-2 border-t border-border-base bg-bg-card p-2 lg:top-0 lg:bottom-auto lg:h-screen lg:w-sidebar-width lg:border-r lg:border-t-0 lg:p-4">
      <div className="mb-8 hidden px-2 items-center gap-3 lg:flex">
        <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-white">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>
            dentistry
          </span>
        </div>
        <div>
          <h1 className="text-xl font-bold text-primary">DentalPro</h1>
          <p className="text-[10px] text-text-secondary uppercase tracking-wider font-bold">Modern Healthcare</p>
        </div>
      </div>
      <nav className="custom-scrollbar flex gap-1 overflow-x-auto lg:flex-1 lg:flex-col lg:space-y-1 lg:overflow-y-auto">
        {visibleItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex min-w-[74px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center transition-colors duration-200 lg:min-w-0 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-2.5 lg:text-left ${
              location.pathname === item.path
                ? 'sidebar-active shadow-md shadow-primary/20'
                : 'text-text-secondary hover:bg-surface-container'
            }`}
          >
            <span className="material-symbols-outlined text-[20px] lg:text-[24px]">{item.icon}</span>
            <span className="text-[11px] lg:text-sm">{item.label}</span>
          </Link>
        ))}
        {canOpenSettings && (
          <div className="lg:pt-4 lg:mt-4 lg:border-t lg:border-border-base">
            <Link
              to="/settings"
              className={`flex min-w-[74px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-center transition-colors duration-200 lg:min-w-0 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:py-2.5 lg:text-left ${
                location.pathname === '/settings'
                  ? 'sidebar-active shadow-md shadow-primary/20'
                  : 'text-text-secondary hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[20px] lg:text-[24px]">settings</span>
              <span className="text-[11px] lg:text-sm">Cài đặt</span>
            </Link>
          </div>
        )}
      </nav>
    </aside>
  )
}

export default Sidebar
