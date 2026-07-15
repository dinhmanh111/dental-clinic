import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import {
  generatePayroll,
  getApiErrorMessage,
  getDoctorCoefficients,
  getDoctorPayrollYearly,
  getDoctors,
  getPayrollMonthly,
  getPayrollSettings,
  getPayrollYearly,
  getServices,
  updateDoctorCoefficient,
  updatePayroll,
  updatePayrollSettings,
} from '../services/api'

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const formatNumber = (value) =>
  new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 2,
  }).format(Number(value || 0))

const currentDate = new Date()

const weekdayFields = [
  ['1', 'Thứ 2'],
  ['2', 'Thứ 3'],
  ['3', 'Thứ 4'],
  ['4', 'Thứ 5'],
  ['5', 'Thứ 6'],
  ['6', 'Thứ 7'],
  ['0', 'Chủ nhật'],
]

const treatmentFields = [
  ['Khám tổng quát', 'Khám tổng quát'],
  ['Cạo vôi răng', 'Cạo vôi răng'],
  ['Trám răng', 'Trám răng'],
  ['Nhổ răng', 'Nhổ răng'],
  ['Điều trị tủy', 'Điều trị tủy'],
  ['Bọc răng sứ', 'Bọc răng sứ'],
  ['Cấy ghép Implant', 'Cấy ghép Implant'],
  ['Chỉnh nha', 'Chỉnh nha'],
  ['Tẩy trắng răng', 'Tẩy trắng răng'],
  ['Dịch vụ khác', 'Dịch vụ khác'],
]

const defaultSettings = {
  baseHourlyRate: 200000,
  weekdayShiftCoefficients: {
    0: 1.5,
    1: 1,
    2: 1,
    3: 1,
    4: 1,
    5: 1,
    6: 1.3,
  },
  treatmentCoefficients: {
    'Khám tổng quát': 0.02,
    'Cạo vôi răng': 0.03,
    'Trám răng': 0.05,
    'Nhổ răng': 0.08,
    'Điều trị tủy': 0.1,
    'Bọc răng sứ': 0.08,
    'Cấy ghép Implant': 0.12,
    'Chỉnh nha': 0.1,
    'Tẩy trắng răng': 0.05,
    'Dịch vụ khác': 0.05,
  },
  overtime: {
    enabled: true,
    thresholdHoursPerShift: 8,
    coefficient: 1.5,
  },
}

const normalizeSettings = (settings, coefficientFields = treatmentFields) => ({
  baseHourlyRate: Number(settings.baseHourlyRate || 0),
  weekdayShiftCoefficients: Object.fromEntries(
    weekdayFields.map(([key]) => [key, Number(settings.weekdayShiftCoefficients?.[key] || 0)]),
  ),
  treatmentCoefficients: Object.fromEntries(
    coefficientFields.map(([key]) => [key, Number(settings.treatmentCoefficients?.[key] || 0)]),
  ),
  overtime: {
    enabled: Boolean(settings.overtime?.enabled),
    thresholdHoursPerShift: Number(settings.overtime?.thresholdHoursPerShift || 0),
    coefficient: Number(settings.overtime?.coefficient || 0),
  },
})

const mergeSettings = (settings) => ({
  ...defaultSettings,
  ...settings,
  weekdayShiftCoefficients: {
    ...defaultSettings.weekdayShiftCoefficients,
    ...(settings?.weekdayShiftCoefficients || {}),
  },
  treatmentCoefficients: {
    ...defaultSettings.treatmentCoefficients,
    ...(settings?.treatmentCoefficients || {}),
  },
  overtime: {
    ...defaultSettings.overtime,
    ...(settings?.overtime || {}),
  },
})

const getStatusLabel = (status) => {
  if (status === 'PAID') return 'Đã chi trả'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Chờ xác nhận'
}

const toDateInputValue = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '')

const initialEditForm = {
  shiftPayment: '',
  deductions: '',
  netSalary: '',
  status: 'PENDING',
  paidAt: '',
}

const buildDoctorCoefficientForm = (coefficients) =>
  Object.fromEntries(
    coefficients.map((item) => [
      item.id,
      {
        degree: item.degree || '',
        coefficient: String(item.coefficient ?? ''),
        status: item.status || 'ACTIVE',
      },
    ]),
  )

