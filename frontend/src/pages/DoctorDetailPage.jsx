import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getDoctor, getDoctorSchedules } from '../services/api'

const doctorAvatar =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCriRLbf9ZcomZpyemXMaS_MPi-xlOYlCn-8QgTfri_5FT5_SsKtA1NF2rU8S2Qn8cEJKAi9w80CAPwsNSORXgR9ccEFM75-Kr1_SE1YHkxWHE_8yard03WhefSuo5IATHyDe0EJgvxv-jnqSTRg-2K9pODtWwSG7gr23dqcXMhUWSwspodA5Ma9KuzbVvG67cKQUn_zo9_pIbeUdXsuLZi0estIZqsk2-B17o8bLcR9542EmXrnMXiO73sKrQ_iI7oC_O8EhfPIAVh'

const formatDateTime = (value) => {
  if (!value) return 'Chưa cập nhật'

  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

const formatStatus = (status) => {
  if (status === 'ACTIVE') return 'ĐANG HOẠT ĐỘNG'
  return 'TẠM NGHỈ'
}

const formatAppointmentStatus = (status) => {
  if (status === 'CONFIRMED') return 'Đã xác nhận'
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Đã đặt'
}

const formatTreatmentStatus = (status) => {
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'IN_PROGRESS') return 'Đang thực hiện'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Dự kiến'
}

