import { Route, Routes, useParams } from 'react-router-dom'
import ErrorPage from './components/ErrorPage'
import RequireRole from './components/RequireRole'
import LoginPage from './pages/LoginPage'
import CaregiverLayout from './pages/CaregiverLayout'
import AdminLayout from './pages/admin/AdminLayout'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import OtpPage from './pages/auth/OtpPage'
import RegisterPage from './pages/auth/RegisterPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

export default function App() {
  return (
    <Routes>
      <Route path="/masuk" element={<LoginPage />} />
      <Route path="/daftar" element={<RegisterPage />} />
      <Route path="/lupa-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/verifikasi" element={<OtpPage />} />
      <Route path="/galat/:code" element={<ErrorPreview />} />
      <Route
        path="/admin/*"
        element={
          <RequireRole role="admin">
            <AdminLayout />
          </RequireRole>
        }
      />
      <Route
        path="/*"
        element={
          <RequireRole role="caregiver">
            <CaregiverLayout />
          </RequireRole>
        }
      />
    </Routes>
  )
}

// Pratinjau halaman galat (/galat/401 … /galat/503). /galat/500 sengaja memicu galat
// supaya ErrorBoundary ikut teruji.
function ErrorPreview() {
  const code = Number(useParams().code)
  if (code === 500) return <Crash />
  return <ErrorPage code={[401, 403, 404, 503].includes(code) ? code : 404} />
}

function Crash() {
  throw new Error('Pratinjau halaman 500')
}
