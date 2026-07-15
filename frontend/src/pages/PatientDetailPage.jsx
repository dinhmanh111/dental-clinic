import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import DentalChart from '../components/dental/DentalChart'
import EmptyState from '../components/ui/EmptyState'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getPatient } from '../services/api'

const patientAvatar =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAXk3D1vraXSCEWkzObV1TfpL-T67inGH6d7IaYsifFH81S0I5mmCM1_lZ_C4UUHvMLEEIvx2NsbHGINdVz8Gbi8hUH9S1SKsCYUGRA-4-pq-EoJ90KTq-yJIhFW7NDPJSZO6lBHW1XepWQv1oA8umiIx53bqvCu9lDv9tvCfawdOuk6HZNTyGMcf-99yeFb6Seeg4P8rZNagng1a_n3JR2dKfYi6-szfe6_fZ5Jog2sh0g6Bta8AnDPAH_R7bmi9nbFmb5708HlKkK'

const getAge = (dateOfBirth) => {
  if (!dateOfBirth) return ''

  const birthDate = new Date(dateOfBirth)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const monthDiff = today.getMonth() - birthDate.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1
  }

  return `${age} tuổi`
}

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(Number(value || 0))

const formatDate = (value) => {
  if (!value) return 'Chưa cập nhật'

  return new Intl.DateTimeFormat('vi-VN').format(new Date(value))
}

const formatTreatmentStatus = (status) => {
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'IN_PROGRESS') return 'Đang thực hiện'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Dự kiến'
}

const formatAppointmentStatus = (status) => {
  if (status === 'CONFIRMED') return 'Đã xác nhận'
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Chờ xử lý'
}

const formatInvoiceStatus = (status) => {
  if (status === 'PAID') return 'Đã thanh toán'
  if (status === 'PARTIALLY_PAID') return 'Thanh toán một phần'
  if (status === 'VOID') return 'Đã hủy'
  return 'Chưa thanh toán'
}

const PatientDetailPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [patient, setPatient] = useState(null)
  const [activeTab, setActiveTab] = useState('treatments')
  const [selectedTooth, setSelectedTooth] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchPatient = async () => {
      try {
        const data = await getPatient(id)

        if (isMounted) {
          setPatient(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải hồ sơ bệnh nhân.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchPatient()

    return () => {
      isMounted = false
    }
  }, [id])

  const totalSpent = patient?.invoices?.reduce((sum, invoice) => sum + Number(invoice.total || 0), 0) || 0
  const treatments = useMemo(() => patient?.treatments || [], [patient])
  const appointments = patient?.appointments || []
  const invoices = patient?.invoices || []
  const filteredTreatments = useMemo(() => {
    if (!selectedTooth) return treatments

    return treatments.filter((treatment) =>
      String(treatment.toothNumber || '')
        .split(/[,\s]+/)
        .map((value) => value.replace(/^R/i, '').trim())
        .includes(selectedTooth),
    )
  }, [selectedTooth, treatments])

  return (
    <PageShell>
      <div className="mb-8">
        <div className="flex items-center gap-2 text-text-secondary text-xs mb-2">
          <Link to="/patients" className="hover:text-primary">
            Bệnh nhân
          </Link>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-text-primary font-bold">Chi tiết hồ sơ</span>
        </div>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Hồ sơ bệnh nhân</h2>
          <button
            className="px-4 py-2 bg-primary text-white rounded-xl font-bold flex items-center gap-2 hover:bg-primary-hover active:scale-95 shadow-sm"
            type="button"
            onClick={() => navigate(`/appointments?action=create&patientId=${patient?.id || id}`)}
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Tạo lịch hẹn mới
          </button>
        </div>
      </div>

      {isLoading && (
        <LoadingSkeleton rows={5} />
      )}

      {!isLoading && error && <div className="bg-red-50 rounded-2xl border border-border-base p-6 text-error font-bold">{error}</div>}

      {!isLoading && !error && !patient && (
        <EmptyState icon="person_off" title="Không tìm thấy hồ sơ bệnh nhân" description="Bệnh nhân có thể đã bị xóa hoặc bạn không có quyền xem hồ sơ này." />
      )}

      {!isLoading && !error && patient && (
        <div className="grid grid-cols-12 gap-card-gap">
          <div className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-6">
            <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
              <div className="flex flex-col items-center text-center mb-6">
                <img alt={patient.fullName} className="w-32 h-32 rounded-3xl object-cover ring-4 ring-primary-light mb-4" src={patientAvatar} />
                <h3 className="text-xl font-bold">{patient.fullName}</h3>
                <p className="text-text-secondary text-sm">{getAge(patient.dateOfBirth) || 'Chưa cập nhật tuổi'} • ID: #{patient.code}</p>
              </div>
              <div className="space-y-4 pt-6 border-t border-border-base">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">call</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Số điện thoại</p>
                    <p className="text-sm">{patient.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">mail</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Email</p>
                    <p className="text-sm">{patient.email || 'Chưa cập nhật'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">home</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Địa chỉ</p>
                    <p className="text-sm">{patient.address || 'Chưa cập nhật'}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-primary p-6 rounded-2xl text-white shadow-lg overflow-hidden relative group">
              <p className="text-white/70 text-xs font-bold mb-1">Tổng chi tiêu</p>
              <h4 className="text-xl font-bold mb-4">{formatCurrency(totalSpent)}</h4>
              <div className="inline-flex items-center gap-2 text-xs bg-white/10 px-2 py-1 rounded-full border border-white/20">
                <span className="material-symbols-outlined text-[14px]">star</span>
                Bệnh nhân VIP
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8 xl:col-span-9">
            <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm min-h-[500px] flex flex-col">
              <div className="px-6 pt-4 border-b border-border-base flex gap-8 overflow-x-auto">
                {[
                  ['treatments', 'Hồ sơ điều trị'],
                  ['appointments', 'Lịch hẹn'],
                  ['invoices', 'Hóa đơn'],
                ].map(([tabId, label]) => (
                  <button
                    key={tabId}
                    className={`pb-4 border-b-2 text-sm whitespace-nowrap ${
                      activeTab === tabId ? 'border-primary text-primary font-bold' : 'border-transparent text-text-secondary font-medium hover:text-primary'
                    }`}
                    type="button"
                    onClick={() => setActiveTab(tabId)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="p-6">
                {activeTab === 'treatments' && (
                  <>
                    <div className="mb-6">
                      <DentalChart treatments={treatments} selectedTooth={selectedTooth} onSelectTooth={setSelectedTooth} />
                    </div>
                    {selectedTooth && (
                      <div className="mb-4 flex items-center justify-between rounded-xl border border-primary/20 bg-primary-light px-4 py-3 text-sm">
                        <span className="font-bold text-primary">Đang xem lịch sử điều trị răng {selectedTooth}</span>
                        <button className="font-bold text-primary" type="button" onClick={() => setSelectedTooth('')}>
                          Xem tất cả
                        </button>
                      </div>
                    )}
                    <div className="space-y-4">
                      {filteredTreatments.length === 0 && (
                        <EmptyState
                          icon="dentistry"
                          title={selectedTooth ? `Chưa có điều trị cho răng ${selectedTooth}` : 'Chưa có hồ sơ điều trị'}
                          description="Hồ sơ điều trị sẽ hiển thị theo từng răng khi được ghi nhận."
                        />
                      )}
                      {filteredTreatments.map((treatment) => (
                        <div key={treatment.id} className="p-5 rounded-2xl border border-border-base bg-surface-container-low/30 hover:shadow-lg transition-all relative">
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-warning rounded-l-full"></div>
                          <div className="flex justify-between items-start gap-4">
                            <div className="flex gap-4">
                              <div className="w-12 h-12 rounded-xl bg-warning/10 text-warning flex items-center justify-center font-bold">
                                <span className="material-symbols-outlined">hourglass_top</span>
                              </div>
                              <div>
                                <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1 block">{formatDate(treatment.startDate)}</span>
                                <h5 className="font-bold text-lg">{treatment.name}</h5>
                                <p className="text-sm text-warning font-semibold">
                                  {formatTreatmentStatus(treatment.status)}
                                  {treatment.toothNumber ? ` • Răng ${treatment.toothNumber}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-text-secondary text-xs">Chi phí dự kiến</p>
                              <p className="text-xl font-bold">{formatCurrency(treatment.estimatedCost)}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {activeTab === 'appointments' && (
                  <div className="space-y-4">
                    {appointments.length === 0 && <EmptyState icon="event_busy" title="Chưa có lịch hẹn" description="Các lịch hẹn của bệnh nhân sẽ hiển thị tại đây." />}
                    {appointments.map((appointment) => (
                      <div key={appointment.id} className="p-5 rounded-2xl border border-border-base bg-surface-container-low/30 hover:shadow-lg transition-all">
                        <div className="flex justify-between items-start gap-4">
                          <div>
                            <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1 block">{formatDate(appointment.scheduledAt)}</span>
                            <h5 className="font-bold text-lg">{appointment.reason}</h5>
                            <p className="text-sm text-text-secondary">{appointment.doctor?.fullName || 'Chưa có bác sĩ'} • {appointment.durationMinutes || 30} phút</p>
                          </div>
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-secondary-light text-secondary">{formatAppointmentStatus(appointment.status)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === 'invoices' && (
                  <div className="space-y-4">
                    {invoices.length === 0 && <EmptyState icon="receipt_long" title="Chưa có hóa đơn" description="Các hóa đơn của bệnh nhân sẽ hiển thị tại đây." />}
                    {invoices.map((invoice) => {
                      const paidAmount = invoice.payments?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) || 0

                      return (
                        <Link key={invoice.id} to={`/invoices/${invoice.id}`} className="block p-5 rounded-2xl border border-border-base bg-surface-container-low/30 hover:shadow-lg transition-all">
                          <div className="flex justify-between items-start gap-4">
                            <div>
                              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1 block">{formatDate(invoice.issueDate)}</span>
                              <h5 className="font-bold text-lg">#{invoice.invoiceNo}</h5>
                              <p className="text-sm text-text-secondary">Đã thanh toán {formatCurrency(paidAmount)}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xl font-bold">{formatCurrency(invoice.total)}</p>
                              <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-bold bg-primary-light text-primary">{formatInvoiceStatus(invoice.status)}</span>
                            </div>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default PatientDetailPage
