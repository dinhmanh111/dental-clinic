import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getTreatment } from '../services/api'

const parseDescription = (description) => {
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

const formatStatus = (status) => {
  if (status === 'COMPLETED') return 'Hoàn thành'
  if (status === 'PLANNED') return 'Dự kiến'
  if (status === 'CANCELLED') return 'Đã hủy'
  return 'Đang thực hiện'
}

const TreatmentDetailPage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [treatment, setTreatment] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchTreatment = async () => {
      try {
        const data = await getTreatment(id)

        if (isMounted) {
          setTreatment(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải hồ sơ điều trị.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchTreatment()

    return () => {
      isMounted = false
    }
  }, [id])

  const details = parseDescription(treatment?.description)
  const isCustomer = user?.role === 'CUSTOMER'
  const treatmentListPath = isCustomer ? '/portal' : '/treatments'
  const treatmentListLabel = isCustomer ? 'Cổng bệnh nhân' : 'Điều trị'

  return (
    <PageShell>
      <div className="mb-8">
        <div className="flex items-center gap-2 text-text-secondary text-xs mb-2">
          <Link to={treatmentListPath} className="hover:text-primary">
            {treatmentListLabel}
          </Link>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-text-primary font-bold">Chi tiết điều trị</span>
        </div>
        <h2 className="text-2xl font-bold">Chi tiết điều trị</h2>
      </div>

      {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Đang tải hồ sơ điều trị...</div>}
      {!isLoading && error && <div className="bg-red-50 rounded-2xl border border-border-base p-6 text-error font-bold">{error}</div>}
      {!isLoading && !error && !treatment && (
        <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Không tìm thấy hồ sơ điều trị.</div>
      )}

      {!isLoading && !error && treatment && (
        <div className="grid grid-cols-12 gap-card-gap">
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <div className="bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center text-primary mb-4">
                <span className="material-symbols-outlined">medical_information</span>
              </div>
              <h3 className="text-xl font-bold">{treatment.name}</h3>
              <p className="text-text-secondary text-sm mt-1">{formatDate(treatment.startDate)}</p>
              <div className="space-y-4 pt-6 mt-6 border-t border-border-base">
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Bệnh nhân</p>
                  <p className="text-sm font-medium">{treatment.patient?.fullName || 'Chưa cập nhật'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Bác sĩ</p>
                  <p className="text-sm font-medium">{treatment.doctor?.fullName || 'Chưa cập nhật'}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Số răng</p>
                  <p className="text-sm font-medium">{treatment.toothNumber || '-'}</p>
                </div>
              </div>
            </div>
            <div className="bg-primary p-6 rounded-2xl text-white shadow-lg">
              <p className="text-white/70 text-xs font-bold mb-1">Chi phí</p>
              <h4 className="text-xl font-bold mb-4">{formatCurrency(treatment.estimatedCost)}</h4>
              <div className="inline-flex items-center gap-2 text-xs bg-white/10 px-2 py-1 rounded-full border border-white/20">
                <span className="material-symbols-outlined text-[14px]">task_alt</span>
                {formatStatus(treatment.status)}
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8">
            <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Thông tin điều trị</h3>
              </div>
              <div className="p-6 space-y-6">
                <div>
                  <p className="text-xs font-bold text-text-secondary uppercase mb-2">Chẩn đoán</p>
                  <p className="text-sm text-text-primary">{details.diagnosis || 'Chưa cập nhật'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-text-secondary uppercase mb-2">Mô tả thủ thuật</p>
                  <p className="text-sm text-text-primary">{details.procedureDescription || 'Chưa cập nhật'}</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-text-secondary uppercase mb-2">Ghi chú</p>
                  <p className="text-sm text-text-primary">{details.note || 'Chưa cập nhật'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default TreatmentDetailPage
