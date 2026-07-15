import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import RoleHomeRoute from './components/RoleHomeRoute'

const AppointmentsPage = lazy(() => import('./pages/AppointmentsPage'))
const DoctorDetailPage = lazy(() => import('./pages/DoctorDetailPage'))
const DoctorsPage = lazy(() => import('./pages/DoctorsPage'))
const ForbiddenPage = lazy(() => import('./pages/ForbiddenPage'))
const InvoiceDetailPage = lazy(() => import('./pages/InvoiceDetailPage'))
const InvoicesPage = lazy(() => import('./pages/InvoicesPage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))
const PatientDetailPage = lazy(() => import('./pages/PatientDetailPage'))
const PatientPortalPage = lazy(() => import('./pages/PatientPortalPage'))
const PatientsPage = lazy(() => import('./pages/PatientsPage'))
const PayrollPage = lazy(() => import('./pages/PayrollPage'))
const RegisterPage = lazy(() => import('./pages/RegisterPage'))
const ReportsPage = lazy(() => import('./pages/ReportsPage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const TreatmentDetailPage = lazy(() => import('./pages/TreatmentDetailPage'))
const TreatmentsPage = lazy(() => import('./pages/TreatmentsPage'))

const PageFallback = () => <div className="min-h-screen bg-bg-main flex items-center justify-center text-text-secondary">Đang tải...</div>

function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forbidden" element={<ForbiddenPage />} />
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR', 'CUSTOMER']} />}>
          <Route path="/" element={<RoleHomeRoute />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'DOCTOR']} />}>
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/patients/:id" element={<PatientDetailPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'DOCTOR', 'CUSTOMER']} />}>
          <Route path="/appointments" element={<AppointmentsPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['CUSTOMER']} />}>
          <Route path="/portal" element={<PatientPortalPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/doctors/:id" element={<DoctorDetailPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'ACCOUNTANT']} />}>
          <Route path="/payroll" element={<PayrollPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR']} />}>
          <Route path="/treatments" element={<TreatmentsPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'DOCTOR', 'CUSTOMER']} />}>
          <Route path="/treatments/:id" element={<TreatmentDetailPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT']} />}>
          <Route path="/invoices" element={<InvoicesPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT', 'CUSTOMER']} />}>
          <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'RECEPTIONIST', 'ACCOUNTANT']} />}>
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  )
}

export default App
