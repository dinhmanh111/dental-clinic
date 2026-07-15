import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Toast from '../components/Toast'
import PageShell from '../layouts/PageShell'
import { createDoctor, deleteDoctor, getApiErrorMessage, getDoctors, updateDoctor } from '../services/api'

const doctorAvatar =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCriRLbf9ZcomZpyemXMaS_MPi-xlOYlCn-8QgTfri_5FT5_SsKtA1NF2rU8S2Qn8cEJKAi9w80CAPwsNSORXgR9ccEFM75-Kr1_SE1YHkxWHE_8yard03WhefSuo5IATHyDe0EJgvxv-jnqSTRg-2K9pODtWwSG7gr23dqcXMhUWSwspodA5Ma9KuzbVvG67cKQUn_zo9_pIbeUdXsuLZi0estIZqsk2-B17o8bLcR9542EmXrnMXiO73sKrQ_iI7oC_O8EhfPIAVh'

const initialDoctorForm = {
  fullName: '',
  specialization: '',
  degree: 'Đại học',
  phone: '',
  email: '',
  status: 'ACTIVE',
  hireDate: '',
}

const toDateInputValue = (value) => {
  if (!value) return ''

  return new Date(value).toISOString().slice(0, 10)
}

const buildDoctorPayload = (formData, code) => ({
  ...(code ? { code } : {}),
  fullName: formData.fullName.trim(),
  specialization: formData.specialization.trim(),
  degree: formData.degree.trim() || 'Đại học',
  phone: formData.phone.trim(),
  email: formData.email.trim() || undefined,
  status: formData.status,
  hireDate: formData.hireDate || undefined,
})

const formatStatus = (status) => {
  if (status === 'ACTIVE') return 'ĐANG HOẠT ĐỘNG'
  return 'TẠM NGHỈ'
}

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

