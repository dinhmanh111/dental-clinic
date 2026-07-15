import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Toast from '../components/Toast'
import PageShell from '../layouts/PageShell'
import {
  createInvoice,
  createPayment,
  deleteInvoice,
  getApiErrorMessage,
  getInvoices,
  getPatients,
  getServices,
  getTreatments,
  updateInvoice,
} from '../services/api'

const initialInvoiceForm = {
  patientId: '',
  treatmentRecordIds: [],
  invoiceDate: '',
  dueDate: '',
  items: [{ description: '', quantity: 1, unitPrice: 0 }],
  discount: 0,
  tax: 0,
  note: '',
  status: 'UNPAID',
}

const initialPaymentForm = {
  amount: '',
  method: 'CASH',
  paidAt: '',
  notes: '',
}

const statusOptions = [
  { value: 'all', label: 'Tất cả' },
  { value: 'UNPAID', label: 'Chưa thanh toán' },
  { value: 'PARTIALLY_PAID', label: 'Thanh toán một phần' },
  { value: 'PAID', label: 'Đã thanh toán' },
  { value: 'VOID', label: 'Đã hủy' },
]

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

const toDateInputValue = (value) => {
  if (!value) return ''

  return new Date(value).toISOString().slice(0, 10)
}

const formatStatus = (status) => {
  if (status === 'PAID') return 'Đã thanh toán'
  if (status === 'PARTIALLY_PAID') return 'Một phần'
  if (status === 'VOID') return 'Đã hủy'
  return 'Chưa thanh toán'
}

const getStatusClassName = (status) => {
  if (status === 'PAID') return 'bg-success/10 text-success'
  if (status === 'PARTIALLY_PAID') return 'bg-orange-100 text-warning'
  if (status === 'VOID') return 'bg-red-50 text-error'
  return 'bg-surface-container text-text-secondary'
}

const normalizeSearchText = (value) =>
  String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()

const getPaidAmount = (invoice) => invoice.payments?.reduce((sum, payment) => sum + Number(payment.amount || 0), 0) || 0
const getRemainingBalance = (invoice) => Math.max(Number(invoice.total || 0) - getPaidAmount(invoice), 0)
const canPayInvoice = (invoice) => invoice.status !== 'VOID' && getRemainingBalance(invoice) > 0