const DoctorDetailPage = () => {
  const { id } = useParams()
  const [doctor, setDoctor] = useState(null)
  const [schedules, setSchedules] = useState([])
  const [isScheduleOpen, setIsScheduleOpen] = useState(false)
  const [isScheduleLoading, setIsScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchDoctor = async () => {
      try {
        const data = await getDoctor(id)

        if (isMounted) {
          setDoctor(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải hồ sơ bác sĩ.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchDoctor()

    return () => {
      isMounted = false
    }
  }, [id])

  const appointments = doctor?.appointments || []
  const treatments = doctor?.treatments || []
  const currentDate = new Date()

  const handleViewSchedule = async () => {
    setIsScheduleOpen(true)
    setScheduleError('')
    setIsScheduleLoading(true)

    try {
      const data = await getDoctorSchedules({
        doctorId: id,
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
      })
      setSchedules(data)
    } catch (apiError) {
      setScheduleError(getApiErrorMessage(apiError, 'Không thể tải lịch làm việc.'))
    } finally {
      setIsScheduleLoading(false)
    }
  }

  return (
    <PageShell>
      <div className="mb-8">
        <div className="flex items-center gap-2 text-text-secondary text-xs mb-2">
          <Link to="/doctors" className="hover:text-primary">
            Bác sĩ
          </Link>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-text-primary font-bold">Chi tiết hồ sơ</span>
        </div>
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold">Hồ sơ bác sĩ</h2>
          <button className="px-4 py-2 bg-primary text-white rounded-xl font-bold flex items-center gap-2 hover:bg-primary-hover active:scale-95 shadow-sm" type="button" onClick={handleViewSchedule}>
            <span className="material-symbols-outlined text-[20px]">event</span>
            Xem lịch làm việc
          </button>
        </div>
      </div>

      {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Đang tải hồ sơ bác sĩ...</div>}

      {!isLoading && error && <div className="bg-red-50 rounded-2xl border border-border-base p-6 text-error font-bold">{error}</div>}

      {!isLoading && !error && !doctor && (
        <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Không tìm thấy hồ sơ bác sĩ.</div>
      )}

      {!isLoading && !error && doctor && (
        <div className="grid grid-cols-12 gap-card-gap">
          <div className="col-span-12 lg:col-span-4 xl:col-span-3 space-y-6">
            <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
              <div className="flex flex-col items-center text-center mb-6">
                <img alt={doctor.fullName} className="w-32 h-32 rounded-3xl object-cover ring-4 ring-primary-light mb-4" src={doctorAvatar} />
                <h3 className="text-xl font-bold">{doctor.fullName}</h3>
                <p className="text-text-secondary text-sm">ID: #{doctor.code}</p>
                <span
                  className={`inline-flex items-center px-3 py-1 text-[10px] font-bold rounded-full mt-3 ${
                    doctor.status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-orange-100 text-warning'
                  }`}
                >
                  {formatStatus(doctor.status)}
                </span>
              </div>
              <div className="space-y-4 pt-6 border-t border-border-base">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">medical_services</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Chuyên khoa</p>
                    <p className="text-sm">{doctor.specialty}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">call</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Số điện thoại</p>
                    <p className="text-sm">{doctor.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-surface-container flex items-center justify-center text-primary">
                    <span className="material-symbols-outlined">mail</span>
                  </div>
                  <div>
                    <p className="text-[10px] text-text-secondary uppercase font-bold">Email</p>
                    <p className="text-sm">{doctor.email || 'Chưa cập nhật'}</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="bg-primary p-6 rounded-2xl text-white shadow-lg overflow-hidden relative group">
              <p className="text-white/70 text-xs font-bold mb-1">Tổng lịch hẹn</p>
              <h4 className="text-xl font-bold mb-4">{appointments.length}</h4>
              <div className="inline-flex items-center gap-2 text-xs bg-white/10 px-2 py-1 rounded-full border border-white/20">
                <span className="material-symbols-outlined text-[14px]">stethoscope</span>
                {doctor.specialty}
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8 xl:col-span-9 space-y-6">
            {isScheduleOpen && (
              <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-border-base flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-lg">Lịch làm việc tháng {currentDate.getMonth() + 1}/{currentDate.getFullYear()}</h3>
                    <p className="text-sm text-text-secondary">Ca trực đã đăng ký của bác sĩ.</p>
                  </div>
                  <button className="p-2 text-text-muted hover:text-primary" type="button" onClick={() => setIsScheduleOpen(false)}>
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                {isScheduleLoading && <div className="p-6 text-sm text-text-secondary">Đang tải lịch làm việc...</div>}
                {!isScheduleLoading && scheduleError && <div className="p-6 text-sm font-bold text-error">{scheduleError}</div>}
                {!isScheduleLoading && !scheduleError && schedules.length === 0 && <div className="p-6 text-sm text-text-secondary">Chưa có lịch làm việc trong tháng này.</div>}
                {!isScheduleLoading && !scheduleError && schedules.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-6">
                    {schedules.map((schedule) => (
                      <div key={schedule.id} className="rounded-xl border border-border-base bg-surface-container-low p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-text-secondary">{formatDateTime(schedule.workDate)}</p>
                            <h4 className="font-bold text-text-primary">{schedule.workShift?.name || 'Ca làm việc'}</h4>
                            <p className="text-sm text-text-secondary">
                              {schedule.workShift?.startTime} - {schedule.workShift?.endTime}
                            </p>
                          </div>
                          <span className="rounded-full bg-primary-light px-2.5 py-1 text-xs font-bold text-primary">{schedule.status === 'COMPLETED' ? 'Hoàn thành' : schedule.status === 'CANCELLED' ? 'Đã hủy' : 'Đã xếp ca'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Lịch hẹn</h3>
              </div>
              <div className="p-6 space-y-4">
                {appointments.length === 0 && <div className="p-8 text-center text-text-secondary">Chưa có lịch hẹn.</div>}
                {appointments.map((appointment) => (
                  <div key={appointment.id} className="p-5 rounded-2xl border border-border-base bg-surface-container-low/30 hover:shadow-lg transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1 block">{formatDateTime(appointment.scheduledAt)}</span>
                        <h5 className="font-bold text-lg">{appointment.patient?.fullName || 'Bệnh nhân'}</h5>
                        <p className="text-sm text-primary font-semibold">{appointment.reason}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-secondary-light text-secondary">{formatAppointmentStatus(appointment.status)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Điều trị</h3>
              </div>
              <div className="p-6 space-y-4">
                {treatments.length === 0 && <div className="p-8 text-center text-text-secondary">Chưa có hồ sơ điều trị.</div>}
                {treatments.map((treatment) => (
                  <div key={treatment.id} className="p-5 rounded-2xl border border-border-base bg-surface-container-low/30 hover:shadow-lg transition-all">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1 block">{treatment.patient?.fullName || 'Bệnh nhân'}</span>
                        <h5 className="font-bold text-lg">{treatment.name}</h5>
                        <p className="text-sm text-warning font-semibold">{formatTreatmentStatus(treatment.status)}</p>
                      </div>
                      <span className="material-symbols-outlined text-warning">medical_information</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default DoctorDetailPage
