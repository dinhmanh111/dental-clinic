import { useEffect, useMemo, useState } from 'react'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getReportsSummary } from '../services/api'
import EmptyState from '../components/ui/EmptyState'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import ResponsiveTable from '../components/ui/ResponsiveTable'

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const statusLabels = {
  SCHEDULED: 'Đã đặt lịch',
  CONFIRMED: 'Đã xác nhận',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
  PLANNED: 'Dự kiến',
  IN_PROGRESS: 'Đang điều trị',
}

const currentYear = new Date().getFullYear()

const ReportsPage = () => {
  const [report, setReport] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({
    year: String(currentYear),
    startDate: '',
    endDate: '',
  })

  useEffect(() => {
    let isMounted = true

    const loadReport = async () => {
      try {
        const data = await getReportsSummary({
          year: filters.year,
          ...(filters.startDate ? { startDate: filters.startDate } : {}),
          ...(filters.endDate ? { endDate: filters.endDate } : {}),
        })

        if (isMounted) {
          setReport(data)
          setError('')
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải báo cáo.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadReport()

    return () => {
      isMounted = false
    }
  }, [filters])

  const maxMonthlyRevenue = useMemo(() => {
    const values = report?.revenueByMonth?.map((item) => Number(item.revenue || 0)) || []
    return Math.max(...values, 1)
  }, [report])
  const maxYearlyRevenue = useMemo(() => {
    const values = report?.revenueByYear?.map((item) => Number(item.revenue || 0)) || []
    return Math.max(...values, 1)
  }, [report])
  const maxAppointments = useMemo(() => {
    const values = report?.appointmentStatistics?.byMonth?.map((item) => Number(item.count || 0)) || []
    return Math.max(...values, 1)
  }, [report])

  const updateFilter = (key, value) => {
    setIsLoading(true)
    setFilters((current) => ({ ...current, [key]: value }))
  }

  return (
    <PageShell>
      <div className="report-print-header flex flex-col xl:flex-row xl:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Báo cáo</h2>
          <p className="text-text-secondary mt-1">Doanh thu, lịch hẹn, hiệu suất bác sĩ và thống kê điều trị.</p>
        </div>
        <div className="print-hide flex flex-wrap items-center gap-3">
          <input className="h-11 w-28 rounded-xl border border-border-input px-3 text-sm" min="2000" type="number" value={filters.year} onChange={(event) => updateFilter('year', event.target.value)} />
          <input className="h-11 rounded-xl border border-border-input px-3 text-sm" type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} />
          <input className="h-11 rounded-xl border border-border-input px-3 text-sm" type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} />
          <button className="px-4 py-2 rounded-xl border border-border-base text-sm font-bold" type="button" onClick={() => window.print()}>
            In/Xuất PDF bằng trình duyệt
          </button>
        </div>
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-bold text-error">{error}</div>}
      {isLoading && <LoadingSkeleton rows={6} />}

      {!isLoading && !error && !report && <EmptyState icon="bar_chart" title="Chưa có báo cáo" description="Không có dữ liệu phù hợp với bộ lọc." />}

      {!isLoading && !error && report && (
        <div className="report-print-root space-y-8">
          <div className="report-print-section report-print-summary grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center text-primary mb-4">
                <span className="material-symbols-outlined">payments</span>
              </div>
              <p className="text-text-secondary text-sm font-medium">Doanh thu</p>
              <h3 className="text-2xl font-bold">{formatCurrency(report.totals.revenue)}</h3>
            </div>
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-secondary-light flex items-center justify-center text-secondary mb-4">
                <span className="material-symbols-outlined">event</span>
              </div>
              <p className="text-text-secondary text-sm font-medium">Lịch hẹn</p>
              <h3 className="text-2xl font-bold">{report.totals.appointments}</h3>
            </div>
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-orange-50 flex items-center justify-center text-warning mb-4">
                <span className="material-symbols-outlined">medical_information</span>
              </div>
              <p className="text-text-secondary text-sm font-medium">Hồ sơ điều trị</p>
              <h3 className="text-2xl font-bold">{report.totals.treatments}</h3>
            </div>
          </div>

          <div className="report-print-section grid grid-cols-1 xl:grid-cols-2 gap-card-gap">
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <h3 className="font-bold text-lg mb-6">Doanh thu theo tháng</h3>
              <div className="h-72 flex items-end justify-between gap-2">
                {report.revenueByMonth.map((item) => (
                  <div key={item.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full bg-primary/20 rounded-t-lg" title={formatCurrency(item.revenue)} style={{ height: `${Math.max((Number(item.revenue || 0) / maxMonthlyRevenue) * 100, Number(item.revenue || 0) > 0 ? 8 : 2)}%` }} />
                    <span className="text-xs text-text-secondary">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <h3 className="font-bold text-lg mb-6">Doanh thu theo năm</h3>
              <div className="h-72 flex items-end justify-between gap-2">
                {report.revenueByYear.map((item) => (
                  <div key={item.year} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full bg-secondary/20 rounded-t-lg" title={formatCurrency(item.revenue)} style={{ height: `${Math.max((Number(item.revenue || 0) / maxYearlyRevenue) * 100, Number(item.revenue || 0) > 0 ? 8 : 2)}%` }} />
                    <span className="text-xs text-text-secondary">{item.year}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="report-print-section grid grid-cols-1 xl:grid-cols-2 gap-card-gap">
            <div className="report-print-card bg-bg-card p-6 rounded-2xl border border-border-base shadow-sm">
              <h3 className="font-bold text-lg mb-6">Lịch hẹn theo tháng</h3>
              <div className="h-64 flex items-end justify-between gap-2">
                {report.appointmentStatistics.byMonth.map((item) => (
                  <div key={item.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full bg-primary/20 rounded-t-lg" title={`${item.count} lịch hẹn`} style={{ height: `${Math.max((Number(item.count || 0) / maxAppointments) * 100, Number(item.count || 0) > 0 ? 8 : 2)}%` }} />
                    <span className="text-xs text-text-secondary">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="report-print-card">
              <ResponsiveTable
                columns={[
                  { key: 'status', label: 'Trạng thái', render: (row) => statusLabels[row.status] || row.status },
                  { key: 'count', label: 'Số lượng' },
                ]}
                data={report.appointmentStatistics.byStatus}
                emptyState={<EmptyState icon="event_busy" title="Chưa có lịch hẹn" description="Không có lịch hẹn trong kỳ báo cáo." />}
              />
            </div>
          </div>

          <div className="report-print-section grid grid-cols-1 xl:grid-cols-2 gap-card-gap">
            <div className="report-print-card">
              <ResponsiveTable
                columns={[
                  { key: 'doctor', label: 'Bác sĩ', render: (row) => <span className="font-bold">{row.doctor?.fullName || 'Chưa xác định'}</span> },
                  { key: 'treatmentCount', label: 'Hồ sơ điều trị' },
                  { key: 'revenue', label: 'Doanh thu', render: (row) => <span className="font-bold text-primary">{formatCurrency(row.revenue)}</span> },
                ]}
                data={report.doctorPerformance}
                emptyState={<EmptyState icon="stethoscope" title="Chưa có hiệu suất bác sĩ" description="Chưa có hồ sơ điều trị trong kỳ." />}
              />
            </div>
            <div className="report-print-card">
              <ResponsiveTable
                columns={[
                  { key: 'name', label: 'Loại điều trị', render: (row) => <span className="font-bold">{row.name}</span> },
                  { key: 'count', label: 'Số lượng' },
                  { key: 'revenue', label: 'Doanh thu', render: (row) => <span className="font-bold text-primary">{formatCurrency(row.revenue)}</span> },
                ]}
                data={report.treatmentStatistics.byType}
                emptyState={<EmptyState icon="medical_information" title="Chưa có thống kê điều trị" description="Chưa có hồ sơ điều trị trong kỳ." />}
              />
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default ReportsPage