const InvoicesPage = () => {
  const navigate = useNavigate()
  const [invoices, setInvoices] = useState([])
  const [patients, setPatients] = useState([])
  const [treatments, setTreatments] = useState([])
  const [services, setServices] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isPaying, setIsPaying] = useState(false)
  const [error, setError] = useState('')
  const [formError, setFormError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [paymentError, setPaymentError] = useState('')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [selectedInvoice, setSelectedInvoice] = useState(null)
  const [invoiceToDelete, setInvoiceToDelete] = useState(null)
  const [invoiceToPay, setInvoiceToPay] = useState(null)
  const [formData, setFormData] = useState(initialInvoiceForm)
  const [paymentForm, setPaymentForm] = useState(initialPaymentForm)
  const [toast, setToast] = useState({ message: '', type: 'success' })

  useEffect(() => {
    let isMounted = true

    const fetchData = async () => {
      try {
        const [invoiceData, patientData, treatmentData, serviceData] = await Promise.all([getInvoices(), getPatients(), getTreatments(), getServices()])

        if (isMounted) {
          setInvoices(invoiceData)
          setPatients(patientData)
          setTreatments(treatmentData)
          setServices(serviceData)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải danh sách hóa đơn.'))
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

  const filteredInvoices = useMemo(() => {
    const keywords = normalizeSearchText(searchTerm).split(/\s+/).filter(Boolean)

    return invoices.filter((invoice) => {
      const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter
      const searchableText = normalizeSearchText([invoice.patient?.fullName, invoice.patient?.phone, invoice.invoiceNo].filter(Boolean).join(' '))
      const matchesSearch = keywords.length === 0 || keywords.every((keyword) => searchableText.includes(keyword))
      return matchesStatus && matchesSearch
    })
  }, [invoices, searchTerm, statusFilter])

  const availableTreatments = useMemo(() => {
    if (!formData.patientId) return treatments

    return treatments.filter((treatment) => Number(treatment.patientId) === Number(formData.patientId))
  }, [formData.patientId, treatments])

  const refreshInvoices = async () => {
    const data = await getInvoices()
    setInvoices(data)
  }

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    window.setTimeout(() => setToast({ message: '', type }), 2400)
  }

  const invoiceSubtotal = formData.items.reduce((sum, item) => sum + Number(item.quantity || 0) * Number(item.unitPrice || 0), 0)
  const invoiceTotal = Math.max(invoiceSubtotal - Number(formData.discount || 0) + Number(formData.tax || 0), 0)

  const openCreateModal = () => {
    setModalMode('create')
    setSelectedInvoice(null)
    setFormData(initialInvoiceForm)
    setFormError('')
    setIsModalOpen(true)
  }

  const openEditModal = (invoice) => {
    setModalMode('edit')
    setSelectedInvoice(invoice)
    setFormData({
      patientId: String(invoice.patientId),
      treatmentRecordIds: (invoice.treatmentRecordIds || []).map(String),
      invoiceDate: toDateInputValue(invoice.issueDate),
      dueDate: toDateInputValue(invoice.dueDate),
      items: invoice.items?.length ? invoice.items : [{ description: '', quantity: 1, unitPrice: 0 }],
      discount: Number(invoice.discount || 0),
      tax: Number(invoice.tax || 0),
      note: invoice.note || '',
      status: invoice.status || 'UNPAID',
    })
    setFormError('')
    setIsModalOpen(true)
  }

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === 'patientId' ? { treatmentRecordIds: [] } : {}),
    }))
  }

  const handleTreatmentSelect = (event) => {
    const values = Array.from(event.target.selectedOptions).map((option) => option.value)
    setFormData((current) => ({ ...current, treatmentRecordIds: values }))
  }

  const updateItem = (index, field, value) => {
    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
    }))
  }

  const addItem = () => {
    setFormData((current) => ({ ...current, items: [...current.items, { description: '', quantity: 1, unitPrice: 0 }] }))
  }

  const handleItemServiceChange = (index, serviceName) => {
    const service = services.find((item) => item.name === serviceName)

    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              description: serviceName,
              unitPrice: service?.currentPrice?.price ? Number(service.currentPrice.price) : item.unitPrice,
            }
          : item,
      ),
    }))
  }

  const removeItem = (index) => {
    setFormData((current) => ({ ...current, items: current.items.filter((item, itemIndex) => itemIndex !== index) }))
  }

  const handleSubmitInvoice = async (event) => {
    event.preventDefault()
    setFormError('')

    if (!formData.patientId || formData.items.length === 0 || formData.items.some((item) => !item.description.trim())) {
      setFormError('Vui lòng chọn bệnh nhân và nhập đầy đủ dòng hóa đơn.')
      return
    }

    setIsSubmitting(true)

    const payload = {
      patientId: Number(formData.patientId),
      treatmentRecordIds: formData.treatmentRecordIds.map(Number),
      invoiceDate: formData.invoiceDate || undefined,
      dueDate: formData.dueDate || undefined,
      items: formData.items.map((item) => ({
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
      })),
      discount: Number(formData.discount || 0),
      tax: Number(formData.tax || 0),
      note: formData.note.trim() || undefined,
      status: formData.status,
    }

    try {
      if (modalMode === 'edit' && selectedInvoice) {
        await updateInvoice(selectedInvoice.id, payload)
        showToast('Đã cập nhật hóa đơn.')
      } else {
        await createInvoice(payload)
        showToast('Đã tạo hóa đơn.')
      }

      await refreshInvoices()
      setIsModalOpen(false)
      setSelectedInvoice(null)
      setFormData(initialInvoiceForm)
    } catch (apiError) {
      setFormError(getApiErrorMessage(apiError, 'Không thể lưu hóa đơn.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDeleteInvoice = async () => {
    if (!invoiceToDelete) return

    setDeleteError('')
    setIsDeleting(true)

    try {
      await deleteInvoice(invoiceToDelete.id)
      await refreshInvoices()
      setInvoiceToDelete(null)
      showToast('Đã hủy hóa đơn.')
    } catch (apiError) {
      setDeleteError(getApiErrorMessage(apiError, 'Không thể hủy hóa đơn.'))
    } finally {
      setIsDeleting(false)
    }
  }

  const openPaymentModal = (invoice) => {
    const remaining = getRemainingBalance(invoice)

    if (invoice.status === 'VOID') {
      showToast('Không thể thanh toán hóa đơn đã hủy.', 'error')
      return
    }

    if (remaining <= 0) {
      showToast('Hóa đơn đã được thanh toán đủ.', 'success')
      return
    }

    setInvoiceToPay(invoice)
    setPaymentForm({ ...initialPaymentForm, amount: remaining ? String(remaining) : '' })
    setPaymentError('')
  }

  const handlePaymentChange = (event) => {
    const { name, value } = event.target
    setPaymentForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmitPayment = async (event) => {
    event.preventDefault()
    setPaymentError('')

    if (!invoiceToPay || Number(paymentForm.amount) <= 0) {
      setPaymentError('Số tiền thanh toán phải lớn hơn 0.')
      return
    }

    const remainingBalance = Math.max(Number(invoiceToPay.total || 0) - getPaidAmount(invoiceToPay), 0)

    if (Number(paymentForm.amount) > remainingBalance) {
      setPaymentError('Số tiền thanh toán vượt quá số dư còn lại.')
      return
    }

    setIsPaying(true)

    try {
      await createPayment({
        invoiceId: invoiceToPay.id,
        amount: Number(paymentForm.amount),
        method: paymentForm.method,
        paidAt: paymentForm.paidAt || undefined,
        notes: paymentForm.notes.trim() || undefined,
      })
      await refreshInvoices()
      setInvoiceToPay(null)
      showToast('Đã ghi nhận thanh toán.')
    } catch (apiError) {
      setPaymentError(getApiErrorMessage(apiError, 'Không thể ghi nhận thanh toán.'))
    } finally {
      setIsPaying(false)
    }
  }

  return (
    <PageShell>
      <Toast message={toast.message} type={toast.type} onClose={() => setToast({ message: '', type: toast.type })} />
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <h2 className="text-2xl font-bold">Hóa đơn & Thanh toán</h2>
        <button className="bg-primary text-white px-6 py-2.5 rounded-xl font-bold flex items-center gap-2" type="button" onClick={openCreateModal}>
          <span className="material-symbols-outlined">add</span>
          Tạo hóa đơn
        </button>
      </div>
      <div className="bg-bg-card rounded-2xl border border-border-base shadow-sm overflow-hidden">
        {error && <div className="px-6 py-3 border-b border-border-base bg-red-50 text-error text-sm font-bold">{error}</div>}
        <div className="p-5 border-b border-border-base flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-2 bg-surface-container-low p-1 rounded-xl w-fit">
            {statusOptions.map((option) => (
              <button key={option.value} className={`px-4 py-1.5 text-sm rounded-lg ${statusFilter === option.value ? 'font-bold bg-primary text-white' : 'font-medium text-text-secondary hover:text-primary'}`} type="button" onClick={() => setStatusFilter(option.value)}>
                {option.label}
              </button>
            ))}
          </div>
          <div className="relative min-w-[280px]">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-muted text-[20px]">search</span>
            <input className="w-full h-11 pl-10 pr-4 bg-white border border-border-input rounded-xl text-sm" placeholder="Tên BN, mã hóa đơn, SĐT..." type="text" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-bg-main">
              <tr className="text-xs font-bold text-text-muted uppercase">
                <th className="px-6 py-4">Mã INV</th>
                <th className="px-6 py-4">Bệnh nhân</th>
                <th className="px-6 py-4">Ngày</th>
                <th className="px-6 py-4">Tổng tiền</th>
                <th className="px-6 py-4">Đã trả</th>
                <th className="px-6 py-4">Trạng thái</th>
                <th className="px-6 py-4 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-base">
              {isLoading && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="7">
                    Đang tải hóa đơn...
                  </td>
                </tr>
              )}
              {!isLoading &&
                filteredInvoices.map((invoice) => (
                  <tr key={invoice.id} className="hover:bg-surface-container-low cursor-pointer" onClick={() => navigate(`/invoices/${invoice.id}`)}>
                    <td className="px-6 py-4 font-bold text-primary">#{invoice.invoiceNo}</td>
                    <td className="px-6 py-4 font-medium">{invoice.patient?.fullName}</td>
                    <td className="px-6 py-4 text-text-secondary">{formatDate(invoice.issueDate)}</td>
                    <td className="px-6 py-4 font-bold">{formatCurrency(invoice.total)}</td>
                    <td className="px-6 py-4 text-text-secondary">{formatCurrency(getPaidAmount(invoice))}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full ${getStatusClassName(invoice.status)}`}>{formatStatus(invoice.status)}</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button className="p-2 text-text-muted hover:text-primary" type="button" onClick={(event) => { event.stopPropagation(); navigate(`/invoices/${invoice.id}`) }}>
                          <span className="material-symbols-outlined">visibility</span>
                        </button>
                        <button className="p-2 text-text-muted hover:text-primary" type="button" title="In/Xuất PDF bằng trình duyệt" onClick={(event) => { event.stopPropagation(); navigate(`/invoices/${invoice.id}?print=1`) }}>
                          <span className="material-symbols-outlined">picture_as_pdf</span>
                        </button>
                        <button className="p-2 text-text-muted hover:text-primary" type="button" onClick={(event) => { event.stopPropagation(); openEditModal(invoice) }}>
                          <span className="material-symbols-outlined">edit</span>
                        </button>
                        <button
                          className={`p-2 ${canPayInvoice(invoice) ? 'text-text-muted hover:text-primary' : 'text-text-muted/40 cursor-not-allowed'}`}
                          type="button"
                          disabled={!canPayInvoice(invoice)}
                          onClick={(event) => { event.stopPropagation(); openPaymentModal(invoice) }}
                        >
                          <span className="material-symbols-outlined">payments</span>
                        </button>
                        <button className="p-2 text-text-muted hover:text-error" type="button" onClick={(event) => { event.stopPropagation(); setInvoiceToDelete(invoice); setDeleteError('') }}>
                          <span className="material-symbols-outlined">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              {!isLoading && filteredInvoices.length === 0 && (
                <tr>
                  <td className="px-6 py-8 text-center text-text-secondary" colSpan="7">
                    Không có hóa đơn phù hợp.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-4xl bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-text-primary">{modalMode === 'edit' ? 'Chỉnh sửa hóa đơn' : 'Tạo hóa đơn'}</h3>
                <p className="text-sm text-text-secondary mt-1">Nhập thông tin hóa đơn và dòng thanh toán.</p>
              </div>
              <button className="p-2 text-text-muted hover:text-primary transition-colors" type="button" onClick={() => setIsModalOpen(false)}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="p-6 space-y-6 max-h-[80vh] overflow-y-auto" onSubmit={handleSubmitInvoice}>
              {formError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{formError}</div>}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="patientId" value={formData.patientId} onChange={handleFormChange} required>
                  <option value="">Chọn bệnh nhân</option>
                  {patients.map((patient) => (
                    <option key={patient.id} value={patient.id}>{patient.fullName}</option>
                  ))}
                </select>
                <select className="w-full min-h-11 rounded-xl border border-border-input px-4 py-2 text-sm bg-white" multiple value={formData.treatmentRecordIds} onChange={handleTreatmentSelect}>
                  {availableTreatments.map((treatment) => (
                    <option key={treatment.id} value={treatment.id}>{treatment.patient?.fullName} - {treatment.name}</option>
                  ))}
                </select>
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="invoiceDate" type="date" value={formData.invoiceDate} onChange={handleFormChange} />
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="dueDate" type="date" value={formData.dueDate} onChange={handleFormChange} />
              </div>
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div key={index} className="grid grid-cols-12 gap-3 items-center">
                    <select className="col-span-12 md:col-span-5 h-11 rounded-xl border border-border-input bg-white px-4 text-sm" value={item.description} onChange={(event) => handleItemServiceChange(index, event.target.value)}>
                      <option value="">Chọn dịch vụ</option>
                      {item.description && !services.some((service) => service.name === item.description) && <option value={item.description}>{item.description}</option>}
                      {services.filter((service) => service.status === 'ACTIVE').map((service) => (
                        <option key={service.id} value={service.name}>
                          {service.name} - {formatCurrency(service.currentPrice?.price)}
                        </option>
                      ))}
                    </select>
                    <input className="col-span-4 md:col-span-2 h-11 rounded-xl border border-border-input px-4 text-sm" type="number" min="1" value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} />
                    <input className="col-span-4 md:col-span-2 h-11 rounded-xl border border-border-input px-4 text-sm" type="number" min="0" value={item.unitPrice} onChange={(event) => updateItem(index, 'unitPrice', event.target.value)} />
                    <div className="col-span-3 md:col-span-2 text-sm font-bold">{formatCurrency(Number(item.quantity || 0) * Number(item.unitPrice || 0))}</div>
                    <button className="col-span-1 p-2 text-text-muted hover:text-error" type="button" onClick={() => removeItem(index)}>
                      <span className="material-symbols-outlined">delete</span>
                    </button>
                  </div>
                ))}
                <button className="px-4 py-2 bg-surface-container text-text-primary text-sm font-bold rounded-xl border border-border-base" type="button" onClick={addItem}>Thêm dòng</button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="discount" type="number" min="0" placeholder="Giảm giá" value={formData.discount} onChange={handleFormChange} />
                <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="tax" type="number" min="0" placeholder="Thuế" value={formData.tax} onChange={handleFormChange} />
                <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="status" value={formData.status} onChange={handleFormChange}>
                  <option value="UNPAID">Chưa thanh toán</option>
                  <option value="PARTIALLY_PAID" disabled>Một phần - tự cập nhật theo thanh toán</option>
                  <option value="PAID" disabled>Đã thanh toán - tự cập nhật theo thanh toán</option>
                  <option value="VOID">Đã hủy</option>
                </select>
              </div>
              <p className="text-xs text-text-secondary">Trạng thái thanh toán một phần/đã thanh toán sẽ tự cập nhật sau khi ghi nhận thanh toán.</p>
              <textarea className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm" name="note" placeholder="Ghi chú" value={formData.note} onChange={handleFormChange}></textarea>
              <div className="flex items-center justify-between gap-3 pt-2">
                <p className="text-lg font-bold">Tổng: {formatCurrency(invoiceTotal)}</p>
                <div className="flex gap-3">
                  <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={() => setIsModalOpen(false)} disabled={isSubmitting}>Hủy</button>
                  <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg hover:bg-primary-hover active:scale-95 transition-all" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Đang lưu...' : 'Lưu hóa đơn'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceToPay && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Thêm thanh toán</h3>
              <p className="text-sm text-text-secondary mt-1">Số dư còn lại: {formatCurrency(getRemainingBalance(invoiceToPay))}</p>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleSubmitPayment}>
              {paymentError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{paymentError}</div>}
              <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="amount" type="number" min="1" placeholder="Số tiền" value={paymentForm.amount} onChange={handlePaymentChange} required />
              <select className="w-full h-11 rounded-xl border border-border-input px-4 text-sm bg-white" name="method" value={paymentForm.method} onChange={handlePaymentChange}>
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="CARD">Card</option>
                <option value="OTHER">E-wallet</option>
              </select>
              <input className="w-full h-11 rounded-xl border border-border-input px-4 text-sm" name="paidAt" type="date" value={paymentForm.paidAt} onChange={handlePaymentChange} />
              <textarea className="w-full min-h-24 rounded-xl border border-border-input px-4 py-3 text-sm" name="notes" placeholder="Ghi chú thanh toán" value={paymentForm.notes} onChange={handlePaymentChange}></textarea>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={() => setInvoiceToPay(null)} disabled={isPaying}>Hủy</button>
                <button className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="submit" disabled={isPaying}>{isPaying ? 'Đang lưu...' : 'Lưu thanh toán'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {invoiceToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-6">
          <div className="w-full max-w-md bg-bg-card rounded-2xl border border-border-base shadow-2xl overflow-hidden animate-fade-in">
            <div className="px-6 py-4 border-b border-border-base">
              <h3 className="text-xl font-bold text-text-primary">Hủy hóa đơn</h3>
              <p className="text-sm text-text-secondary mt-1">Bạn có chắc chắn muốn hủy hóa đơn này?</p>
            </div>
            <div className="p-6 space-y-5">
              {deleteError && <div className="px-4 py-3 rounded-xl bg-red-50 text-error text-sm font-bold">{deleteError}</div>}
              <div className="rounded-xl bg-surface-container-low p-4">
                <p className="font-bold text-text-primary">#{invoiceToDelete.invoiceNo}</p>
                <p className="text-sm text-text-secondary mt-1">{invoiceToDelete.patient?.fullName} • {formatCurrency(invoiceToDelete.total)}</p>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button className="px-5 py-2.5 rounded-xl border border-border-base text-text-secondary font-bold hover:bg-surface-container transition-colors" type="button" onClick={() => setInvoiceToDelete(null)} disabled={isDeleting}>Đóng</button>
                <button className="px-6 py-2.5 bg-error text-white rounded-xl font-bold shadow-lg active:scale-95 transition-all" type="button" onClick={handleDeleteInvoice} disabled={isDeleting}>{isDeleting ? 'Đang hủy...' : 'Hủy hóa đơn'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageShell>
  )
}

export default InvoicesPage
