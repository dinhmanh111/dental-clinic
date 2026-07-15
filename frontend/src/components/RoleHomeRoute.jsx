import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import DashboardPage from '../pages/DashboardPage'

const RoleHomeRoute = () => {
  const { user } = useAuth()

  if (user?.role === 'CUSTOMER') {
    return <Navigate to="/portal" replace />
  }

  return <DashboardPage />
}

export default RoleHomeRoute
