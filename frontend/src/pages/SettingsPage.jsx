import { useCallback, useEffect, useMemo, useState } from 'react'
import PageShell from '../layouts/PageShell'
import {
  createHoliday,
  createService,
  createServicePrice,
  createUser,
  createWorkShift,
  getApiErrorMessage,
  getDoctors,
  getHolidays,
  getPatients,
  getServices,
  getUsers,
  getWorkShifts,
  updateService,
  updateUser,
  updateUserStatus,
} from '../services/api'
import { useAuth } from '../hooks/useAuth'

const tabs = [
  { id: 'clinic', icon: 'corporate_fare', label: 'Thông tin phòng khám' },
  { id: 'users', icon: 'group', label: 'Người dùng' },
  { id: 'services', icon: 'medical_services', label: 'Dịch vụ & bảng giá' },
  { id: 'schedule', icon: 'calendar_month', label: 'Ngày nghỉ & ca làm' },
]

const roleLabels = {
  ADMIN: 'Quản trị viên',
  DOCTOR: 'Bác sĩ',
  RECEPTIONIST: 'Lễ tân',
  ACCOUNTANT: 'Kế toán',
  CUSTOMER: 'Bệnh nhân',
}

const staffRoleOptions = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER']
const permissionRoleOptions = ['ADMIN', 'DOCTOR', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER']

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('vi-VN') : '-')

const getTodayDateInput = () => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

const getPriceStatus = (price) => {
  const now = new Date()
  const startDate = new Date(price.startDate)
  const endDate = price.endDate ? new Date(price.endDate) : null

  if (startDate > now) {
    return { label: 'Sắp áp dụng', className: 'bg-orange-100 text-warning' }
  }

  if (endDate && endDate < now) {
    return { label: 'Giá cũ', className: 'bg-surface-container text-text-secondary' }
  }

  return { label: 'Đang áp dụng', className: 'bg-green-50 text-success' }
}

