import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import EmptyState from '../components/ui/EmptyState'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import { getApiErrorMessage, getAppointments, getInvoices, getServices, getTreatments } from '../services/api'
import PageShell from '../layouts/PageShell'

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const formatDateTime = (value) =>
  value
    ? new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '-'

const formatDate = (value) => (value ? new Intl.DateTimeFormat('vi-VN').format(new Date(value)) : '-')

const appointmentStatusLabels = {
  SCHEDULED: 'Chờ xử lý',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
}

const treatmentStatusLabels = {
  PLANNED: 'Dự kiến',
  IN_PROGRESS: 'Đang điều trị',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
}

const invoiceStatusLabels = {
  DRAFT: 'Nháp',
  UNPAID: 'Chưa thanh toán',
  PARTIALLY_PAID: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  VOID: 'Đã hủy',
}

const getInvoiceStatusClassName = (status) => {
  if (status === 'PAID') return 'bg-green-50 text-success'
  if (status === 'PARTIALLY_PAID') return 'bg-orange-100 text-warning'
  if (status === 'VOID') return 'bg-red-50 text-error'
  return 'bg-primary-light text-primary'
}

const getPriceStatus = (price) => {
  const now = new Date()
  const startDate = new Date(price.startDate)
  const endDate = price.endDate ? new Date(price.endDate) : null

  if (startDate > now) return 'Sắp áp dụng'
  if (endDate && endDate < now) return 'Giá cũ'
  return 'Đang áp dụng'
}

const parseTreatmentDescription = (description) => {
  if (!description) return { diagnosis: '', procedureDescription: '', note: '' }

  try {
    const parsed = JSON.parse(description)
    return {
      diagnosis: parsed.diagnosis || '',
      procedureDescription: parsed.procedureDescription || '',
      note: parsed.note || '',
    }
  } catch {
    return { diagnosis: '', procedureDescription: description, note: '' }
  }
}