const DoctorsPage = () => {
  const navigate = useNavigate()
  const [doctors, setDoctors] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [doctorToDelete, setDoctorToDelete] = useState(null)
  const [formData, setFormData] = useState(initialDoctorForm)
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })

  useEffect(() => {
    let isMounted = true

    const fetchDoctors = async () => {
      try {
        const data = await getDoctors()

        if (isMounted) {
          setDoctors(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải danh sách bác sĩ.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchDoctors()

    return () => {
      isMounted = false
    }
  }, [])

  const filteredDoctors = useMemo(() => {
    const keyword = normalizeSearchText(searchTerm)

    return doctors.filter((doctor) => {
      const matchesFilter = activeFilter === 'all' || doctor.status === activeFilter
      const searchableText = normalizeSearchText([doctor.code, doctor.fullName, doctor.phone, doctor.email, doctor.specialty, doctor.degree].filter(Boolean).join(' '))
      const matchesSearch = !keyword || searchableText.includes(keyword)

      return matchesFilter && matchesSearch
    })
  }, [activeFilter, doctors, searchTerm])

  const doctorCounts = useMemo(
    () => ({
      all: doctors.length,
      ACTIVE: doctors.filter((doctor) => doctor.status === 'ACTIVE').length,
      INACTIVE: doctors.filter((doctor) => doctor.status === 'INACTIVE').length,
    }),
    [doctors],
  )

  const refreshDoctors = async () => {
    const data = await getDoctors()
    setDoctors(data)
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast({ message: '', type }), 2400)
  }

  const openCreateModal = () => {
    setModalMode('create')
    setSelectedDoctor(null)
    setFormData(initialDoctorForm)
    setFormError('')
    setIsModalOpen(true)
  }

  const openEditModal = (doctor) => {
    setModalMode('edit')
    setSelectedDoctor(doctor)
    setFormData({
      fullName: doctor.fullName || '',
      specialization: doctor.specialty || '',
      degree: doctor.degree || 'Đại học',
      phone: doctor.phone || '',
      email: doctor.email || '',
      status: doctor.status || 'ACTIVE',
      hireDate: toDateInputValue(doctor.hireDate),
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const closeDoctorModal = () => {
    if (isSubmitting) return

    setIsModalOpen(false)
    setFormError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleSubmitDoctor = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!formData.fullName.trim() || !formData.phone.trim() || !formData.specialization.trim()) {
      setFormError('Vui lòng nhập họ tên, số điện thoại và chuyên khoa.')
      return
    }

    setIsSubmitting(true)

    try {
      if (modalMode === 'edit' && selectedDoctor) {
        await updateDoctor(selectedDoctor.id, buildDoctorPayload(formData))
        showToast('Đã cập nhật bác sĩ.')
      } else {
        const timestamp = Date.now()
        await createDoctor(buildDoctorPayload(formData, `BS-${String(timestamp).slice(-6)}`))
        showToast('Đã thêm bác sĩ.')
      }

      await refreshDoctors()
      setIsModalOpen(false)
      setSelectedDoctor(null)
      setFormData(initialDoctorForm)
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError, 'Không thể lưu bác sĩ.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDeleteModal = (doctor) => {
    setDoctorToDelete(doctor)
    setDeleteError('')
  }

  const closeDeleteModal = () => {
    if (isDeleting) return

    setDoctorToDelete(null)
    setDeleteError('')
  }

  const handleDeleteDoctor = async () => {
    if (!doctorToDelete) return

    setDeleteError('')
    setIsDeleting(true)

    try {
      await deleteDoctor(doctorToDelete.id)
      await refreshDoctors()
      setDoctorToDelete(null)
      showToast('Đã xóa bác sĩ.')
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError, 'Không thể xóa bác sĩ.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <PageShell>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: toast.type })} />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl font-bold">Đội ngũ Bác sĩ</h2>
          <p className="text-text-secondary mt-1">Quản lý nhân sự chuyên môn phòng khám.</p>
        </div>
        <button className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2" type="button" onClick={openCreateModal}>
          <span className="material-symbols-outlined">person_add</span>
          Thêm bác sĩ
        </button>
      </div>

      <div className="bg-bg-card border border-border-base rounded-2xl shadow-sm overflow-hidden mb-6">
        {error && <div className="px-6 py-3 border-b border-border-base bg-red-50 text-error text-sm font-bold">{error}</div>}
        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl w-fit">
            {[
              ['all', 'Tất cả', doctorCounts.all],
              ['ACTIVE', 'Đang hoạt động', doctorCounts.ACTIVE],
              ['INACTIVE', 'Tạm nghỉ', doctorCounts.INACTIVE],
            ].map(([id, label, count]) => (
              <button
                key={id}
                className={`px-4 py-1.5 text-sm rounded-lg transition-all ${
                  activeFilter === id ? 'font-bold bg-white shadow-sm text-primary' : 'font-medium text-text-secondary hover:text-primary'
                }`}
                type="button"
                onClick={() => setActiveFilter(id)}
              >
                {label} <span className="text-xs opacity-70">({count})</span>
              </button>
            ))}
          </div>
          <div className="relative min-w-[280px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
            <input
              className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm"
              placeholder="Tên, SĐT, chuyên khoa..."
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>
        </div>
      </div>

      {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Đang tải danh sách bác sĩ...</div>}

      {!isLoading && filteredDoctors.length === 0 && (
        <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Không có bác sĩ phù hợp.</div>
      )}

      {!isLoading && filteredDoctors.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-card-gap">
          {filteredDoctors.map((doctor) => (
            <div
              key={doctor.id}
              className="bg-bg-card rounded-2xl border border-border-base p-6 hover:shadow-lg transition-all text-center group cursor-pointer"
              onClick={() => navigate(`/doctors/${doctor.id}`)}
            >
              <img alt={doctor.fullName} className="w-24 h-24 rounded-full mx-auto object-cover border-4 border-primary/10 mb-4" src={doctorAvatar} />
              <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{doctor.fullName}</h3>
              <p className="text-sm text-primary mb-1">{doctor.specialty}</p>
              <p className="text-xs text-text-secondary mb-2">{doctor.degree || 'Đại học'}</p>
              <span
                className={`inline-flex items-center px-3 py-1 text-[10px] font-bold rounded-full ${
                  doctor.status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-orange-100 text-warning'
                }`}
              >
                {formatStatus(doctor.status)}
              </span>
              <div className="mt-5 pt-4 border-t border-border-base flex items-center justify-center gap-2">
                <button
                  className="p-2 text-text-muted hover:text-primary"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    navigate(`/doctors/${doctor.id}`)
                  }}
                >
                  <span className="material-symbols-outlined">visibility</span>
                </button>
                <button
                  className="p-2 text-text-muted hover:text-primary"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    openEditModal(doctor)
                  }}
                >
                  <span className="material-symbols-outlined">edit</span>
                </button>
                <button
                  className="p-2 text-text-muted hover:text-error"
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    openDeleteModal(doctor)
                  }}
                >
                  <span className="material-symbols-outlined">delete</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-2xl bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-text-primary">{modalMode === 'edit' ? 'Chỉnh sửa bác sĩ' : 'Thêm bác sĩ'}</h3>
                <p className="text-sm text-text-secondary mt-1">Nhập thông tin chuyên môn của bác sĩ.</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary transition-colors" type="button" onClick={closeDoctorModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="p-6 space-y-6" onSubmit={handleSubmitDoctor}>
              {formError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="fullName">
                    Họ và tên
                  </label>
                  <input id="fullName" name="fullName" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.fullName} onChange={handleFormChange} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="specialization">
                    Chuyên khoa
                  </label>
                  <input id="specialization" name="specialization" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.specialization} onChange={handleFormChange} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="phone">
                    Số điện thoại
                  </label>
                  <input id="phone" name="phone" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.phone} onChange={handleFormChange} required />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="degree">
                    Bằng cấp/Học hàm
                  </label>
                  <select id="degree" name="degree" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.degree} onChange={handleFormChange}>
                    <option value="Đại học">Đại học</option>
                    <option value="Thạc sĩ">Thạc sĩ</option>
                    <option value="Tiến sĩ">Tiến sĩ</option>
                    <option value="Phó giáo sư">Phó giáo sư</option>
                    <option value="Giáo sư">Giáo sư</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="email">
                    Email
                  </label>
                  <input id="email" name="email" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="email" value={formData.email} onChange={handleFormChange} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="hireDate">
                    Ngày vào làm
                  </label>
                  <input id="hireDate" name="hireDate" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="date" value={formData.hireDate} onChange={handleFormChange} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="status">
                    Trạng thái
                  </label>
                  <select id="status" name="status" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.status} onChange={handleFormChange}>
                    <option value="ACTIVE">Đang hoạt động</option>
                    <option value="INACTIVE">Tạm nghỉ</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeDoctorModal} disabled={isSubmitting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu bác sĩ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {doctorToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Xóa bác sĩ</h3>
              <p className="text-sm text-text-secondary mt-1">Bạn có chắc chắn muốn xóa hồ sơ này?</p>
            </div>
            <div className="p-6 space-y-5">
              {deleteError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{deleteError}</div>}
              <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-bold text-text-primary">{doctorToDelete.fullName}</p>
                <p className="text-sm text-text-secondary mt-1">#{doctorToDelete.code} • {doctorToDelete.specialty}</p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeDeleteModal} disabled={isDeleting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-error text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="button" onClick={handleDeleteDoctor} disabled={isDeleting}>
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

export default DoctorsPage
