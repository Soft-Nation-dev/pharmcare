import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AuthPage from './pages/AuthPage.jsx'
import CustomerPages from './pages/customer/CustomerPages.jsx'
import AdminPages from './pages/admin/AdminPages.jsx'
import PharmacyPages from './pages/pharmacy/PharmacyPages.jsx'
import PortalLayout from './layouts/PortalLayout.jsx'
import { portalRoutes } from './routes/portalRoutes.js'
import './styles/app.css'
import './styles/revival.css'
import './styles/mobile-polish.css'
import './styles/catalogue-mobile.css'
import './styles/responsive-lock.css'
import { useAuth } from './context/AuthContext.jsx'

const pages = { customer: CustomerPages, pharmacy: PharmacyPages, admin: AdminPages }

function AppLoader() {
  return <div className="app-loading-screen" role="status"><span className="app-loading-mark"><i /><i /><img src={`${import.meta.env.BASE_URL}pharmcare-mark.svg`} alt="" /></span><strong>PharmCare</strong><small>Bringing local care closer…</small><span className="app-loading-track"><i /></span></div>
}

function PortalRoute({ page, role }) {
  const Page = pages[role]
  const location = useLocation()
  const { user, loading } = useAuth()
  const isPublicCustomerPage = role === 'customer' && page !== 'profile'
  if (loading) return <AppLoader />
  if (!user && !isPublicCustomerPage) {
    const loginPath = role === 'pharmacy' ? '/pharmacy/login' : role === 'admin' ? '/admin/login' : '/login'
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />
  }
  if (user && !isPublicCustomerPage && user.role !== role) {
    const destination = user.role === 'pharmacy' ? '/pharmacy/dashboard' : user.role === 'admin' ? '/admin/dashboard' : '/'
    return <Navigate to={destination} replace />
  }
  return <Page page={page} />
}

export default function App() {
  return (
    <Routes>
      <Route element={<PortalLayout />}>
        {portalRoutes.map(({ path, page, role }) => (
          <Route key={path} path={path} element={<PortalRoute page={page} role={role} />} />
        ))}
      </Route>
      <Route path="/splash" element={<AuthPage page="splash" />} />
      <Route path="/welcome" element={<AuthPage page="welcome" />} />
      <Route path="/signup" element={<AuthPage page="signup" />} />
      <Route path="/login" element={<AuthPage page="login" />} />
      <Route path="/forgot-password" element={<AuthPage page="forgot" />} />
      <Route path="/verify-otp" element={<AuthPage page="otp" />} />
      <Route path="/verify-email" element={<AuthPage page="verify-email" />} />
      <Route path="/reset-password" element={<AuthPage page="reset" />} />
      <Route path="/pharmacy/register" element={<AuthPage page="pharmacy-register" />} />
      <Route path="/pharmacy/login" element={<AuthPage page="pharmacy-login" />} />
      <Route path="/admin/login" element={<AuthPage page="admin-login" />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
