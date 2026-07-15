import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import PageShell from '../layouts/PageShell'
import { getApiErrorMessage, getInvoice, getInvoicePayments } from '../services/api'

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
  if (status === 'PAID') return 'Đã thanh toán'
  if (status === 'PARTIALLY_PAID') return 'Thanh toán một phần'
  if (status === 'VOID') return 'Đã hủy'
  return 'Chưa thanh toán'
}

const formatPaymentMethod = (method) => {
  if (method === 'BANK_TRANSFER') return 'Bank Transfer'
  if (method === 'CARD') return 'Card'
  if (method === 'OTHER') return 'E-wallet'
  return 'Cash'
}

const InvoiceDetailPage = () => {
  const { id } = useParams()
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()
  const [invoice, setInvoice] = useState(null)
  const [payments, setPayments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    const fetchInvoice = async () => {
      try {
        const [invoiceData, paymentData] = await Promise.all([getInvoice(id), getInvoicePayments(id)])

        if (isMounted) {
          setInvoice(invoiceData)
          setPayments(paymentData)
        }
      } catch (apiError) {
        if (isMounted) {
          setError(getApiErrorMessage(apiError, 'Không thể tải hóa đơn.'))
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    fetchInvoice()

    return () => {
      isMounted = false
    }
  }, [id])

  useEffect(() => {
    if (isLoading || error || !invoice || searchParams.get('print') !== '1') return

    const timeoutId = window.setTimeout(() => {
      window.print()
      setSearchParams({}, { replace: true })
    }, 120)

    return () => window.clearTimeout(timeoutId)
  }, [error, invoice, isLoading, searchParams, setSearchParams])

  const paidAmount = payments.reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
  const remainingBalance = invoice?.remainingBalance ?? Math.max(Number(invoice?.total || 0) - paidAmount, 0)
  const isCustomer = user?.role === 'CUSTOMER'
  const invoiceListPath = isCustomer ? '/portal' : '/invoices'
  const invoiceListLabel = isCustomer ? 'Cổng bệnh nhân' : 'Hóa đơn'

  return (
    <PageShell>
      <div className="print-hide mb-8">
        <div className="flex items-center gap-2 text-text-secondary text-xs mb-2">
          <Link to={invoiceListPath} className="hover:text-primary">
            {invoiceListLabel}
          </Link>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-text-primary font-bold">Chi tiết hóa đơn</span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-2xl font-bold">Chi tiết hóa đơn</h2>
          {!isLoading && !error && invoice && (
            <button className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-primary-hover" type="button" onClick={() => window.print()}>
              <span className="material-symbols-outlined text-[20px]">picture_as_pdf</span>
              In/Xuất PDF bằng trình duyệt
            </button>
          )}
        </div>
      </div>

      {isLoading && <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Đang tải hóa đơn...</div>}
      {!isLoading && error && <div className="bg-red-50 rounded-2xl border border-border-base p-6 text-error font-bold">{error}</div>}
      {!isLoading && !error && !invoice && (
        <div className="bg-bg-card rounded-2xl border border-border-base p-8 shadow-sm text-center text-text-secondary">Không tìm thấy hóa đơn.</div>
      )}

      {!isLoading && !error && invoice && (
        <div className="invoice-print-root grid grid-cols-12 gap-card-gap">
          <div className="invoice-print-header hidden col-span-12 rounded-2xl border border-border-base bg-bg-card p-6">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-sm font-black uppercase tracking-wider text-primary">DentalPro</p>
                <h1 className="mt-1 text-2xl font-black text-text-primary">Hóa đơn nha khoa</h1>
                <p className="mt-1 text-sm text-text-secondary">Modern Healthcare Management</p>
              </div>
              <div className="text-right text-sm text-text-secondary">
                <p className="font-bold text-text-primary">#{invoice.invoiceNo}</p>
                <p>Ngày hóa đơn: {formatDate(invoice.issueDate)}</p>
                <p>Hạn thanh toán: {formatDate(invoice.dueDate)}</p>
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-4 space-y-6">
            <div className="invoice-print-card bg-bg-card rounded-2xl border border-border-base p-6 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-primary-light flex items-center justify-center text-primary mb-4">
                <span className="material-symbols-outlined">receipt_long</span>
              </div>
              <h3 className="text-xl font-bold">#{invoice.invoiceNo}</h3>
              <p className="text-text-secondary text-sm mt-1">{invoice.patient?.fullName}</p>
              <div className="space-y-4 pt-6 mt-6 border-t border-border-base">
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Ngày hóa đơn</p>
                  <p className="text-sm font-medium">{formatDate(invoice.issueDate)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Hạn thanh toán</p>
                  <p className="text-sm font-medium">{formatDate(invoice.dueDate)}</p>
                </div>
                <div>
                  <p className="text-[10px] text-text-secondary uppercase font-bold">Trạng thái</p>
                  <p className="text-sm font-medium">{formatStatus(invoice.status)}</p>
                </div>
              </div>
            </div>
            <div className="invoice-print-card bg-primary p-6 rounded-2xl text-white shadow-lg">
              <p className="text-white/70 text-xs font-bold mb-1">Tổng tiền</p>
              <h4 className="text-xl font-bold mb-4">{formatCurrency(invoice.total)}</h4>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs bg-white/10 px-2 py-1 rounded-full border border-white/20">
                  <span className="material-symbols-outlined text-[14px]">payments</span>
                  Đã trả {formatCurrency(invoice.paidAmount ?? paidAmount)}
                </div>
                <div className="text-xs bg-white/10 px-2 py-1 rounded-full border border-white/20 w-fit">
                  Còn lại {formatCurrency(remainingBalance)}
                </div>
              </div>
            </div>
          </div>
          <div className="col-span-12 lg:col-span-8 space-y-6">
            <div className="invoice-print-card bg-bg-card rounded-2xl border border-border-base shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Dòng hóa đơn</h3>
              </div>
              <table className="w-full text-left">
                <thead className="bg-bg-main">
                  <tr className="text-xs font-bold text-text-muted uppercase">
                    <th className="px-6 py-3">Mô tả</th>
                    <th className="px-6 py-3">SL</th>
                    <th className="px-6 py-3">Đơn giá</th>
                    <th className="px-6 py-3">Tổng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-base">
                  {invoice.items?.map((item, index) => (
                    <tr key={index}>
                      <td className="px-6 py-4">{item.description}</td>
                      <td className="px-6 py-4">{item.quantity}</td>
                      <td className="px-6 py-4">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-6 py-4 font-bold">{formatCurrency(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="invoice-print-card bg-bg-card rounded-2xl border border-border-base shadow-sm">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Hồ sơ điều trị liên quan</h3>
              </div>
              <div className="p-6 space-y-3">
                {invoice.treatmentRecords?.length === 0 && <p className="text-text-secondary text-sm">Chưa liên kết hồ sơ điều trị.</p>}
                {invoice.treatmentRecords?.map((treatment) => (
                  <div key={treatment.id} className="p-4 rounded-xl bg-surface-container-low border border-border-base">
                    <p className="font-bold">{treatment.name}</p>
                    <p className="text-sm text-text-secondary">{treatment.doctor?.fullName || 'Bác sĩ'} • {formatCurrency(treatment.estimatedCost)}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="invoice-print-card bg-bg-card rounded-2xl border border-border-base shadow-sm">
              <div className="px-6 py-4 border-b border-border-base">
                <h3 className="font-bold text-lg">Thanh toán</h3>
              </div>
              <div className="p-6 space-y-3">
                {payments.length === 0 && <p className="text-text-secondary text-sm">Chưa có thanh toán.</p>}
                {payments.map((payment) => (
                  <div key={payment.id} className="p-4 rounded-xl bg-surface-container-low border border-border-base flex justify-between gap-4">
                    <div>
                      <p className="font-bold">{formatPaymentMethod(payment.method)}</p>
                      <p className="text-sm text-text-secondary">{formatDate(payment.paidAt)} • {payment.notes || 'Không có ghi chú'}</p>
                    </div>
                    <p className="font-bold text-primary">{formatCurrency(payment.amount)}</p>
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

export default InvoiceDetailPage
