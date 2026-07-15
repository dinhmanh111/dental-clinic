import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AreaLineChart, DonutChart, HorizontalMetricList, RoundedBarChart } from '../components/charts/DashboardCharts'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getDashboardSummary } from '../services/api'
import EmptyState from '../components/ui/EmptyState'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'

const formatCurrencyCompact = (value) =>
  new Intl.NumberFormat('vi-VN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value || 0)) + 'đ'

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
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '-'

const getStatusLabel = (status) => {
  if (status === 'CONFIRMED') return 'Đã xác nhận'
  if (status === 'COMPLETED') return 'Hoàn tất'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Đã đặt lịch'
}

const activityIcons = {
  PATIENT: 'person_add',
  APPOINTMENT: 'event',
  TREATMENT: 'medical_information',
  INVOICE: 'receipt_long',
}

const DashboardPage = () => {
  const { user } = useAuth()
  const [summary, setSummary] = useState(null)
  const [revenueChartMode, setRevenueChartMode] = useState('actual')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchSummary = async () => {
      try {
        const data = await getDashboardSummary()

        if (isMounted) {
          setSummary(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải dữ liệu tổng quan.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchSummary()

    return () => {
      isMounted = false
    }
  }, [])

  const scheduledCount = summary?.appointmentStatusStatistics?.find((item) => item.status === 'SCHEDULED')?.count || 0
  const totalStatusCount = summary?.appointmentStatusStatistics?.reduce((sum, item) => sum + Number(item.count || 0), 0) || 0
  const quickActions = [
    { to: '/patients', icon: 'person_add', label: 'Bệnh nhân', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR'] },
    { to: '/appointments', icon: 'add_task', label: 'Lịch hẹn', roles: ['ADMIN', 'RECEPTIONIST', 'DOCTOR'] },
    { to: '/treatments', icon: 'medical_information', label: 'Điều trị', roles: ['ADMIN', 'DOCTOR'] },
    { to: '/invoices', icon: 'description', label: 'Hóa đơn', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
    { to: '/reports', icon: 'bar_chart', label: 'Báo cáo', roles: ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'] },
  ].filter((item) => item.roles.includes(user?.role))
  const revenueCardLink = ['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT'].includes(user?.role) ? '/reports' : null
  const doctorsCardLink = user?.role === 'ADMIN' ? '/doctors' : null
  const revenueChartData = revenueChartMode === '7d' ? summary?.revenueChartData || [] : summary?.revenueTrend || summary?.revenueChartData || []

  return (
    <PageShell>
      {isLoading && <LoadingSkeleton rows={6} />}

      {!isLoading && error && <div className="bg-red-50 rounded-2xl border border-red-100 p-6 text-error font-bold mb-8">{error}</div>}

      {!isLoading && !error && !summary && (
        <EmptyState icon="dashboard" title="Chưa có dữ liệu tổng quan" description="Dữ liệu sẽ xuất hiện sau khi có bệnh nhân, lịch hẹn hoặc thanh toán." />
      )}

      {!isLoading && !error && summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-card-gap mb-8">
            <Link className="block bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base hover:translate-y-[-4px] transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20" to="/patients">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-primary-light text-primary rounded-xl">
                  <span className="material-symbols-outlined">groups</span>
                </div>
                <span className="text-success flex items-center font-bold text-sm">
                  <span className="material-symbols-outlined text-[18px]">trending_up</span> Real
                </span>
              </div>
              <p className="text-text-secondary text-xs uppercase tracking-wider">Tổng bệnh nhân</p>
              <h3 className="text-2xl font-bold mt-1">{summary.totalPatients}</h3>
            </Link>
            <Link className="block bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base hover:translate-y-[-4px] transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20" to="/appointments">
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-secondary-light text-secondary rounded-xl">
                  <span className="material-symbols-outlined">calendar_today</span>
                </div>
                <span className="text-warning flex items-center font-bold text-sm">{scheduledCount} chờ xử lý</span>
              </div>
              <p className="text-text-secondary text-xs uppercase tracking-wider">Lịch hẹn hôm nay</p>
              <h3 className="text-2xl font-bold mt-1">{summary.todaysAppointments}</h3>
            </Link>
            <Link className="block bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base hover:translate-y-[-4px] transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20" to={revenueCardLink || '/'}>
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-orange-100 text-warning rounded-xl">
                  <span className="material-symbols-outlined">monetization_on</span>
                </div>
                <span className="text-success flex items-center font-bold text-sm">
                  <span className="material-symbols-outlined text-[18px]">payments</span> {summary.pendingInvoices} nợ
                </span>
              </div>
              <p className="text-text-secondary text-xs uppercase tracking-wider">Doanh thu tháng</p>
              <h3 className="text-2xl font-bold mt-1">{formatCurrencyCompact(summary.monthlyRevenue)}</h3>
            </Link>
            <Link className="block bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base hover:translate-y-[-4px] transition-transform duration-300 focus:outline-none focus:ring-2 focus:ring-primary/20" to={doctorsCardLink || '/appointments'}>
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 bg-surface-container-high text-on-surface-variant rounded-xl">
                  <span className="material-symbols-outlined">stethoscope</span>
                </div>
                <span className="text-text-secondary flex items-center font-bold text-sm">{summary.pendingInvoices} hóa đơn chờ</span>
              </div>
              <p className="text-text-secondary text-xs uppercase tracking-wider">Bác sĩ hoạt động</p>
              <h3 className="text-2xl font-bold mt-1">{summary.activeDoctors}</h3>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-card-gap">
            <div className="lg:col-span-2 bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <div className="flex items-center justify-between mb-6">
                <h4 className="text-lg font-bold">Xu hướng doanh thu</h4>
                <div className="flex gap-2">
                  <button
                    className={`px-3 py-1.5 text-xs rounded-lg ${revenueChartMode === '7d' ? 'bg-primary text-white' : 'bg-surface-container text-text-primary'}`}
                    type="button"
                    onClick={() => setRevenueChartMode('7d')}
                  >
                    7 Ngày
                  </button>
                  <button
                    className={`px-3 py-1.5 text-xs rounded-lg ${revenueChartMode === 'actual' ? 'bg-primary text-white' : 'bg-surface-container text-text-primary'}`}
                    type="button"
                    onClick={() => setRevenueChartMode('actual')}
                  >
                    Thực tế
                  </button>
                </div>
              </div>
              <AreaLineChart data={revenueChartData} formatValue={formatCurrency} />
            </div>
            <div className="bg-primary p-6 rounded-2xl shadow-lg text-white">
              <h4 className="text-lg font-bold mb-6">Thao tác nhanh</h4>
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map((action) => (
                  <Link key={action.to} to={action.to} className="flex flex-col items-center justify-center p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-all gap-2 group">
                    <span className="material-symbols-outlined group-hover:scale-110 transition-transform">{action.icon}</span>
                    <span className="text-xs font-bold">{action.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-card-gap mt-8">
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-6">Doanh thu 6 tháng</h4>
              {summary.revenueTrend?.length === 0 ? (
                <EmptyState icon="payments" title="Chưa có doanh thu" description="Chưa có thanh toán trong kỳ." />
              ) : (
                <RoundedBarChart data={summary.revenueTrend || []} formatValue={formatCurrency} tone="secondary" />
              )}
            </div>
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-6">Xu hướng lịch hẹn</h4>
              {summary.appointmentTrend?.length === 0 ? (
                <EmptyState icon="event_busy" title="Chưa có lịch hẹn" description="Chưa có lịch hẹn trong kỳ." />
              ) : (
                <RoundedBarChart data={summary.appointmentTrend || []} formatValue={(value) => `${value} lịch hẹn`} valueKey="count" />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-card-gap mt-8">
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Bệnh nhân mới</h4>
              <div className="space-y-3">
                {summary.recentPatients?.length === 0 && <p className="text-sm text-text-secondary">Chưa có bệnh nhân.</p>}
                {summary.recentPatients?.map((patient) => (
                  <Link key={patient.id} to={`/patients/${patient.id}`} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low">
                    <div>
                      <p className="font-bold text-sm">{patient.fullName}</p>
                      <p className="text-xs text-text-secondary">{patient.phone}</p>
                    </div>
                    <span className="material-symbols-outlined text-text-muted">chevron_right</span>
                  </Link>
                ))}
              </div>
            </div>
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Lịch hẹn sắp tới</h4>
              <div className="space-y-3">
                {summary.upcomingAppointments?.length === 0 && <p className="text-sm text-text-secondary">Không có lịch hẹn sắp tới.</p>}
                {summary.upcomingAppointments?.map((appointment) => (
                  <div key={appointment.id} className="p-3 rounded-xl bg-surface-container-low">
                    <p className="font-bold text-sm">{appointment.patient?.fullName}</p>
                    <p className="text-xs text-text-secondary">
                      {formatDateTime(appointment.scheduledAt)} • {appointment.doctor?.fullName}
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Trạng thái lịch hẹn</h4>
              <div className="space-y-4">
                {totalStatusCount === 0 && <p className="text-sm text-text-secondary">Chưa có dữ liệu lịch hẹn.</p>}
                {totalStatusCount > 0 && (
                  <DonutChart data={summary.appointmentStatusStatistics || []} label="Tổng lịch hẹn" total={totalStatusCount} />
                )}
                <div className="grid grid-cols-2 gap-2">
                  {summary.appointmentStatusStatistics?.map((item) => (
                    <div key={item.status} className="rounded-xl bg-surface-container-low px-3 py-2">
                      <p className="text-xs text-text-secondary">{getStatusLabel(item.status)}</p>
                      <p className="font-bold">{item.count}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-card-gap mt-8">
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Bác sĩ nổi bật</h4>
              {summary.topDoctors?.length === 0 ? (
                <p className="text-sm text-text-secondary">Chưa có dữ liệu bác sĩ.</p>
              ) : (
                <HorizontalMetricList
                  data={(summary.topDoctors || []).map((item) => ({
                    label: item.doctor?.fullName || 'Chưa xác định',
                    value: item.revenue,
                  }))}
                  formatValue={formatCurrencyCompact}
                />
              )}
            </div>
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Dịch vụ nổi bật</h4>
              {summary.topServices?.length === 0 ? (
                <p className="text-sm text-text-secondary">Chưa có dữ liệu dịch vụ.</p>
              ) : (
                <HorizontalMetricList
                  data={(summary.topServices || []).map((item) => ({
                    label: item.name,
                    value: item.treatmentCount,
                  }))}
                  formatValue={(value) => `${value} lượt`}
                />
              )}
            </div>
            <div className="bg-bg-card p-6 rounded-2xl shadow-sm border border-border-base">
              <h4 className="text-lg font-bold mb-4">Hoạt động gần đây</h4>
              <div className="space-y-3">
                {summary.recentActivities?.length === 0 && <p className="text-sm text-text-secondary">Chưa có hoạt động.</p>}
                {summary.recentActivities?.map((activity) => (
                  <div key={activity.id} className="flex gap-3 rounded-xl bg-surface-container-low p-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-bg-card text-primary">
                      <span className="material-symbols-outlined text-[20px]">{activityIcons[activity.type] || 'history'}</span>
                    </div>
                    <div>
                      <p className="font-bold text-sm">{activity.title}</p>
                      <p className="text-xs text-text-secondary">{activity.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </PageShell>
  )
}

export default DashboardPage
