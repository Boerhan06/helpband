import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import AppShell from '../../components/AppShell'
import ErrorPage from '../../components/ErrorPage'
import DeviceSubtitle from '../../components/DeviceSubtitle'
import DevicePicker, { ALL } from '../../components/DevicePicker'
import DeviceView from '../../components/DeviceView'
import Sidebar from '../../components/Sidebar'
import { useData } from '../../context/useData'
import { useNow } from '../../hooks/useNow'
import { ADMIN_GROUPS, MENU, itemOf } from '../../menu'
import { timeAgo } from '../../utils/format'
import { conversationsFor, isUnread } from '../../utils/scope'
import { useAuth } from '../../context/useAuth'
import AdminHomePage from './AdminHomePage'
import AdminSosPage from './AdminSosPage'
import AssignmentsPage from './AssignmentsPage'
import IntegrationsPage from './IntegrationsPage'
import MonitoringPage from './MonitoringPage'
import ReportsPage from './ReportsPage'
import MessagesPage from '../MessagesPage'
import AdminUsersPage from './AdminUsersPage'
import HelpPage from '../HelpPage'
import SettingsLayout from '../settings/SettingsLayout'

const DETAIL = /^\/admin\/gelang\/([^/]+)(\/[^/]+)?\/?$/

// "6 gelang · Diperbarui 3 detik lalu"
function FleetSubtitle() {
  useNow()
  const { deviceIds, lastUpdated } = useData()
  return `${deviceIds.length} gelang · ${timeAgo(lastUpdated)}`
}

// Judul dan tombol kembali; detail gelang punya dua tingkat (gelang → halamannya).
function describe(pathname, wearerOf, deviceIds) {
  const [, id, sub] = pathname.match(DETAIL) || []
  if (!id) {
    const home = pathname === '/admin'
    const title = itemOf(ADMIN_GROUPS, pathname)?.label || (home ? 'Dashboard' : 'Tidak ditemukan')
    return { title, subtitle: <FleetSubtitle />, backTo: home ? null : '/admin', fixed: home }
  }
  if (!deviceIds.includes(id)) return { title: 'Tidak ditemukan', backTo: '/admin' }
  const page = MENU.find((m) => m.to === sub)?.label
  return {
    title: page ? `${page}, ${wearerOf(id)}` : `${wearerOf(id)}, ${id}`,
    subtitle: <DeviceSubtitle deviceId={id} showDevice={false} />,
    backTo: sub ? `/admin/gelang/${id}` : '/admin',
    fixed: !sub,
  }
}

export default function AdminLayout() {
  const { user } = useAuth()
  const { totalPending, wearerOf, deviceIds, allEvents, conversations } = useData()
  const unreadChats = conversationsFor(user, conversations).filter((c) => isUnread(c, user.id)).length
  const { pathname } = useLocation()
  const navigate = useNavigate()

  const waiting = allEvents.filter((e) => !e.acknowledged)
  const [, detailId, detailSub] = pathname.match(DETAIL) || []
  const deviceHome = detailId && !detailSub
  const selected = deviceIds.includes(detailId) ? detailId : ALL
  const openDevice = (id) => navigate(id === ALL ? '/admin' : `/admin/gelang/${id}`)

  return (
    <AppShell
      {...describe(pathname, wearerOf, deviceIds)}
      settingsTo="/admin/pengaturan"
      command={{
        groups: ADMIN_GROUPS,
        deviceIds,
        events: allEvents,
        onDevice: openDevice,
        onEvent: (e) => navigate(`/admin/sos?sos=${e.id}`),
      }}
      // Admin hanya memantau; tanggapan tetap dari penanggap.
      alarm={{
        events: waiting,
        // Ringkasan sudah menampilkan semua gelang beserta alarmnya; dashboard satu gelang
        // sudah menampilkan alarm gelang itu di kartu Status SOS.
        bannerEvents:
          pathname === '/admin' ? [] : deviceHome ? waiting.filter((e) => e.deviceId !== detailId) : waiting,
        onAck: null,
        viewTo: '/admin/sos',
      }}
      sidebar={
        <Sidebar
          groups={ADMIN_GROUPS}
          badges={{
            '/admin/sos': { count: totalPending, hint: 'belum ditanggapi', alert: true },
            '/admin/pesan': { count: unreadChats, hint: 'percakapan belum dibaca' },
          }}
        >
          <DevicePicker deviceIds={deviceIds} selected={selected} onSelect={openDevice} allOption />
        </Sidebar>
      }
    >
      <Routes>
        <Route index element={<AdminHomePage />} />
        <Route path="sos" element={<AdminSosPage />} />
        <Route path="monitoring" element={<MonitoringPage />} />
        <Route path="penugasan" element={<AssignmentsPage />} />
        <Route path="perangkat" element={<Navigate to="/admin/penugasan" replace />} />
        <Route path="laporan" element={<ReportsPage />} />
        <Route path="integrasi" element={<IntegrationsPage />} />
        <Route path="pesan" element={<MessagesPage sosLink={(id) => `/admin/sos?sos=${id}`} />} />
        <Route path="pengguna" element={<AdminUsersPage />} />
        <Route path="pengaturan/*" element={<SettingsLayout base="/admin/pengaturan" groups={ADMIN_GROUPS} />} />
        <Route path="bantuan" element={<HelpPage base="/admin" />} />
        <Route path="gelang/:deviceId/*" element={<AdminDeviceDetail />} />
        <Route path="*" element={<ErrorPage code={404} embedded />} />
      </Routes>
    </AppShell>
  )
}

function AdminDeviceDetail() {
  const { deviceId } = useParams()
  const { deviceIds } = useData()

  if (!deviceIds.includes(deviceId)) return <ErrorPage code={404} embedded />
  return (
    <DeviceView
      key={deviceId}
      deviceId={deviceId}
      base={`/admin/gelang/${deviceId}`}
      readOnly
    />
  )
}