const PatientPortalPage = () => {
  const [appointments, setAppointments] = useState([])
  const [treatments, setTreatments] = useState([])
  const [invoices, setInvoices] = useState([])
  const [services, setServices] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const loadPortal = async () => {
      try {
        const [appointmentData, treatmentData, invoiceData, serviceData] = await Promise.all([
          getAppointments(),
          getTreatments(),
          getInvoices(),
          getServices(),
        ])

        if (isMounted) {
          setAppointments(appointmentData)
          setTreatments(treatmentData)
          setInvoices(invoiceData)
          setServices(serviceData)
          setError('')
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải cổng bệnh nhân.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadPortal()

    return () => {
      isMounted = false
    }
  }, [])

  const now = useMemo(() => new Date(), [])
  const upcomingAppointments = useMemo(
    () =>
      appointments
        .filter((appointment) => new Date(appointment.scheduledAt) >= now && ['SCHEDULED', 'CONFIRMED'].includes(appointment.status))
        .sort((left, right) => new Date(left.scheduledAt) - new Date(right.scheduledAt))
        .slice(0, 5),
    [appointments, now],
  )
  const activeTreatments = useMemo(
    () => treatments.filter((treatment) => ['PLANNED', 'IN_PROGRESS'].includes(treatment.status)).slice(0, 5),
    [treatments],
  )
  const unpaidInvoices = useMemo(
    () => invoices.filter((invoice) => ['UNPAID', 'PARTIALLY_PAID'].includes(invoice.status)),
    [invoices],
  )
  const notifications = useMemo(() => {
    const sevenDaysFromNow = new Date(now)
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7)

    const appointmentNotifications = appointments
      .filter((appointment) => {
        const scheduledAt = new Date(appointment.scheduledAt)
        return scheduledAt >= now && scheduledAt <= sevenDaysFromNow && ['SCHEDULED', 'CONFIRMED'].includes(appointment.status)
      })
      .map((appointment) => ({
        id: `appointment-${appointment.id}`,
        icon: 'event',
        title: 'Lịch hẹn sắp tới',
        description: `${formatDateTime(appointment.scheduledAt)} với ${appointment.doctor?.fullName || 'bác sĩ'}`,
        to: '/appointments',
      }))

    const invoiceNotifications = unpaidInvoices.map((invoice) => ({
      id: `invoice-${invoice.id}`,
      icon: 'receipt_long',
      title: 'Hóa đơn cần thanh toán',
      description: `${invoice.invoiceNo} còn ${formatCurrency(invoice.remainingBalance ?? invoice.total)}`,
      to: `/invoices/${invoice.id}`,
    }))

    return [...appointmentNotifications, ...invoiceNotifications].slice(0, 6)
  }, [appointments, now, unpaidInvoices])

  const totals = [
    ['Lịch hẹn sắp tới', upcomingAppointments.length, 'event'],
    ['Đang điều trị', activeTreatments.length, 'medical_information'],
    ['Hóa đơn cần thanh toán', unpaidInvoices.length, 'receipt_long'],
    ['Số tiền còn lại', formatCurrency(unpaidInvoices.reduce((sum, invoice) => sum + Number(invoice.remainingBalance || 0), 0)), 'payments'],
  ]

  return (
    <PageShell>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Cổng bệnh nhân</h2>
          <p className="mt-1 text-text-secondary">Theo dõi lịch hẹn, điều trị, hóa đơn và các nhắc nhở quan trọng của bạn.</p>
        </div>
        <Link className="inline-flex w-fit items-center gap-2 rounded-xl bg-primary px-5 py-2.5 font-bold text-white shadow-lg" to="/appointments?action=create">
          <span className="material-symbols-outlined">add_circle</span>
          Đặt lịch hẹn
        </Link>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-error">{error}</div>}
      {isLoading && <LoadingSkeleton rows={6} />}

      {!isLoading && !error && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {totals.map(([label, value, icon]) => (
              <div key={label} className="rounded-2xl border border-border-base bg-bg-card p-5 shadow-sm">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-primary">
                  <span className="material-symbols-outlined">{icon}</span>
                </div>
                <p className="text-sm text-text-secondary">{label}</p>
                <h3 className="mt-1 text-2xl font-bold text-text-primary">{value}</h3>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-border-base bg-bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border-base px-5 py-4">
                <h3 className="text-lg font-bold">Lịch hẹn của tôi</h3>
                <Link className="text-sm font-bold text-primary" to="/appointments">Xem tất cả</Link>
              </div>
              <div className="divide-y divide-border-base">
                {upcomingAppointments.length === 0 && <EmptyState icon="event_busy" title="Chưa có lịch hẹn sắp tới" description="Bạn có thể đặt lịch mới khi cần thăm khám." />}
                {upcomingAppointments.map((appointment) => (
                  <div key={appointment.id} className="flex items-start justify-between gap-3 px-5 py-4">
                    <div>
                      <p className="font-bold text-text-primary">{formatDateTime(appointment.scheduledAt)}</p>
                      <p className="text-sm text-text-secondary">{appointment.doctor?.fullName || 'Bác sĩ'} • {appointment.reason || 'Khám nha khoa'}</p>
                    </div>
                    <span className="rounded-full bg-primary-light px-2.5 py-1 text-xs font-bold text-primary">{appointmentStatusLabels[appointment.status] || appointment.status}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-border-base bg-bg-card shadow-sm">
              <div className="border-b border-border-base px-5 py-4">
                <h3 className="text-lg font-bold">Thông báo</h3>
                <p className="mt-1 text-sm text-text-secondary">Nhắc lịch hẹn và hóa đơn cần xử lý.</p>
              </div>
              <div className="divide-y divide-border-base">
                {notifications.length === 0 && <EmptyState icon="notifications_off" title="Chưa có thông báo" description="Các nhắc nhở mới sẽ hiển thị tại đây." />}
                {notifications.map((item) => (
                  <Link key={item.id} className="flex items-start gap-3 px-5 py-4 hover:bg-surface-container-low" to={item.to}>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                      <span className="material-symbols-outlined">{item.icon}</span>
                    </div>
                    <div>
                      <p className="font-bold text-text-primary">{item.title}</p>
                      <p className="text-sm text-text-secondary">{item.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <section className="rounded-2xl border border-border-base bg-bg-card shadow-sm">
            <div className="border-b border-border-base px-5 py-4">
              <h3 className="text-lg font-bold">Hồ sơ điều trị của tôi</h3>
              <p className="mt-1 text-sm text-text-secondary">Theo dõi quá trình điều trị và răng liên quan.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-2">
              {treatments.length === 0 && <div className="xl:col-span-2"><EmptyState icon="medical_information" title="Chưa có hồ sơ điều trị" description="Hồ sơ điều trị sẽ hiển thị sau khi bác sĩ cập nhật." /></div>}
              {treatments.slice(0, 6).map((treatment) => {
                const details = parseTreatmentDescription(treatment.description)

                return (
                  <Link key={treatment.id} className="rounded-xl border border-border-base p-4 hover:bg-surface-container-low" to={`/treatments/${treatment.id}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-primary">{treatment.name}</p>
                        <p className="mt-1 text-sm text-text-secondary">{formatDate(treatment.startDate)} • Răng {treatment.toothNumber || '-'}</p>
                      </div>
                      <span className="rounded-full bg-secondary-light px-2.5 py-1 text-xs font-bold text-secondary">{treatmentStatusLabels[treatment.status] || treatment.status}</span>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-text-secondary">{details.diagnosis || details.procedureDescription || 'Chưa có ghi chú điều trị.'}</p>
                  </Link>
                )
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-border-base bg-bg-card shadow-sm">
            <div className="border-b border-border-base px-5 py-4">
              <h3 className="text-lg font-bold">Dịch vụ & bảng giá</h3>
              <p className="mt-1 text-sm text-text-secondary">Giá hiện tại và các mức giá đã áp dụng trước đây.</p>
            </div>
            <div className="grid grid-cols-1 gap-4 p-5 xl:grid-cols-2">
              {services.filter((service) => service.status === 'ACTIVE').slice(0, 6).map((service) => (
                <div key={service.id} className="rounded-xl border border-border-base p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-primary">{service.code}</p>
                      <h4 className="font-bold text-text-primary">{service.name}</h4>
                      <p className="mt-1 text-sm text-text-secondary">{service.description || 'Chưa có mô tả'}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary">{formatCurrency(service.currentPrice?.price)}</p>
                      <p className="text-[10px] font-bold uppercase text-text-muted">Giá hiện tại</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(service.prices || []).slice(0, 3).map((price) => (
                      <span key={price.id} className="rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-bold text-text-secondary">
                        {getPriceStatus(price)}: {formatCurrency(price.price)}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {services.filter((service) => service.status === 'ACTIVE').length === 0 && (
                <div className="xl:col-span-2">
                  <EmptyState icon="medical_services" title="Chưa có bảng giá" description="Bảng giá sẽ hiển thị khi phòng khám cập nhật dịch vụ." />
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border-base bg-bg-card shadow-sm">
            <div className="border-b border-border-base px-5 py-4">
              <h3 className="text-lg font-bold">Hóa đơn của tôi</h3>
              <p className="mt-1 text-sm text-text-secondary">Xem trạng thái thanh toán và số dư còn lại.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-bg-main">
                  <tr className="text-xs font-bold uppercase text-text-muted">
                    <th className="px-5 py-3">Mã hóa đơn</th>
                    <th className="px-5 py-3">Ngày lập</th>
                    <th className="px-5 py-3">Tổng tiền</th>
                    <th className="px-5 py-3">Còn lại</th>
                    <th className="px-5 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {invoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-surface-container-low">
                      <td className="px-5 py-4">
                        <Link className="font-bold text-primary" to={`/invoices/${invoice.id}`}>{invoice.invoiceNo}</Link>
                      </td>
                      <td className="px-5 py-4 text-sm text-text-secondary">{formatDate(invoice.issueDate)}</td>
                      <td className="px-5 py-4 text-sm font-bold">{formatCurrency(invoice.total)}</td>
                      <td className="px-5 py-4 text-sm font-bold text-error">{formatCurrency(invoice.remainingBalance)}</td>
                      <td className="px-5 py-4">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${getInvoiceStatusClassName(invoice.status)}`}>{invoiceStatusLabels[invoice.status] || invoice.status}</span>
                      </td>
                    </tr>
                  ))}
                  {invoices.length === 0 && (
                    <tr>
                      <td className="px-5 py-8 text-center text-text-secondary" colSpan="5">
                        Chưa có hóa đơn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </PageShell>
  )
}

export default PatientPortalPage
