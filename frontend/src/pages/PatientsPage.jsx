import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Toast from '../components/Toast'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import { createPatient, deletePatient, getApiErrorMessage, getPatients, updatePatient } from '../services/api'

const patientAvatar =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuAXk3D1vraXSCEWkzObV1TfpL-T67inGH6d7IaYsifFH81S0I5mmCM1_lZ_C4UUHvMLEEIvx2NsbHGINdVz8Gbi8hUH9S1SKsCYUGRA-4-pq-EoJ90KTq-yJIhFW7NDPJSZO6lBHW1XepWQv1oA8umiIx53bqvCu9lDv9tvCfawdOuk6HZNTyGMcf-99yeFb6Seeg4P8rZNagng1a_n3JR2dKfYi6-szfe6_fZ5Jog2sh0g6Bta8AnDPAH_R7bmi9nbFmb5708HlKkK'

const initialPatientForm = {
  fullName: '',
  gender: 'FEMALE',
  dateOfBirth: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
}

const toDateInputValue = (value) => {
  if (!value) return ''

  return new Date(value).toISOString().slice(0, 10)
}

const buildPatientPayload = (formData, code) => ({
  ...(code ? { code } : {}),
  fullName: formData.fullName.trim(),
  gender: formData.gender,
  dateOfBirth: formData.dateOfBirth || undefined,
  phone: formData.phone.trim(),
  email: formData.email.trim() || undefined,
  address: formData.address.trim() || undefined,
  notes: formData.notes.trim() || undefined,
})

const getPatientGroup = (patient) => {
  if (patient.status === 'NEW') return 'new'

  const hasActiveTreatment = (patient.treatments || []).some((treatment) => treatment.status === 'IN_PROGRESS')
  if (patient.status === 'ACTIVE' || hasActiveTreatment) return 'inTreatment'

  return 'inactive'
}

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

const getSearchTokens = (value) => normalizeSearchText(value).split(/\s+/).filter(Boolean)

const patientMatchesKeyword = (patient, keyword) => {
  const nameTokens = getSearchTokens(patient.fullName)
  const contactText = normalizeSearchText([patient.code, patient.phone, patient.email, patient.address].filter(Boolean).join(' '))

  return nameTokens.some((token) => token.startsWith(keyword)) || contactText.includes(keyword)
}

const getPatientSearchScore = (patient, keywords) => {
  if (keywords.length === 0) return 0

  const nameTokens = getSearchTokens(patient.fullName)

  if (keywords.every((keyword) => nameTokens.some((token) => token === keyword))) return 3
  if (keywords.every((keyword) => nameTokens.some((token) => token.startsWith(keyword)))) return 2
  return 1
}

