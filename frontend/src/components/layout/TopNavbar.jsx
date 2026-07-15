import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { getPatients } from '../../services/api'

const roleLabels = {
  ADMIN: 'Quản trị viên',
  DOCTOR: 'Bác sĩ',
  RECEPTIONIST: 'Lễ tân',
  ACCOUNTANT: 'Kế toán',
  CUSTOMER: 'Bệnh nhân',
}

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

const TopNavbar = () => {
  const navigate = useNavigate()
  const { logout, user } = useAuth()
  const [query, setQuery] = useState('')
  const [patients, setPatients] = useState([])
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isSearchLoading, setIsSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [activeMenu, setActiveMenu] = useState('')

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const openLink = (path) => {
    setActiveMenu('')
    navigate(path)
  }

  useEffect(() => {
    if (!query.trim()) {
      return undefined
    }

    let isMounted = true

    const searchPatients = async () => {
      try {
        setIsSearchLoading(true)
        const data = await getPatients()

        if (isMounted) {
          setPatients(data)
          setSearchError('')
          setIsSearchOpen(true)
        }
      } catch {
        if (isMounted) {
          setSearchError('Không thể tìm kiếm bệnh nhân.')
          setIsSearchOpen(true)
        }
      } finally {
        if (isMounted) {
          setIsSearchLoading(false)
        }
      }
    }

    const timeoutId = window.setTimeout(searchPatients, 180)

    return () => {
      isMounted = false
      window.clearTimeout(timeoutId)
    }
  }, [query])

  const searchResults = useMemo(() => {
    const keywords = normalizeSearchText(query).split(/\s+/).filter(Boolean)
    if (keywords.length === 0) return []

    return patients
      .filter((patient) => {
        const searchableText = normalizeSearchText(
          [patient.code, patient.fullName, patient.phone, patient.email, patient.address].filter(Boolean).join(' '),
        )

        return keywords.every((keyword) => searchableText.includes(keyword))
      })
      .slice(0, 6)
  }, [patients, query])

  const openPatient = (patientId) => {
    setQuery('')
    setIsSearchOpen(false)
    navigate(`/patients/${patientId}`)
  }

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter' && searchResults[0]) {
      event.preventDefault()
      openPatient(searchResults[0].id)
    }

    if (event.key === 'Escape') {
      setIsSearchOpen(false)
    }
  }

  const notificationItems = [
    { path: '/appointments', icon: 'event', title: 'Kiểm tra lịch hẹn hôm nay', roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR'] },
    { path: '/portal', icon: 'notifications', title: 'Xem nhắc lịch và hóa đơn của tôi', roles: ['CUSTOMER'] },
    { path: '/invoices', icon: 'receipt_long', title: 'Theo dõi hóa đơn chưa thanh toán', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
    { path: '/reports', icon: 'bar_chart', title: 'Xem báo cáo mới nhất', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
    { path: '/payroll', icon: 'account_balance_wallet', title: 'Kiểm tra bảng lương', roles: ['ADMIN', 'ACCOUNTANT'] },
  ].filter((item) => item.roles.includes(user?.role))

  return (
    <header className="h-navbar-height sticky top-0 z-50 w-full bg-surface/80 backdrop-blur-md border-b border-border-base lg:pl-[280px]">
      <div className="flex justify-between items-center px-4 sm:px-page-padding h-full max-w-max-content-width mx-auto">
        <div className="hidden sm:flex items-center gap-4 flex-1">
          {user?.role !== 'CUSTOMER' && (
          <div className="relative w-full max-w-md">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
              search
            </span>
            <input
              className="w-full bg-surface-container-low border-none rounded-xl py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-primary/20 transition-all"
              placeholder="Tìm kiếm bệnh nhân, hồ sơ..."
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)

                if (!event.target.value.trim()) {
                  setIsSearchOpen(false)
                }
              }}
              onFocus={() => {
                if (query.trim()) {
                  setIsSearchOpen(true)
                }
              }}
              onKeyDown={handleSearchKeyDown}
            />
            {isSearchOpen && (
              <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-[90] overflow-hidden rounded-2xl border border-border-base bg-bg-card shadow-xl">
                {isSearchLoading && <div className="px-4 py-3 text-sm text-text-secondary">Đang tìm kiếm...</div>}
                {!isSearchLoading && searchError && <div className="px-4 py-3 text-sm font-bold text-error">{searchError}</div>}
                {!isSearchLoading && !searchError && searchResults.length === 0 && (
                  <div className="px-4 py-3 text-sm text-text-secondary">Không tìm thấy bệnh nhân phù hợp.</div>
                )}
                {!isSearchLoading &&
                  !searchError &&
                  searchResults.map((patient) => (
                    <button
                      key={patient.id}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-container-low"
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => openPatient(patient.id)}
                    >
                      <div>
                        <p className="text-sm font-bold text-text-primary">{patient.fullName}</p>
                        <p className="text-xs text-text-secondary">
                          #{patient.code} • {patient.phone}
                        </p>
                      </div>
                      <span className="material-symbols-outlined text-text-muted">chevron_right</span>
                    </button>
                  ))}
              </div>
            )}
          </div>
          )}
        </div>
        <div className="flex flex-1 items-center justify-end gap-3 sm:flex-none sm:gap-6">
          <div className="relative flex items-center gap-4 text-text-secondary">
            <button className="hover:text-primary transition-colors" type="button" onClick={() => setActiveMenu((current) => (current === 'notifications' ? '' : 'notifications'))}>
              <span className="material-symbols-outlined">notifications</span>
            </button>
            <button className="hover:text-primary transition-colors" type="button" onClick={() => setActiveMenu((current) => (current === 'help' ? '' : 'help'))}>
              <span className="material-symbols-outlined">help</span>
            </button>
            <button className="hover:text-error transition-colors" type="button" title="Đăng xuất" onClick={handleLogout}>
              <span className="material-symbols-outlined">logout</span>
            </button>
            {activeMenu === 'notifications' && (
              <div className="absolute right-0 top-[calc(100%+14px)] z-[90] w-80 overflow-hidden rounded-2xl border border-border-base bg-bg-card text-text-primary shadow-xl">
                <div className="border-b border-border-base px-4 py-3">
                  <p className="text-sm font-bold">Thông báo</p>
                  <p className="text-xs text-text-secondary">Các việc cần kiểm tra theo quyền của bạn.</p>
                </div>
                <div className="divide-y divide-border-base">
                  {notificationItems.map((item) => (
                    <button key={item.path} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-container-low" type="button" onClick={() => openLink(item.path)}>
                      <span className="material-symbols-outlined text-primary">{item.icon}</span>
                      <span className="text-sm font-bold">{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {activeMenu === 'help' && (
              <div className="absolute right-0 top-[calc(100%+14px)] z-[90] w-80 rounded-2xl border border-border-base bg-bg-card p-4 text-text-primary shadow-xl">
                <p className="text-sm font-bold">Trợ giúp nhanh</p>
                <div className="mt-3 space-y-2 text-sm text-text-secondary">
                  <p>Dùng thanh tìm kiếm để mở nhanh hồ sơ bệnh nhân.</p>
                  <p>Sidebar chỉ hiển thị chức năng phù hợp với phân quyền hiện tại.</p>
                  <p>Khi cần thoát phiên, dùng biểu tượng đăng xuất cạnh dấu hỏi.</p>
                </div>
              </div>
            )}
          </div>
          <div className="hidden h-8 w-[1px] bg-border-base sm:block"></div>
          <div className="relative flex items-center gap-3">
            <button className="text-right" type="button" onClick={() => setActiveMenu((current) => (current === 'profile' ? '' : 'profile'))}>
              <p className="text-sm font-bold text-text-primary">{user?.name || 'DentalPro User'}</p>
              <p className="text-[10px] text-text-secondary">{roleLabels[user?.role] || 'Đang đăng nhập'}</p>
            </button>
            <button className="hidden sm:block" type="button" onClick={() => setActiveMenu((current) => (current === 'profile' ? '' : 'profile'))}>
              <img
                alt="User"
                className="w-10 h-10 rounded-full object-cover border border-border-base"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuDJjHzGWm0hr6mDftAab46WDAzeW0VkNjh3_hcPTUBmVFeQyY0Rdl5B27Vn76qZiQRSL1XFaAQ4zuwGFxcS84QgKd1lq8FUxP0Yh0YWnfNFBg_5mtzlwibR740vDIDRiwmJ8KvRdyPRifJuQtjSFseBEouQU7lpnISZZKeYVEy2mTUCfmvJaxVEN9s2g_Wetc7vgjN21RdzpCQWNQqJ2sr2QD40GZ2T_YAgGJmvbTJDEdDyymnJZkkz9kJBv9HqZD3mn5M-a-XdrTvO"
              />
            </button>
            {activeMenu === 'profile' && (
              <div className="absolute right-0 top-[calc(100%+12px)] z-[90] w-72 overflow-hidden rounded-2xl border border-border-base bg-bg-card text-text-primary shadow-xl">
                <div className="border-b border-border-base px-4 py-3">
                  <p className="text-sm font-bold">{user?.name || 'DentalPro User'}</p>
                  <p className="text-xs text-text-secondary">{user?.email}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase text-primary">{roleLabels[user?.role] || user?.role}</p>
                </div>
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-container-low" type="button" onClick={() => openLink(user?.role === 'CUSTOMER' ? '/portal' : '/')}>
                  <span className="material-symbols-outlined text-primary">account_circle</span>
                  <span className="text-sm font-bold">Trang của tôi</span>
                </button>
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-error hover:bg-red-50" type="button" onClick={handleLogout}>
                  <span className="material-symbols-outlined">logout</span>
                  <span className="text-sm font-bold">Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}

export default TopNavbar
