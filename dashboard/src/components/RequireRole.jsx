import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import ErrorPage from './ErrorPage'
import { useAuth } from '../context/useAuth'
import { useData } from '../context/useData'

// Penjaga rute. Ini hanya navigasi, bukan keamanan data; keamanan sesungguhnya
// nanti diatur di Firebase Rules.
//   belum masuk        → beranda: ke /masuk, halaman lain: 401
//   penanggap ke admin → 403
//   admin ke halaman penanggap → /admin
//   mode pemeliharaan  → 503 untuk penanggap (admin tetap bisa masuk)
export default function RequireRole({ role, children }) {
  const { user, signOut } = useAuth()
  const { settings } = useData()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (!user) {
    if (pathname === '/') return <Navigate to="/masuk" replace />
    return <ErrorPage code={401} onLogin={() => navigate('/masuk', { state: { from: pathname } })} />
  }
  if (role === 'admin' && user.role !== 'admin') return <ErrorPage code={403} />
  if (role === 'caregiver' && user.role === 'admin') return <Navigate to="/admin" replace />
  if (settings.maintenance && user.role !== 'admin') return <ErrorPage code={503} onLogout={signOut} />
  return children
}