const PatientsPage = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const canManagePatients = ['ADMIN', 'RECEPTIONIST'].includes(user?.role)
  const [patients, setPatients] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [patientToDelete, setPatientToDelete] = useState(null)
  const [formData, setFormData] = useState(initialPatientForm)
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [toast, setToast] = useState({ message: '', type: 'success' })
  const [activeFilter, setActiveFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchPatients = async () => {
      try {
        const data = await getPatients()

        if (isMounted) {
          setPatients(data)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải danh sách bệnh nhân.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchPatients()

    return () => {
      isMounted = false
    }
  }, [])

  const refreshPatients = async () => {
    const data = await getPatients()
    setPatients(data)
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast({ message: '', type }), 2400)
  }

  const openCreateModal = () => {
    setModalMode('create')
    setSelectedPatient(null)
    setFormData(initialPatientForm)
    setFormError('')
    setIsModalOpen(true)
  }

  const openEditModal = (patient) => {
    setModalMode('edit')
    setSelectedPatient(patient)
    setFormData({
      fullName: patient.fullName || '',
      gender: patient.gender || 'FEMALE',
      dateOfBirth: toDateInputValue(patient.dateOfBirth),
      phone: patient.phone || '',
      email: patient.email || '',
      address: patient.address || '',
      notes: patient.notes || '',
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const closePatientModal = () => {
    if (isSubmitting) return

    setIsModalOpen(false)
    setFormError('')
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({ ...current, [name]: value }))
  }

  const handleSubmitPatient = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!formData.fullName.trim() || !formData.phone.trim()) {
      setFormError('Vui lòng nhập họ tên và số điện thoại.')
      return
    }

    setIsSubmitting(true)

    try {
      if (modalMode === 'edit' && selectedPatient) {
        await updatePatient(selectedPatient.id, buildPatientPayload(formData))
        showToast('Đã cập nhật bệnh nhân.')
      } else {
        const timestamp = Date.now()
        await createPatient({
          ...buildPatientPayload(formData, `BN-${String(timestamp).slice(-6)}`),
          status: 'NEW',
        })
        showToast('Đã thêm bệnh nhân.')
      }

      await refreshPatients()
      setIsModalOpen(false)
      setFormData(initialPatientForm)
      setSelectedPatient(null)
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError, 'Không thể lưu bệnh nhân.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const openDeleteModal = (patient) => {
    setPatientToDelete(patient)
    setDeleteError('')
  }

  const closeDeleteModal = () => {
    if (isDeleting) return

    setPatientToDelete(null)
    setDeleteError('')
  }

  const handleDeletePatient = async () => {
    if (!patientToDelete) return

    setDeleteError('')
    setIsDeleting(true)

    try {
      await deletePatient(patientToDelete.id)
      await refreshPatients()
      setPatientToDelete(null)
      showToast('Đã xóa bệnh nhân.')
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError, 'Không thể xóa bệnh nhân.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const formatGender = (gender) => {
    if (gender === 'MALE') return 'Nam'
    if (gender === 'FEMALE') return 'Nữ'
    return 'Khác'
  }

  const formatStatus = (status) => {
    if (status === 'ACTIVE') return 'Đang điều trị'
    if (status === 'NEW') return 'Mới'
    return 'Không hoạt động'
  }

  const patientCounts = useMemo(
    () => ({
      all: patients.length,
      inTreatment: patients.filter((patient) => getPatientGroup(patient) === 'inTreatment').length,
      new: patients.filter((patient) => getPatientGroup(patient) === 'new').length,
    }),
    [patients],
  )

  const filteredPatients = useMemo(
    () => {
      const keywords = normalizeSearchText(searchTerm).split(/\s+/).filter(Boolean)

      return patients
        .filter((patient) => {
          const matchesFilter = activeFilter === 'all' || getPatientGroup(patient) === activeFilter
          const matchesSearch = keywords.length === 0 || keywords.every((keyword) => patientMatchesKeyword(patient, keyword))

          return matchesFilter && matchesSearch
        })
        .sort((left, right) => getPatientSearchScore(right, keywords) - getPatientSearchScore(left, keywords))
    },
    [activeFilter, patients, searchTerm],
  )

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

  return (
    <PageShell>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: toast.type })} />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold text-text-primary">Quản lý Bệnh nhân</h2>
          <p className="text-text-secondary mt-1">Xem và quản lý thông tin chi tiết của tất cả bệnh nhân.</p>
        </div>
        {canManagePatients && (
          <button
            className="flex items-center justify-center gap-2 px-6 py-3 bg-primary text-white font-bold rounded-xl shadow-lg hover:bg-primary-hover active:scale-95 transition-all"
            type="button"
            onClick={openCreateModal}
          >
            <span className="material-symbols-outlined">add</span>
            Thêm bệnh nhân
          </button>
        )}
      </div>

      <div className="bg-bg-card border border-border-base rounded-2xl shadow-sm overflow-hidden">
        {error && <div className="px-6 py-3 border-b border-border-base bg-red-50 text-error text-sm font-bold">{error}</div>}
        <div className="p-5 border-b border-border-base flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl w-fit">
            {[
              ['all', 'Tất cả', patientCounts.all],
              ['inTreatment', 'Đang điều trị', patientCounts.inTreatment],
              ['new', 'Mới', patientCounts.new],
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
          <div className="flex items-center gap-3">
            <div className="relative min-w-[240px]">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
              <input
                className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm"
                placeholder="Tên, SĐT bệnh nhân..."
                type="text"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-bg-main border-b border-border-base">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase">Mã BN</th>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase">Họ và tên</th>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase">Giới tính</th>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase">Số điện thoại</th>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-text-muted uppercase text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-base">
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="6">
                    Đang tải danh sách bệnh nhân...
                  </td>
                </tr>
              )}
              {!isLoading &&
                filteredPatients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-surface-container-low transition-colors group cursor-pointer" onClick={() => navigate(`/patients/${patient.id}`)}>
                    <td className="px-6 py-4 font-medium text-primary">#{patient.code}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <img alt={patient.fullName} className="w-10 h-10 rounded-full object-cover" src={patientAvatar} />
                        <div>
                          <p className="font-bold">{patient.fullName}</p>
                          <p className="text-xs text-text-muted">{getAge(patient.dateOfBirth) || 'Chưa cập nhật'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-text-secondary">{formatGender(patient.gender)}</td>
                    <td className="px-6 py-4 text-text-secondary">{patient.phone}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-secondary-light text-secondary">{formatStatus(patient.status)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          className="p-2 text-text-muted hover:text-primary"
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation()
                            navigate(`/patients/${patient.id}`)
                          }}
                        >
                          <span className="material-symbols-outlined">visibility</span>
                        </button>
                        {canManagePatients && (
                          <>
                            <button
                              className="p-2 text-text-muted hover:text-primary"
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                openEditModal(patient)
                              }}
                            >
                              <span className="material-symbols-outlined">edit</span>
                            </button>
                            <button
                              className="p-2 text-text-muted hover:text-error"
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation()
                                openDeleteModal(patient)
                              }}
                            >
                              <span className="material-symbols-outlined">delete</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              {!isLoading && filteredPatients.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="6">
                    Không có bệnh nhân phù hợp với bộ lọc.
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
                <h3 className="text-xl font-bold text-text-primary">{modalMode === 'edit' ? 'Chỉnh sửa bệnh nhân' : 'Thêm bệnh nhân'}</h3>
                <p className="text-sm text-text-secondary mt-1">Nhập thông tin bệnh nhân.</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary transition-colors" type="button" onClick={closePatientModal}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form className="p-6 space-y-6" onSubmit={handleSubmitPatient}>
              {formError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{formError}</div>}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="fullName">
                    Họ và tên
                  </label>
                  <input id="fullName" name="fullName" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.fullName} onChange={handleFormChange} required />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="gender">
                    Giới tính
                  </label>
                  <select id="gender" name="gender" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20 bg-white" value={formData.gender} onChange={handleFormChange}>
                    <option value="FEMALE">Nữ</option>
                    <option value="MALE">Nam</option>
                    <option value="OTHER">Khác</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="dateOfBirth">
                    Ngày sinh
                  </label>
                  <input id="dateOfBirth" name="dateOfBirth" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="date" value={formData.dateOfBirth} onChange={handleFormChange} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="phone">
                    Số điện thoại
                  </label>
                  <input id="phone" name="phone" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.phone} onChange={handleFormChange} required />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="email">
                    Email
                  </label>
                  <input id="email" name="email" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" type="email" value={formData.email} onChange={handleFormChange} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="address">
                    Địa chỉ
                  </label>
                  <input id="address" name="address" className="w-full h-11 rounded-xl border border-border-input px-4 text-sm focus:ring-primary/20" value={formData.address} onChange={handleFormChange} />
                </div>

                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-bold text-text-secondary uppercase" htmlFor="notes">
                    Ghi chú
                  </label>
                  <textarea id="notes" name="notes" className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm focus:ring-primary/20" value={formData.notes} onChange={handleFormChange}></textarea>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closePatientModal} disabled={isSubmitting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                  {isSubmitting ? 'Đang lưu...' : 'Lưu bệnh nhân'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {patientToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Xóa bệnh nhân</h3>
              <p className="text-sm text-text-secondary mt-1">Bạn có chắc chắn muốn xóa hồ sơ này?</p>
            </div>
            <div className="p-6 space-y-5">
              {deleteError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{deleteError}</div>}
              <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-bold text-text-primary">{patientToDelete.fullName}</p>
                <p className="text-sm text-text-secondary mt-1">#{patientToDelete.code} • {patientToDelete.phone}</p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={closeDeleteModal} disabled={isDeleting}>
                  Hủy
                </button>
                <button className="px-6 py-2.5 bg-error text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="button" onClick={handleDeletePatient} disabled={isDeleting}>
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

export default PatientsPage
