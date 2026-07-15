import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PageShell from '../layouts/PageShell'
import {
  createTreatment,
  deleteTreatment,
  getApiErrorMessage,
  getDoctors,
  getPatients,
  getServices,
  getTreatments,
  updateTreatment,
} from '../services/api'

const fallbackTreatmentTypes = ['Khám tổng quát', 'Cạo vôi răng', 'Trám răng', 'Nhổ răng', 'Điều trị tủy', 'Bọc răng sứ', 'Cấy ghép Implant', 'Chỉnh nha', 'Tẩy trắng răng', 'Dịch vụ khác']

const initialTreatmentForm = {
  patientId: '',
  doctorId: '',
  treatmentDate: '',
  toothNumber: '',
  treatmentType: 'Khám tổng quát',
  diagnosis: '',
  procedureDescription: '',
  cost: '',
  note: '',
  status: 'IN_PROGRESS',
}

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

const toDateInputValue = (value) => {
  if (!value) return ''

  return new Date(value).toISOString().slice(0, 10)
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

const TreatmentsPage = () => {
  const navigate = useNavigate()
  const [treatments, setTreatments] = useState([])
  const [patients, setPatients] = useState([])
  const [doctors, setDoctors] = useState([])
  const [services, setServices] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [doctorSearchTerm, setDoctorSearchTerm] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedTreatment, setSelectedTreatment] = useState(null)
  const [treatmentToDelete, setTreatmentToDelete] = useState(null)
  const [formData, setFormData] = useState(initialTreatmentForm)

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        const [treatmentData, patientData, doctorData, serviceData] = await Promise.all([getTreatments(), getPatients(), getDoctors(), getServices()])

        if (isMounted) {
          setTreatments(treatmentData)
          setPatients(patientData)
          setDoctors(doctorData)
          setServices(serviceData)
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

    fetchData()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredTreatments = useMemo(() => {
    const patientKeyword = searchTerm.trim().toLowerCase()
    const doctorKeyword = doctorSearchTerm.trim().toLowerCase()

    return treatments.filter((treatment) => {
      const matchesPatient = !patientKeyword || treatment.patient?.fullName?.toLowerCase().includes(patientKeyword)
      const matchesDoctor = !doctorKeyword || treatment.doctor?.fullName?.toLowerCase().includes(doctorKeyword)
      const matchesType = typeFilter === 'all' || treatment.name === typeFilter
      return matchesPatient && matchesDoctor && matchesType
    })
  }, [doctorSearchTerm, searchTerm, treatments, typeFilter])

  const treatmentTypes = useMemo(() => {
    const serviceNames = services.filter((service) => service.status === 'ACTIVE').map((service) => service.name)
    return serviceNames.length ? serviceNames : fallbackTreatmentTypes
  }, [services])

  const getServicePriceByName = (name) => {
    const service = services.find((item) => item.name === name)
    return service?.currentPrice?.price ? Number(service.currentPrice.price) : ''
  }

  const refreshTreatments = async () => {
    const data = await getTreatments()
    setTreatments(data)
  }

  const openCreateModal = () => {
    setModalMode('create')
    setSelectedTreatment(null)
    setFormData(initialTreatmentForm)
    setFormError('')
    setIsModalOpen(true)
  }

  const openEditModal = (treatment) => {
    const details = parseDescription(treatment.description)

    setModalMode('edit')
    setSelectedTreatment(treatment)
    setFormData({
      patientId: String(treatment.patientId),
      doctorId: String(treatment.doctorId || ''),
      treatmentDate: toDateInputValue(treatment.startDate),
      toothNumber: treatment.toothNumber || '',
      treatmentType: treatment.name || 'Khám tổng quát',
      diagnosis: details.diagnosis,
      procedureDescription: details.procedureDescription,
      cost: treatment.estimatedCost ? String(treatment.estimatedCost) : '',
      note: details.note,
      status: treatment.status || 'IN_PROGRESS',
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const closeTreatmentModal = () => {
    if (isSubmitting) return

    setIsModalOpen(false)
    setFormError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === 'treatmentType' ? { cost: getServicePriceByName(value) || current.cost } : {}),
    }))
  }

  const handleSubmitTreatment = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!formData.patientId || !formData.doctorId || !formData.treatmentDate || !formData.treatmentType) {
      setFormError('Vui lòng nhập bệnh nhân, bác sĩ, ngày điều trị và loại điều trị.')
      return
    }

    setIsSubmitting(true)

    const payload = {
      patientId: Number(formData.patientId),
      doctorId: Number(formData.doctorId),
      treatmentDate: formData.treatmentDate,
      toothNumber: formData.toothNumber.trim() || undefined,
      treatmentType: formData.treatmentType,
      diagnosis: formData.diagnosis.trim() || undefined,
      procedureDescription: formData.procedureDescription.trim() || undefined,
      cost: formData.cost ? Number(formData.cost) : undefined,
      note: formData.note.trim() || undefined,
      status: formData.status,
    }

    try {
      if (modalMode === 'edit' && selectedTreatment) {
        await updateTreatment(selectedTreatment.id, payload)
      } else {
        await createTreatment(payload)
      }

      await refreshTreatments()
      setIsModalOpen(false)
      setSelectedTreatment(null)
      setFormData(initialTreatmentForm)
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError, 'Không thể lưu hồ sơ điều trị.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDeleteModal = (treatment) => {
    setTreatmentToDelete(treatment)
    setDeleteError('')
  }

  const closeDeleteModal = () => {
    if (isDeleting) return

    setTreatmentToDelete(null)
    setDeleteError('')
  }

  const handleDeleteTreatment = async () => {
    if (!treatmentToDelete) return

    setDeleteError('')
    setIsDeleting(true)

    try {
      await deleteTreatment(treatmentToDelete.id)
      await refreshTreatments()
      setTreatmentToDelete(null)
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError, 'Không thể xóa hồ sơ điều trị.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold">Hồ sơ điều trị</h2>
          <p className="text-text-secondary mt-1">Quản lý kế hoạch và lịch sử điều trị của bệnh nhân.</p>
        </div>
        <button className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2" type="button" onClick={openCreateModal}>
          <span className="material-symbols-outlined">add</span>
          Thêm điều trị
        </button>
      </div>

      <div className="bg-bg-card border border-border-base rounded-2xl shadow-sm overflow-hidden mb-6">
        {error && <div className="px-6 py-3 border-b border-border-base bg-red-50 text-error text-sm font-bold">{error}</div>}
        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative min-w-[240px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
              <input className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm" placeholder="Tên bệnh nhân..." type="text" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
            </div>
            <div className="relative min-w-[240px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">medical_services</span>
              <input className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm" placeholder="Tên bác sĩ..." type="text" value={doctorSearchTerm} onChange={(event) => setDoctorSearchTerm(event.target.value)} />
            </div>
          </div>
          <select className="h-11 rounded-xl border border-border-input px-4 text-sm bg-white min-w-[220px]" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="all">Tất cả loại điều trị</option>
            {treatmentTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-bg-main">
              <tr className="text-xs font-bold text-text-muted uppercase">
                <th className="px-6 py-4">Bệnh nhân</th>
                <th className="px-6 py-4">Bác sĩ</th>
                <th className="px-6 py-4">Ngày</th>
                <th className="px-6 py-4">Loại điều trị</th>
                <th className="px-6 py-4">Răng</th>
                <th className="px-6 py-4">Chi phí</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-base">
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="8">
                    Đang tải hồ sơ điều trị...
                  </td>
                </tr>
              )}
              {!isLoading &&
                filteredTreatments.map((treatment) => (
                  <tr key={treatment.id} className="hover:bg-surface-container-low cursor-pointer" onClick={() => navigate(`/treatments/${treatment.id}`)}>
                    <td className="px-6 py-4 font-medium">{treatment.patient?.fullName || 'Bệnh nhân'}</td>
                    <td className="px-6 py-4 text-text-secondary">{treatment.doctor?.fullName || 'Chưa cập nhật'}</td>
                    <td className="px-6 py-4 text-text-secondary">{formatDate(treatment.startDate)}</td>
                    <td className="px-6 py-4 font-bold text-primary">{treatment.name}</td>
                    <td className="px-6 py-4 text-text-secondary">{treatment.toothNumber || '-'}</td>
                    <td className="px-6 py-4 font-bold">{formatCurrency(treatment.estimatedCost)}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-secondary-light text-secondary">{formatStatus(treatment.status)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          className="p-2 text-text-muted hover:text-primary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            navigate(`/treatments/${treatment.id}`)
                          }}
                        >
                          <span className="material-symbols-outlined">visibility</span>
                        </button>
                        <button
                          className="p-2 text-text-muted hover:text-primary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            openEditModal(treatment)
                          }}
                        >
                          <span className="material-symbols-outlined">edit</span>
                        </button>
                        <button
                          className="p-2 text-text-muted hover:text-error"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            openDeleteModal(treatment)
                          }}
                        >
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {!isLoading && filteredTreatments.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="8">
                    Không có hồ sơ điều trị phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-2xl bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-text-primary">{modalMode === 'edit' ? 'Chỉnh sửa điều trị' : 'Thêm điều trị'}</h3>
                <p className="text-sm text-text-secondary mt-1">Nhập thông tin điều trị.</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary transition-colors" type="button" onClick={closeTreatmentModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="p-6 space-y-6" onSubmit={handleSubmitTreatment}>
              {formError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="patientId" value={formData.patientId} onChange={handleFormChange} required>
                  <option value="">Chọn bệnh nhân</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>{patient.fullName}</option>
                  ))}
                </select>
                <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="doctorId" value={formData.doctorId} onChange={handleFormChange} required>
                  <option value="">Chọn bác sĩ</option>
                  {doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>{doctor.fullName}</option>
                  ))}
                </select>
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="treatmentDate" type="date" value={formData.treatmentDate} onChange={handleFormChange} required />
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="toothNumber" placeholder="Số răng" value={formData.toothNumber} onChange={handleFormChange} />
                <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="treatmentType" value={formData.treatmentType} onChange={handleFormChange} required>
                  {treatmentTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="cost" type="number" min="0" placeholder="Chi phí" value={formData.cost} onChange={handleFormChange} />
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm md:col-span-2" name="diagnosis" placeholder="Chẩn đoán" value={formData.diagnosis} onChange={handleFormChange} />
                <textarea className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm md:col-span-2" name="procedureDescription" placeholder="Mô tả thủ thuật" value={formData.procedureDescription} onChange={handleFormChange}></textarea>
                <textarea className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm md:col-span-2" name="note" placeholder="Ghi chú" value={formData.note} onChange={handleFormChange}></textarea>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeTreatmentModal} disabled={isSubmitting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu điều trị'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {treatmentToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Xóa điều trị</h3>
              <p className="text-sm text-text-secondary mt-1">Bạn có chắc chắn muốn xóa hồ sơ này?</p>
            </div>
            <div className="p-6 space-y-5">
              {deleteError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{deleteError}</div>}
              <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-bold text-text-primary">{treatmentToDelete.name}</p>
                <p className="text-sm text-text-secondary mt-1">{treatmentToDelete.patient?.fullName}</p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeDeleteModal} disabled={isDeleting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-error text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="button" onClick={handleDeleteTreatment} disabled={isDeleting}>
                  {isDeleting ? 'Đang xóa...' : 'Xóa'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default TreatmentsPage