const PayrollPage = () => {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('payrolls')
  const [doctors, setDoctors] = useState([])
  const [doctorCoefficients, setDoctorCoefficients] = useState([])
  const [doctorCoefficientForm, setDoctorCoefficientForm] = useState({})
  const [services, setServices] = useState([])
  const [monthlyReport, setMonthlyReport] = useState(null)
  const [yearlyReport, setYearlyReport] = useState(null)
  const [doctorYearlyReport, setDoctorYearlyReport] = useState(null)
  const [settingsForm, setSettingsForm] = useState(defaultSettings)
  const [selectedDoctorId, setSelectedDoctorId] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [editingPayroll, setEditingPayroll] = useState(null)
  const [editForm, setEditForm] = useState(initialEditForm)
  const [editError, setEditError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isReportLoading, setIsReportLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [savingDoctorCoefficientId, setSavingDoctorCoefficientId] = useState(null)
  const [filter, setFilter] = useState({
    month: String(currentDate.getMonth() + 1),
    year: String(currentDate.getFullYear()),
  })
  const [generateForm, setGenerateForm] = useState({
    doctorId: '',
    month: String(currentDate.getMonth() + 1),
    year: String(currentDate.getFullYear()),
  })

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        const [doctorData, doctorCoefficientData, settingsData, monthlyData, yearlyData, serviceData] = await Promise.all([
          getDoctors(),
          getDoctorCoefficients(),
          getPayrollSettings(),
          getPayrollMonthly({ month: filter.month, year: filter.year }),
          getPayrollYearly({ year: filter.year }),
          getServices(),
        ])

        if (isMounted) {
          setDoctors(doctorData)
          setDoctorCoefficients(doctorCoefficientData)
          setDoctorCoefficientForm(buildDoctorCoefficientForm(doctorCoefficientData))
          setSettingsForm(mergeSettings(settingsData))
          setMonthlyReport(monthlyData)
          setYearlyReport(yearlyData)
          setServices(serviceData)
          setGenerateForm((current) => (current.doctorId || !doctorData[0] ? current : { ...current, doctorId: String(doctorData[0].id) }))
          setSelectedDoctorId((current) => current || (doctorData[0] ? String(doctorData[0].id) : ''))
          setError('')
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải dữ liệu bảng lương.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchData()

    return () => {
      isMounted = false
    }
  }, [filter.month, filter.year])

  useEffect(() => {
    if (!selectedDoctorId) {
      return undefined
    }

    let isMounted = true

    const fetchDoctorReport = async () => {
      try {
        const report = await getDoctorPayrollYearly(selectedDoctorId, { year: filter.year })

        if (isMounted) {
          setDoctorYearlyReport(report)
          setError('')
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải báo cáo năm của bác sĩ.'))
        }
      } finally {
        if (isMounted) {
          setIsReportLoading(false)
        }
      }
    }

    fetchDoctorReport()

    return () => {
      isMounted = false
    }
  }, [filter.year, selectedDoctorId])

  const monthlyPayrolls = useMemo(() => monthlyReport?.payrolls || [], [monthlyReport])
  const yearlyDoctors = yearlyReport?.doctors || []
  const canManagePayroll = ['ADMIN', 'ACCOUNTANT'].includes(user?.role)
  const canManageDoctorCoefficients = user?.role === 'ADMIN'
  const existingGeneratePayroll = useMemo(
    () =>
      monthlyPayrolls.find(
        (payroll) =>
          String(payroll.doctorId) === String(generateForm.doctorId) &&
          String(payroll.periodMonth) === String(generateForm.month) &&
          String(payroll.periodYear) === String(generateForm.year),
      ),
    [generateForm.doctorId, generateForm.month, generateForm.year, monthlyPayrolls],
  )
  const existingGeneratePayrollIsPaid = existingGeneratePayroll?.status === 'PAID'

  const cards = useMemo(
    () => [
      ['Tổng thanh toán tháng', formatCurrency(monthlyReport?.totalSalary)],
      ['Số bác sĩ đã lập phiếu', monthlyReport?.totalDoctors || 0],
      ['Tổng giờ làm', `${formatNumber(monthlyReport?.totalWorkingHours)} giờ`],
      ['Tổng tiền theo ca', formatCurrency(monthlyReport?.overtimeTotal)],
    ],
    [monthlyReport],
  )

  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === String(selectedDoctorId))
  const getPayrollConvertedHours = (payroll) => (payroll.items || []).reduce((sum, item) => sum + Number(item.convertedHours || 0), 0)
  const getPayrollDoctorCoefficient = (payroll) => payroll.items?.[0]?.doctorCoefficient ?? null
  const treatmentCoefficientFields = useMemo(() => {
    const serviceFields = services.filter((service) => service.status === 'ACTIVE').map((service) => [service.name, service.name])
    return serviceFields.length ? [...serviceFields, ['Dịch vụ khác', 'Dịch vụ khác']] : treatmentFields
  }, [services])

  const showSuccess = (message) => {
    setSuccessMessage(message)
    window.setTimeout(() => setSuccessMessage(''), 2200)
  }

  const refreshReports = async ({ month = filter.month, year = filter.year, doctorId = selectedDoctorId } = {}) => {
    const [monthlyData, yearlyData, doctorReport] = await Promise.all([
      getPayrollMonthly({ month, year }),
      getPayrollYearly({ year }),
      doctorId ? getDoctorPayrollYearly(doctorId, { year }) : Promise.resolve(null),
    ])

    setMonthlyReport(monthlyData)
    setYearlyReport(yearlyData)
    setDoctorYearlyReport(doctorReport)
  }

  const openEditPayroll = (payroll) => {
    const shiftPayment = Number(payroll.breakdown?.overtimeBonus || payroll.bonus || 0)
    const deductions = Number(payroll.deductions || payroll.breakdown?.deductions || 0)

    setEditingPayroll(payroll)
    setEditForm({
      shiftPayment: String(shiftPayment),
      deductions: String(deductions),
      netSalary: String(Math.max(shiftPayment - deductions, 0)),
      status: payroll.status || 'PENDING',
      paidAt: toDateInputValue(payroll.paidAt),
    })
    setEditError('')
  }

  const closeEditPayroll = () => {
    if (isSubmitting) return

    setEditingPayroll(null)
    setEditForm(initialEditForm)
    setEditError('')
  }

  const updateEditForm = (field, value) => {
    setEditForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'deductions'
        ? { netSalary: String(Math.max(Number(current.shiftPayment || 0) - Number(value || 0), 0)) }
        : {}),
    }))
  }

  const updateWeekdayCoefficient = (key, value) => {
    setSettingsForm((current) => ({
      ...current,
      weekdayShiftCoefficients: {
        ...current.weekdayShiftCoefficients,
        [key]: value,
      },
    }))
  }

  const updateTreatmentCoefficient = (key, value) => {
    setSettingsForm((current) => ({
      ...current,
      treatmentCoefficients: {
        ...current.treatmentCoefficients,
        [key]: value,
      },
    }))
  }

  const updateDoctorCoefficientForm = (id, field, value) => {
    setDoctorCoefficientForm((current) => ({
      ...current,
      [id]: {
        ...(current[id] || {}),
        [field]: value,
      },
    }))
  }

  const handleSaveDoctorCoefficient = async (id) => {
    const form = doctorCoefficientForm[id]

    if (!form) return

    setError('')

    if (!form.degree.trim()) {
      setError('Bằng cấp/học hàm là bắt buộc.')
      return
    }

    if (Number(form.coefficient) <= 0) {
      setError('Hệ số bác sĩ phải lớn hơn 0.')
      return
    }

    setSavingDoctorCoefficientId(id)

    try {
      const updated = await updateDoctorCoefficient(id, {
        degree: form.degree.trim(),
        coefficient: Number(form.coefficient),
        status: form.status,
      })

      setDoctorCoefficients((current) => current.map((item) => (item.id === id ? updated : item)))
      setDoctorCoefficientForm((current) => ({
        ...current,
        [id]: {
          degree: updated.degree || '',
          coefficient: String(updated.coefficient ?? ''),
          status: updated.status || 'ACTIVE',
        },
      }))
      showSuccess('Đã cập nhật hệ số bác sĩ.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể cập nhật hệ số bác sĩ.'))
    } finally {
      setSavingDoctorCoefficientId(null)
    }
  }

  const handleSaveSettings = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const settings = await updatePayrollSettings(normalizeSettings(settingsForm, treatmentCoefficientFields))
      setSettingsForm(mergeSettings(settings))
      showSuccess('Đã lưu cấu hình bảng lương.')
    } catch (apiError) {
      setError(getApiErrorMessage(apiError, 'Không thể lưu cấu hình bảng lương.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGeneratePayroll = async (event) => {
    event.preventDefault()
    setError('')
    const month = Number(generateForm.month)
    const year = Number(generateForm.year)

    if (existingGeneratePayrollIsPaid) {
      setFilter({ month: String(month), year: String(year) })
      setSelectedDoctorId(String(generateForm.doctorId))
      setError('Phiếu lương tháng này đã chi trả, không thể tính lại.')
      return
    }

    setIsSubmitting(true)

    try {
      await generatePayroll({
        doctorId: Number(generateForm.doctorId),
        month,
        year,
      })

      const [monthlyData, yearlyData, doctorReport] = await Promise.all([
        getPayrollMonthly({ month, year }),
        getPayrollYearly({ year }),
        getDoctorPayrollYearly(generateForm.doctorId, { year }),
      ])

      setMonthlyReport(monthlyData)
      setYearlyReport(yearlyData)
      setDoctorYearlyReport(doctorReport)
      setFilter({ month: String(month), year: String(year) })
      setSelectedDoctorId(String(generateForm.doctorId))
      showSuccess(existingGeneratePayroll ? 'Đã tính lại phiếu lương cho bác sĩ.' : 'Đã lập phiếu lương cho bác sĩ.')
    } catch (apiError) {
      const message = getApiErrorMessage(apiError, 'Không thể lập phiếu lương.')

      if (apiError.response?.status === 409) {
        await refreshReports({ month, year, doctorId: generateForm.doctorId })
        setFilter({ month: String(month), year: String(year) })
        setSelectedDoctorId(String(generateForm.doctorId))
      }

      setError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdatePayroll = async (event) => {
    event.preventDefault()

    if (!editingPayroll) return

    setEditError('')

    if (!editForm.shiftPayment || !editForm.netSalary) {
      setEditError('Phiếu lương chưa có tiền theo ca hợp lệ.')
      return
    }

    if (Number(editForm.shiftPayment) < 0 || Number(editForm.deductions || 0) < 0 || Number(editForm.netSalary) < 0) {
      setEditError('Các khoản tiền không được nhỏ hơn 0.')
      return
    }

    setIsSubmitting(true)

    try {
      await updatePayroll(editingPayroll.id, {
        baseSalary: 0,
        bonus: Number(editForm.shiftPayment || 0),
        deductions: Number(editForm.deductions || 0),
        netSalary: Math.max(Number(editForm.shiftPayment || 0) - Number(editForm.deductions || 0), 0),
        status: editForm.status,
        paidAt: editForm.status === 'PAID' ? editForm.paidAt || new Date().toISOString().slice(0, 10) : undefined,
      })

      await refreshReports({
        month: editingPayroll.periodMonth,
        year: editingPayroll.periodYear,
        doctorId: editingPayroll.doctorId,
      })
      setFilter({ month: String(editingPayroll.periodMonth), year: String(editingPayroll.periodYear) })
      setSelectedDoctorId(String(editingPayroll.doctorId))
      setEditingPayroll(null)
      setEditForm(initialEditForm)
      setEditError('')
      showSuccess('Đã cập nhật phiếu lương.')
    } catch (apiError) {
      setEditError(getApiErrorMessage(apiError, 'Không thể cập nhật phiếu lương.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Tính lương bác sĩ</h2>
          <p className="text-text-secondary mt-1">Cấu hình hệ số, lập phiếu lương và theo dõi báo cáo lương bác sĩ.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="h-11 rounded-xl border border-border-input px-3 text-sm"
            value={filter.month}
            onChange={(event) => {
              setIsLoading(true)
              setFilter((current) => ({ ...current, month: event.target.value }))
            }}
          >
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                Tháng {index + 1}
              </option>
            ))}
          </select>
          <input
            className="h-11 w-28 rounded-xl border border-border-input px-3 text-sm"
            type="number"
            value={filter.year}
            onChange={(event) => {
              setIsLoading(true)
              setIsReportLoading(true)
              setFilter((current) => ({ ...current, year: event.target.value }))
            }}
          />
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-error">{error}</div>}
      {successMessage && <div className="mb-4 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-bold text-success">{successMessage}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-bg-card rounded-2xl border border-border-base p-5 shadow-sm">
            <p className="text-sm text-text-secondary">{label}</p>
            <h3 className="text-2xl font-bold mt-1">{value}</h3>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-border-base bg-bg-card p-2 shadow-sm">
        {[
          ['payrolls', 'Phiếu lương'],
          ['settings', 'Cấu hình'],
          ['yearly', 'Báo cáo năm'],
        ].map(([id, label]) => (
          <button
            key={id}
            className={`px-4 py-2 rounded-xl text-sm font-bold ${activeTab === id ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-container'}`}
            type="button"
            onClick={() => setActiveTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 text-center text-text-secondary">Đang tải dữ liệu bảng lương...</div>}

      {!isLoading && activeTab === 'payrolls' && (
        <div className="space-y-6">
          <form className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm" onSubmit={handleGeneratePayroll}>
            <h3 className="text-lg font-bold mb-4">Lập phiếu lương tháng</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                className="h-11 rounded-xl border border-border-input px-3 text-sm"
                required
                value={generateForm.doctorId}
                onChange={(event) => setGenerateForm((current) => ({ ...current, doctorId: event.target.value }))}
              >
                <option value="">Chọn bác sĩ</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.fullName}
                  </option>
                ))}
              </select>
              <select
                className="h-11 rounded-xl border border-border-input px-3 text-sm"
                value={generateForm.month}
                onChange={(event) => setGenerateForm((current) => ({ ...current, month: event.target.value }))}
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>
                    Tháng {index + 1}
                  </option>
                ))}
              </select>
              <input
                className="h-11 rounded-xl border border-border-input px-3 text-sm"
                min="2000"
                type="number"
                value={generateForm.year}
                onChange={(event) => setGenerateForm((current) => ({ ...current, year: event.target.value }))}
              />
            </div>
            {existingGeneratePayroll && (
              <p className={`mt-3 text-sm font-bold ${existingGeneratePayrollIsPaid ? 'text-error' : 'text-warning'}`}>
                {existingGeneratePayrollIsPaid
                  ? 'Phiếu lương tháng này đã chi trả, không thể tính lại.'
                  : 'Bác sĩ này đã có phiếu lương trong tháng đã chọn. Bấm tính lại để cập nhật các ca mới.'}
              </p>
            )}
            <button className="mt-4 px-5 py-2.5 bg-primary text-white font-bold rounded-xl disabled:cursor-not-allowed disabled:opacity-60" disabled={isSubmitting || existingGeneratePayrollIsPaid} type="submit">
              {isSubmitting ? 'Đang xử lý...' : existingGeneratePayroll ? 'Tính lại phiếu lương' : 'Lập phiếu lương'}
            </button>
          </form>

          <div className="bg-bg-card rounded-2xl border border-border-base overflow-hidden shadow-sm">
            <table className="w-full text-left">
              <thead className="bg-bg-main border-b border-border-base">
                <tr>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Bác sĩ</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Kỳ lương</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Giờ quy đổi</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Hệ số bác sĩ</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Tiền theo ca</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Tổng thanh toán</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Trạng thái</th>
                  {canManagePayroll && <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase text-right">Hành động</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-base">
                {monthlyPayrolls.map((payroll) => (
                  <tr key={payroll.id}>
                    <td className="px-5 py-4 font-bold">{payroll.doctor?.fullName}</td>
                    <td className="px-5 py-4 text-sm">
                      {payroll.periodMonth}/{payroll.periodYear}
                    </td>
                    <td className="px-5 py-4 text-sm">{formatNumber(getPayrollConvertedHours(payroll))}</td>
                    <td className="px-5 py-4 text-sm">
                      {getPayrollDoctorCoefficient(payroll) === null ? '-' : formatNumber(getPayrollDoctorCoefficient(payroll))}
                    </td>
                    <td className="px-5 py-4 text-sm">{formatCurrency(payroll.breakdown?.overtimeBonus)}</td>
                    <td className="px-5 py-4 font-bold text-primary">{formatCurrency(payroll.breakdown?.totalSalary || payroll.netSalary)}</td>
                    <td className="px-5 py-4 text-sm">{getStatusLabel(payroll.status)}</td>
                    {canManagePayroll && (
                      <td className="px-5 py-4 text-right">
                        <button
                          className="rounded-lg border border-border-base px-3 py-1.5 text-sm font-bold text-primary hover:bg-primary-light disabled:cursor-not-allowed disabled:text-text-muted disabled:hover:bg-transparent"
                          type="button"
                          disabled={payroll.status === 'PAID'}
                          onClick={() => openEditPayroll(payroll)}
                        >
                          Sửa
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
                {monthlyPayrolls.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-text-secondary" colSpan={canManagePayroll ? 8 : 7}>
                      Chưa có phiếu lương trong tháng này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!isLoading && activeTab === 'settings' && (
        <form className="space-y-6" onSubmit={handleSaveSettings}>
          <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
            <h3 className="text-lg font-bold mb-4">Số tiền một giờ</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <label className="block">
                <span className="text-sm font-bold text-text-secondary">Số tiền một giờ</span>
                <input
                  className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                  min="1"
                  type="number"
                  value={settingsForm.baseHourlyRate}
                  onChange={(event) => setSettingsForm((current) => ({ ...current, baseHourlyRate: event.target.value }))}
                />
              </label>
            </div>
          </div>

          <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
            <h3 className="text-lg font-bold mb-4">Hệ số ca làm việc theo ngày</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-7 gap-4">
              {weekdayFields.map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-sm font-bold text-text-secondary">{label}</span>
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                    min="0"
                    step="0.1"
                    type="number"
                    value={settingsForm.weekdayShiftCoefficients[key]}
                    onChange={(event) => updateWeekdayCoefficient(key, event.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
            <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-lg font-bold">Hệ số bác sĩ theo học hàm/học vị</h3>
                <p className="text-sm text-text-secondary mt-1">Áp dụng khi lập hoặc tính lại phiếu lương.</p>
              </div>
              {!canManageDoctorCoefficients && <p className="text-sm font-bold text-warning">Chỉ quản trị viên được sửa hệ số.</p>}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-bg-main border-b border-border-base">
                  <tr>
                    <th className="px-4 py-3 text-xs font-bold text-text-muted uppercase">Học hàm/học vị</th>
                    <th className="px-4 py-3 text-xs font-bold text-text-muted uppercase">Hệ số</th>
                    <th className="px-4 py-3 text-xs font-bold text-text-muted uppercase">Trạng thái</th>
                    {canManageDoctorCoefficients && <th className="px-4 py-3 text-xs font-bold text-text-muted uppercase text-right">Hành động</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {doctorCoefficients.map((item) => {
                    const form = doctorCoefficientForm[item.id] || { degree: item.degree, coefficient: item.coefficient, status: item.status }

                    return (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <input
                            className="h-10 w-full min-w-44 rounded-xl border border-border-input px-3 text-sm disabled:bg-surface-container-low"
                            value={form.degree}
                            disabled={!canManageDoctorCoefficients || savingDoctorCoefficientId === item.id}
                            onChange={(event) => updateDoctorCoefficientForm(item.id, 'degree', event.target.value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            className="h-10 w-28 rounded-xl border border-border-input px-3 text-sm disabled:bg-surface-container-low"
                            min="0.01"
                            step="0.01"
                            type="number"
                            value={form.coefficient}
                            disabled={!canManageDoctorCoefficients || savingDoctorCoefficientId === item.id}
                            onChange={(event) => updateDoctorCoefficientForm(item.id, 'coefficient', event.target.value)}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            className="h-10 rounded-xl border border-border-input px-3 text-sm disabled:bg-surface-container-low"
                            value={form.status}
                            disabled={!canManageDoctorCoefficients || savingDoctorCoefficientId === item.id}
                            onChange={(event) => updateDoctorCoefficientForm(item.id, 'status', event.target.value)}
                          >
                            <option value="ACTIVE">Đang áp dụng</option>
                            <option value="INACTIVE">Ngưng áp dụng</option>
                          </select>
                        </td>
                        {canManageDoctorCoefficients && (
                          <td className="px-4 py-3 text-right">
                            <button
                              className="rounded-lg border border-border-base px-3 py-1.5 text-sm font-bold text-primary hover:bg-primary-light disabled:cursor-not-allowed disabled:text-text-muted disabled:hover:bg-transparent"
                              type="button"
                              disabled={savingDoctorCoefficientId === item.id}
                              onClick={() => handleSaveDoctorCoefficient(item.id)}
                            >
                              {savingDoctorCoefficientId === item.id ? 'Đang lưu...' : 'Lưu'}
                            </button>
                          </td>
                        )}
                      </tr>
                    )
                  })}
                  {doctorCoefficients.length === 0 && (
                    <tr>
                      <td className="px-4 py-6 text-center text-text-secondary" colSpan={canManageDoctorCoefficients ? 4 : 3}>
                        Chưa có hệ số bác sĩ.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
            <h3 className="text-lg font-bold mb-4">Hệ số điều trị đặc biệt</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
              {treatmentCoefficientFields.map(([key, label]) => (
                <label key={key} className="block">
                  <span className="text-sm font-bold text-text-secondary">{label}</span>
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                    min="0"
                    step="0.01"
                    type="number"
                    value={settingsForm.treatmentCoefficients[key] ?? 0}
                    onChange={(event) => updateTreatmentCoefficient(key, event.target.value)}
                  />
                </label>
              ))}
            </div>
            <button className="mt-5 px-5 py-2.5 bg-primary text-white font-bold rounded-xl" disabled={isSubmitting} type="submit">
              Lưu cấu hình
            </button>
          </div>
        </form>
      )}

      {!isLoading && activeTab === 'yearly' && (
        <div className="space-y-6">
          <div className="bg-bg-card rounded-2xl border border-border-base overflow-hidden shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 border-b border-border-base">
              <div>
                <h3 className="text-lg font-bold">Báo cáo lương tất cả bác sĩ năm {filter.year}</h3>
                <p className="text-sm text-text-secondary mt-1">Tổng thanh toán năm: {formatCurrency(yearlyReport?.totalSalary)}</p>
              </div>
            </div>
            <table className="w-full text-left">
              <thead className="bg-bg-main border-b border-border-base">
                <tr>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Bác sĩ</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Tổng thanh toán</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Tiền theo ca</th>
                  <th className="px-5 py-3 text-xs font-bold text-text-muted uppercase">Tổng giờ làm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-base">
                {yearlyDoctors.map((item) => (
                  <tr key={item.doctor?.id}>
                    <td className="px-5 py-4 font-bold">{item.doctor?.fullName}</td>
                    <td className="px-5 py-4 font-bold text-primary">{formatCurrency(item.totalSalary)}</td>
                    <td className="px-5 py-4 text-sm">{formatCurrency(item.overtimeTotal)}</td>
                    <td className="px-5 py-4 text-sm">{formatNumber(item.monthly?.reduce((sum, month) => sum + Number(month.payroll?.breakdown?.totalWorkingHours || 0), 0))} giờ</td>
                  </tr>
                ))}
                {yearlyDoctors.length === 0 && (
                  <tr>
                    <td className="px-5 py-8 text-center text-text-secondary" colSpan="4">
                      Chưa có dữ liệu lương trong năm này.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-lg font-bold">Báo cáo lương một bác sĩ</h3>
                <p className="text-sm text-text-secondary mt-1">{selectedDoctor ? selectedDoctor.fullName : 'Chọn bác sĩ để xem chi tiết theo tháng.'}</p>
              </div>
              <select
                className="h-11 rounded-xl border border-border-input px-3 text-sm"
                value={selectedDoctorId}
                onChange={(event) => {
                  setDoctorYearlyReport(null)
                  setIsReportLoading(true)
                  setSelectedDoctorId(event.target.value)
                }}
              >
                <option value="">Chọn bác sĩ</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    {doctor.fullName}
                  </option>
                ))}
              </select>
            </div>

            {isReportLoading && <div className="rounded-xl border border-border-base p-6 text-center text-text-secondary">Đang tải báo cáo bác sĩ...</div>}

            {!isReportLoading && doctorYearlyReport && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
                <div className="rounded-xl border border-border-base p-4">
                  <p className="text-sm text-text-secondary">Tổng thanh toán năm</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(doctorYearlyReport.totalSalary)}</p>
                </div>
                <div className="rounded-xl border border-border-base p-4">
                  <p className="text-sm text-text-secondary">Tiền theo ca</p>
                  <p className="text-xl font-bold mt-1">{formatCurrency(doctorYearlyReport.overtimeTotal)}</p>
                </div>
                <div className="rounded-xl border border-border-base p-4">
                  <p className="text-sm text-text-secondary">Tổng giờ làm</p>
                  <p className="text-xl font-bold mt-1">{formatNumber(doctorYearlyReport.monthly?.reduce((sum, month) => sum + Number(month.payroll?.breakdown?.totalWorkingHours || 0), 0))} giờ</p>
                </div>
              </div>
            )}

            {!isReportLoading && doctorYearlyReport && (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {doctorYearlyReport.monthly.map((item) => (
                  <div key={item.month} className="rounded-xl border border-border-base p-4">
                    <p className="text-sm font-bold">Tháng {item.month}</p>
                    <p className="text-primary font-bold mt-1">{formatCurrency(item.totalSalary)}</p>
                    <p className="text-xs text-text-secondary mt-1">Tiền ca {formatCurrency(item.overtimeBonus)}</p>
                  </div>
                ))}
              </div>
            )}

            {!isReportLoading && !doctorYearlyReport && <div className="rounded-xl border border-border-base p-6 text-center text-text-secondary">Chưa có báo cáo bác sĩ.</div>}
          </div>
        </div>
      )}

      {editingPayroll && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4">
          <form className="w-full max-w-2xl rounded-2xl bg-bg-card shadow-2xl" onSubmit={handleUpdatePayroll}>
            <div className="flex items-start justify-between gap-4 border-b border-border-base p-5">
              <div>
                <h3 className="text-lg font-bold text-text-primary">Sửa thanh toán lương</h3>
                <p className="text-sm text-text-secondary mt-1">
                  {editingPayroll.doctor?.fullName} - tháng {editingPayroll.periodMonth}/{editingPayroll.periodYear}
                </p>
              </div>
              <button className="rounded-lg p-2 text-text-muted hover:bg-surface-container" type="button" onClick={closeEditPayroll}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="space-y-4 p-5">
              {editError && <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-error">{editError}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-sm font-bold text-text-secondary">Tiền theo ca</span>
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border-input bg-surface-container-low px-3 text-sm font-bold text-text-primary"
                    min="0"
                    readOnly
                    type="number"
                    value={editForm.shiftPayment}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-text-secondary">Khấu trừ</span>
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                    min="0"
                    type="number"
                    value={editForm.deductions}
                    onChange={(event) => updateEditForm('deductions', event.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-text-secondary">Tổng thanh toán</span>
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border-input bg-surface-container-low px-3 text-sm font-bold text-primary"
                    min="0"
                    readOnly
                    type="number"
                    value={editForm.netSalary}
                  />
                </label>
                <label className="block">
                  <span className="text-sm font-bold text-text-secondary">Trạng thái</span>
                  <select
                    className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                    value={editForm.status}
                    onChange={(event) => updateEditForm('status', event.target.value)}
                  >
                    <option value="PENDING">Chờ xác nhận</option>
                    <option value="PAID">Đã chi trả</option>
                    <option value="CANCELLED">Đã hủy</option>
                  </select>
                </label>
                {editForm.status === 'PAID' && (
                  <label className="block">
                    <span className="text-sm font-bold text-text-secondary">Ngày chi trả</span>
                    <input
                      className="mt-2 h-11 w-full rounded-xl border border-border-input px-3 text-sm"
                      type="date"
                      value={editForm.paidAt}
                      onChange={(event) => updateEditForm('paidAt', event.target.value)}
                    />
                  </label>
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border-base p-5 sm:flex-row sm:justify-end">
              <button className="rounded-xl border border-border-base px-5 py-2.5 font-bold text-text-secondary hover:bg-surface-container" type="button" onClick={closeEditPayroll}>
                Hủy
              </button>
              <button className="rounded-xl bg-primary px-5 py-2.5 font-bold text-white disabled:opacity-70" disabled={isSubmitting} type="submit">
                {isSubmitting ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </PageShell>
  )
}

export default PayrollPage