const SettingsPage = () => {
  const { user: currentUser } = useAuth()
  const [activeTab, setActiveTab] = useState('clinic')
  const [users, setUsers] = useState([])
  const [services, setServices] = useState([])
  const [holidays, setHolidays] = useState([])
  const [workShifts, setWorkShifts] = useState([])
  const [doctors, setDoctors] = useState([])
  const [patients, setPatients] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [permissionUser, setPermissionUser] = useState(null)
  const [permissionRole, setPermissionRole] = useState('RECEPTIONIST')
  const [permissionDoctorId, setPermissionDoctorId] = useState('')
  const [permissionPatientId, setPermissionPatientId] = useState('')
  const [permissionError, setPermissionError] = useState('')
  const [editingService, setEditingService] = useState(null)
  const [expandedServiceId, setExpandedServiceId] = useState(null)
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'RECEPTIONIST',
    doctorId: '',
    patientId: '',
  })
  const [serviceForm, setServiceForm] = useState({
    code: '',
    name: '',
    description: '',
    price: '',
    startDate: getTodayDateInput(),
  })
  const [holidayForm, setHolidayForm] = useState({
    date: '',
    reason: '',
    scope: 'CLINIC',
    doctorId: '',
  })
  const [shiftForm, setShiftForm] = useState({
    code: '',
    name: '',
    startTime: '08:00',
    endTime: '11:00',
    coefficient: '1.0',
  })

  const loadData = useCallback(async () => {
    setError('')
    setIsLoading(true)

    try {
      const [userData, serviceData, holidayData, shiftData, doctorData, patientData] = await Promise.all([
        getUsers(),
        getServices(),
        getHolidays(),
        getWorkShifts(),
        getDoctors(),
        getPatients(),
      ])
      setUsers(userData)
      setServices(serviceData)
      setHolidays(holidayData)
      setWorkShifts(shiftData)
      setDoctors(doctorData)
      setPatients(patientData)
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể tải dữ liệu cài đặt.'))
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void Promise.resolve().then(() => loadData())
  }, [loadData])

  const activeServices = useMemo(() => services.filter((service) => service.status === 'ACTIVE'), [services])
  const linkedDoctorIds = useMemo(() => new Set(users.filter((user) => user.doctorId).map((user) => user.doctorId)), [users])
  const linkedPatientIds = useMemo(() => new Set(users.filter((user) => user.patientId).map((user) => user.patientId)), [users])
  const availableDoctors = useMemo(() => doctors.filter((doctor) => !linkedDoctorIds.has(doctor.id)), [doctors, linkedDoctorIds])
  const availablePatients = useMemo(() => patients.filter((patient) => !linkedPatientIds.has(patient.id)), [patients, linkedPatientIds])

  const showSuccess = (message) => {
    setSuccessMessage(message)
    window.setTimeout(() => setSuccessMessage(''), 2200)
  }

  const handleUserSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!userForm.name.trim() || !userForm.email.trim() || !userForm.password.trim()) {
      setError('Vui lòng nhập đầy đủ tên, email và mật khẩu.')
      return
    }

    setIsSubmitting(true)

    try {
      await createUser({
        ...userForm,
        doctorId: userForm.role === 'DOCTOR' && userForm.doctorId ? Number(userForm.doctorId) : undefined,
        patientId: userForm.role === 'CUSTOMER' && userForm.patientId ? Number(userForm.patientId) : undefined,
      })
      setUserForm({ name: '', email: '', password: '', role: 'RECEPTIONIST', doctorId: '', patientId: '' })
      await loadData()
      showSuccess('Đã tạo tài khoản.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể tạo tài khoản.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const openPermissionModal = (user) => {
    setPermissionUser(user)
    setPermissionRole(user.role)
    setPermissionDoctorId(user.doctorId ? String(user.doctorId) : '')
    setPermissionPatientId(user.patientId ? String(user.patientId) : '')
    setPermissionError('')
  }

  const closePermissionModal = () => {
    if (isSubmitting) return

    setPermissionUser(null)
    setPermissionRole('RECEPTIONIST')
    setPermissionDoctorId('')
    setPermissionPatientId('')
    setPermissionError('')
  }

  const handlePermissionSubmit = async (event) => {
    event.preventDefault()
    setPermissionError('')
    setError('')

    if (!permissionUser) return

    if (permissionUser.id === currentUser?.id) {
      setPermissionError('Không thể tự đổi phân quyền của tài khoản đang đăng nhập.')
      return
    }

    setIsSubmitting(true)

    try {
      await updateUser(permissionUser.id, {
        role: permissionRole,
        doctorId: permissionRole === 'DOCTOR' && permissionDoctorId ? Number(permissionDoctorId) : null,
        patientId: permissionRole === 'CUSTOMER' && permissionPatientId ? Number(permissionPatientId) : null,
      })
      await loadData()
      setPermissionUser(null)
      showSuccess('Đã cập nhật phân quyền tài khoản.')
    } catch (apiError) {
      setPermissionError(getApiErrorMessage(apiError, 'Không thể cập nhật phân quyền.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetServiceForm = () => {
    setEditingService(null)
    setServiceForm({
      code: '',
      name: '',
      description: '',
      price: '',
      startDate: getTodayDateInput(),
    })
  }

  const openEditService = (service) => {
    setEditingService(service)
    setServiceForm({
      code: service.code || '',
      name: service.name || '',
      description: service.description || '',
      price: service.currentPrice?.price ? String(Number(service.currentPrice.price)) : '',
      startDate: getTodayDateInput(),
    })
    setActiveTab('services')
    setError('')
  }

  const handleServiceSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!serviceForm.code.trim() || !serviceForm.name.trim() || (!editingService && !serviceForm.price)) {
      setError('Vui lòng nhập mã, tên dịch vụ và giá hiện tại.')
      return
    }

    const currentPrice = Number(editingService?.currentPrice?.price || 0)
    const nextPrice = Number(serviceForm.price || 0)
    const shouldCreatePrice = nextPrice > 0 && (!editingService || nextPrice !== currentPrice)

    if (shouldCreatePrice && !serviceForm.startDate) {
      setError('Vui lòng chọn ngày bắt đầu áp dụng giá.')
      return
    }

    if (shouldCreatePrice && serviceForm.startDate < getTodayDateInput()) {
      setError('Ngày bắt đầu áp dụng không được trước ngày hiện tại.')
      return
    }

    setIsSubmitting(true)

    try {
      const payload = {
        code: serviceForm.code.trim(),
        name: serviceForm.name.trim(),
        description: serviceForm.description.trim() || undefined,
      }
      const service = editingService ? await updateService(editingService.id, payload) : await createService(payload)

      if (shouldCreatePrice) {
        await createServicePrice(service.id, {
          price: nextPrice,
          startDate: serviceForm.startDate,
          note: editingService ? 'Cập nhật bảng giá' : 'Giá khởi tạo',
        })
      }

      resetServiceForm()
      await loadData()
      setExpandedServiceId(service.id)
      showSuccess(editingService ? 'Đã cập nhật dịch vụ và bảng giá.' : 'Đã thêm dịch vụ.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, editingService ? 'Không thể cập nhật dịch vụ.' : 'Không thể thêm dịch vụ.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleHolidaySubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!holidayForm.date || !holidayForm.reason.trim()) {
      setError('Vui lòng nhập ngày nghỉ và lý do nghỉ.')
      return
    }

    setIsSubmitting(true)

    try {
      await createHoliday({
        date: holidayForm.date,
        reason: holidayForm.reason.trim(),
        scope: holidayForm.scope,
        doctorId: holidayForm.scope === 'DOCTOR' ? Number(holidayForm.doctorId) : undefined,
      })
      setHolidayForm({ date: '', reason: '', scope: 'CLINIC', doctorId: '' })
      await loadData()
      showSuccess('Đã thêm ngày nghỉ.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể thêm ngày nghỉ.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleShiftSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!shiftForm.code.trim() || !shiftForm.name.trim()) {
      setError('Vui lòng nhập mã ca và tên ca.')
      return
    }

    setIsSubmitting(true)

    try {
      await createWorkShift({
        code: shiftForm.code.trim(),
        name: shiftForm.name.trim(),
        startTime: shiftForm.startTime,
        endTime: shiftForm.endTime,
        coefficient: Number(shiftForm.coefficient),
      })
      setShiftForm({ code: '', name: '', startTime: '08:00', endTime: '11:00', coefficient: '1.0' })
      await loadData()
      showSuccess('Đã thêm ca làm việc.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể thêm ca làm việc.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell>
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-text-primary">Cài đặt hệ thống</h2>
        <p className="text-text-secondary mt-1">Quản lý tài khoản, danh mục dịch vụ, ngày nghỉ và ca làm việc của DentalPro.</p>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-error">{error}</div>}
      {successMessage && <div className="mb-4 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-bold text-success">{successMessage}</div>}

      <div className="grid grid-cols-12 gap-card-gap">
        <div className="col-span-12 lg:col-span-3">
          <div className="flex flex-col gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`flex items-center gap-3 p-3 rounded-xl font-bold text-sm text-left ${
                  activeTab === tab.id ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-container'
                }`}
                type="button"
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="material-symbols-outlined">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-9">
          {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 text-center text-text-secondary">Đang tải dữ liệu...</div>}

          {!isLoading && activeTab === 'clinic' && (
            <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm">
              <h3 className="text-xl font-bold mb-6">Thông tin phòng khám</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="clinic-name">
                    Tên phòng khám
                  </label>
                  <input id="clinic-name" className="w-full h-11 rounded-xl border border-border-input px-3 text-sm" defaultValue="DentalPro Elite Center" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="clinic-email">
                    Email
                  </label>
                  <input id="clinic-email" className="w-full h-11 rounded-xl border border-border-input px-3 text-sm" defaultValue="contact@dentalpro.vn" />
                </div>
              </div>
            </div>
          )}

          {!isLoading && activeTab === 'users' && (
            <div className="space-y-6">
              <form className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm" onSubmit={handleUserSubmit}>
                <h3 className="text-lg font-bold mb-4">Thêm tài khoản</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <input
                    className="h-11 rounded-xl border border-border-input px-3 text-sm"
                    placeholder="Họ tên"
                    value={userForm.name}
                    onChange={(event) => setUserForm((current) => ({ ...current, name: event.target.value }))}
                  />
                  <input
                    className="h-11 rounded-xl border border-border-input px-3 text-sm"
                    placeholder="Email"
                    type="email"
                    value={userForm.email}
                    onChange={(event) => setUserForm((current) => ({ ...current, email: event.target.value }))}
                  />
                  <input
                    className="h-11 rounded-xl border border-border-input px-3 text-sm"
                    placeholder="Mật khẩu"
                    type="password"
                    value={userForm.password}
                    onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))}
                  />
                  <select
                    className="h-11 rounded-xl border border-border-input px-3 text-sm"
                    value={userForm.role}
                    onChange={(event) =>
                      setUserForm((current) => ({
                        ...current,
                        role: event.target.value,
                        doctorId: '',
                        patientId: '',
                      }))
                    }
                  >
                    {staffRoleOptions.map((value) => (
                      <option key={value} value={value}>
                        {roleLabels[value]}
                      </option>
                    ))}
                  </select>
                  {userForm.role === 'DOCTOR' && (
                    <select
                      className="h-11 rounded-xl border border-border-input px-3 text-sm"
                      value={userForm.doctorId}
                      onChange={(event) => setUserForm((current) => ({ ...current, doctorId: event.target.value }))}
                    >
                      <option value="">Chọn hồ sơ bác sĩ</option>
                      {availableDoctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          {doctor.fullName}
                        </option>
                      ))}
                    </select>
                  )}
                  {userForm.role === 'CUSTOMER' && (
                    <select
                      className="h-11 rounded-xl border border-border-input px-3 text-sm"
                      value={userForm.patientId}
                      onChange={(event) => setUserForm((current) => ({ ...current, patientId: event.target.value }))}
                    >
                      <option value="">Chọn hồ sơ bệnh nhân</option>
                      {availablePatients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.fullName}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <button className="mt-4 px-5 py-2.5 bg-primary text-white font-bold rounded-xl" disabled={isSubmitting} type="submit">
                  Tạo tài khoản
                </button>
              </form>

              <div className="bg-bg-card rounded-2xl border border-border-base overflow-hidden shadow-sm">
                <table className="w-full text-left">
                  <thead className="bg-bg-main border-b border-border-base">
                    <tr>
                      <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Người dùng</th>
                      <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Vai trò</th>
                      <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Trạng thái</th>
                      <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-base">
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td className="px-5 py-4">
                          <p className="font-bold">{user.name}</p>
                          <p className="text-xs text-text-secondary">{user.email}</p>
                          {((user.role === 'DOCTOR' && !user.doctorId) || (user.role === 'CUSTOMER' && !user.patientId)) && (
                            <p className="mt-1 text-xs font-bold text-warning">Chưa liên kết hồ sơ {user.role === 'DOCTOR' ? 'bác sĩ' : 'bệnh nhân'}</p>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm">{roleLabels[user.role] || user.role}</td>
                        <td className="px-5 py-4 text-sm">{user.isActive ? 'Đang hoạt động' : 'Đã khóa'}</td>
                        <td className="px-5 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              className="inline-flex items-center gap-1 rounded-lg border border-border-base px-3 py-1.5 text-sm font-bold text-primary hover:bg-primary-light"
                              type="button"
                              onClick={() => openPermissionModal(user)}
                            >
                              <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                              Phân quyền
                            </button>
                            <button
                              className="px-3 py-1.5 rounded-lg border border-border-base text-sm font-bold"
                              type="button"
                              onClick={async () => {
                                await updateUserStatus(user.id, !user.isActive)
                                await loadData()
                              }}
                            >
                              {user.isActive ? 'Khóa' : 'Mở khóa'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!isLoading && activeTab === 'services' && (
            <div className="space-y-6">
              <form className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm" onSubmit={handleServiceSubmit}>
                <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-lg font-bold">{editingService ? 'Sửa dịch vụ & cập nhật giá' : 'Thêm dịch vụ'}</h3>
                    {editingService && <p className="text-sm text-text-secondary">Giá mới sẽ được lưu thành một dòng lịch sử, giá cũ vẫn được giữ lại.</p>}
                  </div>
                  {editingService && (
                    <button className="w-fit rounded-xl border border-border-base px-4 py-2 text-sm font-bold text-text-secondary hover:bg-surface-container" type="button" onClick={resetServiceForm}>
                      Hủy sửa
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="service-code">
                      Mã dịch vụ
                    </label>
                    <input id="service-code" className="h-11 w-full rounded-xl border border-border-input px-3 text-sm" placeholder="VD: DV001" value={serviceForm.code} onChange={(event) => setServiceForm((current) => ({ ...current, code: event.target.value }))} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="service-name">
                      Tên dịch vụ
                    </label>
                    <input id="service-name" className="h-11 w-full rounded-xl border border-border-input px-3 text-sm" placeholder="Tên dịch vụ" value={serviceForm.name} onChange={(event) => setServiceForm((current) => ({ ...current, name: event.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="service-price">
                      Giá mới
                    </label>
                    <input id="service-price" className="h-11 w-full rounded-xl border border-border-input px-3 text-sm" min="1" placeholder="Giá dịch vụ" type="number" value={serviceForm.price} onChange={(event) => setServiceForm((current) => ({ ...current, price: event.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="service-start-date">
                      Ngày bắt đầu áp dụng
                    </label>
                    <input id="service-start-date" className="h-11 w-full rounded-xl border border-border-input px-3 text-sm" min={getTodayDateInput()} type="date" value={serviceForm.startDate} onChange={(event) => setServiceForm((current) => ({ ...current, startDate: event.target.value }))} />
                  </div>
                </div>
                <textarea className="mt-4 w-full rounded-xl border border-border-input px-3 py-2 text-sm" placeholder="Mô tả" value={serviceForm.description} onChange={(event) => setServiceForm((current) => ({ ...current, description: event.target.value }))} />
                <button className="mt-4 px-5 py-2.5 bg-primary text-white font-bold rounded-xl" disabled={isSubmitting} type="submit">
                  {editingService ? 'Lưu thay đổi' : 'Thêm dịch vụ'}
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeServices.map((service) => (
                  <div key={service.id} className="bg-bg-card rounded-2xl border border-border-base p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-primary">{service.code}</p>
                        <h4 className="font-bold text-lg">{service.name}</h4>
                        <p className="text-sm text-text-secondary mt-1">{service.description || 'Chưa có mô tả'}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-primary">{formatCurrency(service.currentPrice?.price)}</span>
                        <p className="text-[10px] font-bold uppercase text-text-muted">Giá hiện tại</p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button className="rounded-lg border border-border-base px-3 py-1.5 text-sm font-bold text-primary hover:bg-primary-light" type="button" onClick={() => openEditService(service)}>
                        Sửa
                      </button>
                      <button
                        className="rounded-lg border border-border-base px-3 py-1.5 text-sm font-bold text-text-secondary hover:bg-surface-container"
                        type="button"
                        onClick={() => setExpandedServiceId((current) => (current === service.id ? null : service.id))}
                      >
                        {expandedServiceId === service.id ? 'Ẩn lịch sử giá' : `Xem lịch sử giá (${service.prices?.length || 0})`}
                      </button>
                    </div>
                    {expandedServiceId === service.id && (
                      <div className="mt-4 overflow-hidden rounded-xl border border-border-base">
                        <table className="w-full text-left">
                          <thead className="bg-bg-main">
                            <tr className="text-[10px] font-bold uppercase text-text-muted">
                              <th className="px-3 py-2">Giá</th>
                              <th className="px-3 py-2">Từ ngày</th>
                              <th className="px-3 py-2">Đến ngày</th>
                              <th className="px-3 py-2">Trạng thái</th>
                              <th className="px-3 py-2">Ghi chú</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border-base">
                            {(service.prices || []).map((price) => {
                              const priceStatus = getPriceStatus(price)

                              return (
                                <tr key={price.id} className="text-sm">
                                  <td className="px-3 py-2 font-bold text-primary">{formatCurrency(price.price)}</td>
                                  <td className="px-3 py-2">{formatDate(price.startDate)}</td>
                                  <td className="px-3 py-2">{price.endDate ? formatDate(price.endDate) : 'Chưa có ngày kết thúc'}</td>
                                  <td className="px-3 py-2">
                                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${priceStatus.className}`}>{priceStatus.label}</span>
                                  </td>
                                  <td className="px-3 py-2 text-text-secondary">{price.note || '-'}</td>
                                </tr>
                              )
                            })}
                            {!service.prices?.length && (
                              <tr>
                                <td className="px-3 py-4 text-center text-sm text-text-secondary" colSpan="5">
                                  Chưa có lịch sử sửa giá.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isLoading && activeTab === 'schedule' && (
            <div className="space-y-6">
              <form className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm" onSubmit={handleHolidaySubmit}>
                <h3 className="text-lg font-bold mb-4">Thêm ngày nghỉ</h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" type="date" value={holidayForm.date} onChange={(event) => setHolidayForm((current) => ({ ...current, date: event.target.value }))} />
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" placeholder="Lý do nghỉ" value={holidayForm.reason} onChange={(event) => setHolidayForm((current) => ({ ...current, reason: event.target.value }))} />
                  <select className="h-11 rounded-xl border border-border-input px-3 text-sm" value={holidayForm.scope} onChange={(event) => setHolidayForm((current) => ({ ...current, scope: event.target.value }))}>
                    <option value="CLINIC">Toàn phòng khám</option>
                    <option value="DOCTOR">Theo bác sĩ</option>
                  </select>
                  <select className="h-11 rounded-xl border border-border-input px-3 text-sm" disabled={holidayForm.scope === 'CLINIC'} value={holidayForm.doctorId} onChange={(event) => setHolidayForm((current) => ({ ...current, doctorId: event.target.value }))}>
                    <option value="">Chọn bác sĩ</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <button className="mt-4 px-5 py-2.5 bg-primary text-white font-bold rounded-xl" disabled={isSubmitting} type="submit">
                  Thêm ngày nghỉ
                </button>
              </form>

              <form className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm" onSubmit={handleShiftSubmit}>
                <h3 className="text-lg font-bold mb-4">Thêm ca làm việc</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" placeholder="Mã ca" value={shiftForm.code} onChange={(event) => setShiftForm((current) => ({ ...current, code: event.target.value }))} />
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" placeholder="Tên ca" value={shiftForm.name} onChange={(event) => setShiftForm((current) => ({ ...current, name: event.target.value }))} />
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" type="time" value={shiftForm.startTime} onChange={(event) => setShiftForm((current) => ({ ...current, startTime: event.target.value }))} />
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" type="time" value={shiftForm.endTime} onChange={(event) => setShiftForm((current) => ({ ...current, endTime: event.target.value }))} />
                  <input className="h-11 rounded-xl border border-border-input px-3 text-sm" step="0.1" type="number" value={shiftForm.coefficient} onChange={(event) => setShiftForm((current) => ({ ...current, coefficient: event.target.value }))} />
                </div>
                <button className="mt-4 px-5 py-2.5 bg-primary text-white font-bold rounded-xl" disabled={isSubmitting} type="submit">
                  Thêm ca
                </button>
              </form>

              <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                <div className="bg-bg-card rounded-2xl border border-border-base p-5 shadow-sm">
                  <h4 className="font-bold mb-3">Ngày nghỉ</h4>
                  <div className="space-y-3">
                    {holidays.map((holiday) => (
                      <div key={holiday.id} className="flex items-center justify-between border-b border-border-base pb-3 text-sm">
                        <div>
                          <p className="font-bold">{formatDate(holiday.date)}</p>
                          <p className="text-text-secondary">{holiday.reason}</p>
                        </div>
                        <span>{holiday.scope === 'CLINIC' ? 'Toàn phòng khám' : holiday.doctor?.fullName}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-bg-card rounded-2xl border border-border-base p-5 shadow-sm">
                  <h4 className="font-bold mb-3">Ca làm việc</h4>
                  <div className="space-y-3">
                    {workShifts.map((shift) => (
                      <div key={shift.id} className="flex items-center justify-between border-b border-border-base pb-3 text-sm">
                        <div>
                          <p className="font-bold">{shift.name}</p>
                          <p className="text-text-secondary">
                            {shift.startTime} - {shift.endTime}
                          </p>
                        </div>
                        <span className="font-bold text-primary">Hệ số {Number(shift.coefficient).toFixed(1)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {permissionUser && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border-base bg-bg-card shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-border-base px-6 py-4">
              <div>
                <h3 className="text-xl font-bold text-text-primary">Phân quyền tài khoản</h3>
                <p className="mt-1 text-sm text-text-secondary">{permissionUser.name} • {permissionUser.email}</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary" type="button" onClick={closePermissionModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="space-y-5 p-6" onSubmit={handlePermissionSubmit}>
              {permissionError && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-error">{permissionError}</div>}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="permission-role">
                  Vai trò
                </label>
                <select
                  id="permission-role"
                  className="h-11 w-full rounded-xl border border-border-input bg-white px-3 text-sm"
                  value={permissionRole}
                  onChange={(event) => {
                    setPermissionRole(event.target.value)
                    setPermissionDoctorId('')
                    setPermissionPatientId('')
                  }}
                >
                  {permissionRoleOptions.map((role) => (
                    <option key={role} value={role}>
                      {roleLabels[role]}
                    </option>
                  ))}
                </select>
              </div>
              {permissionRole === 'DOCTOR' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="permission-doctor">
                    Hồ sơ bác sĩ
                  </label>
                  <select
                    id="permission-doctor"
                    className="h-11 w-full rounded-xl border border-border-input bg-white px-3 text-sm"
                    value={permissionDoctorId}
                    onChange={(event) => setPermissionDoctorId(event.target.value)}
                  >
                    <option value="">Chưa liên kết hồ sơ bác sĩ</option>
                    {[...availableDoctors, ...doctors.filter((doctor) => doctor.id === permissionUser.doctorId)].map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {permissionRole === 'CUSTOMER' && (
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase text-text-secondary" htmlFor="permission-patient">
                    Hồ sơ bệnh nhân
                  </label>
                  <select
                    id="permission-patient"
                    className="h-11 w-full rounded-xl border border-border-input bg-white px-3 text-sm"
                    value={permissionPatientId}
                    onChange={(event) => setPermissionPatientId(event.target.value)}
                  >
                    <option value="">Chưa liên kết hồ sơ bệnh nhân</option>
                    {[...availablePatients, ...patients.filter((patient) => patient.id === permissionUser.patientId)].map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="rounded-xl bg-surface-container-low p-4 text-sm text-text-secondary">
                {permissionRole === 'ADMIN' && 'Quản trị viên có toàn quyền hệ thống.'}
                {permissionRole === 'RECEPTIONIST' && 'Lễ tân quản lý bệnh nhân, lịch hẹn, hóa đơn, thanh toán và báo cáo.'}
                {permissionRole === 'DOCTOR' && 'Bác sĩ chỉ xem bệnh nhân, lịch hẹn và điều trị được phân công. Cần liên kết hồ sơ bác sĩ để dùng đầy đủ.'}
                {permissionRole === 'ACCOUNTANT' && 'Kế toán xem dashboard, hóa đơn, thanh toán, báo cáo và bảng lương.'}
                {permissionRole === 'CUSTOMER' && 'Bệnh nhân chỉ dùng portal lịch hẹn của hồ sơ bệnh nhân được liên kết.'}
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="rounded-xl border border-border-base px-5 py-2.5 font-bold text-text-secondary hover:bg-surface-container" type="button" onClick={closePermissionModal} disabled={isSubmitting}>
                  Hủy
                </button>
                <button className="rounded-xl bg-primary px-6 py-2.5 font-bold text-white shadow-lg hover:bg-primary-hover" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu phân quyền'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default SettingsPage
