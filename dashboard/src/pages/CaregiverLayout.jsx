import { Watch } from 'lucide-react'
import { useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import DeviceSubtitle from '../components/DeviceSubtitle'
import DevicePicker from '../components/DevicePicker'
import DeviceView from '../components/DeviceView'
import EmptyState from '../components/EmptyState'
import Sidebar from '../components/Sidebar'
import RespondProvider from '../components/sos/RespondProvider'
import { useRespond } from '../components/sos/useRespond'
import { useAuth } from '../context/useAuth'
import { useData } from '../context/useData'
import { CAREGIVER_GROUPS, itemOf } from '../menu'
import HelpPage from './HelpPage'
import SettingsLayout from './settings/SettingsLayout'
import { conversationsFor, isUnread } from '../utils/scope'
import MessagesPage from './MessagesPage'
import MyDeviceDetailPage from './MyDeviceDetailPage'
import MyDevicesPage from './MyDevicesPage'
import SosHistoryPage from './SosHistoryPage'

const DEVICE_DETAIL = /^\/gelang-saya\/([^/]+)\/?$/
const sosLink = (id) => `/riwayat-sos?sos=${id}`

// Tampilan penanggap: hanya gelang yang ditugaskan kepadanya.
export default function CaregiverLayout() {
  return (
    <RespondProvider>
      <CaregiverShell />
    </RespondProvider>
  )
}

function CaregiverShell() {
  const { user } = useAuth()
  const { devicesOf, eventsOf, conversations, wearerOf, allEvents } = useData()
  const { respond } = useRespond()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [picked, setPicked] = useState(null)

  const deviceIds = devicesOf(user.id)
  const deviceId = deviceIds.includes(picked) ? picked : deviceIds[0]
  const home = pathname === '/'
  const detailId = pathname.match(DEVICE_DETAIL)?.[1]

  // Semua kejadian di gelang yang dipegang + kejadian gelang lain yang ditugaskan admin kepadanya
  // (riwayat, banner alarm, pencarian).
  const events = [
    ...deviceIds.flatMap(eventsOf),
    ...allEvents.filter((e) => e.assigned_to === user.id && !deviceIds.includes(e.deviceId)),
  ].sort((a, b) => b.timestamp_ms - a.timestamp_ms)
  const eventDeviceIds = [...new Set([...deviceIds, ...events.map((e) => e.deviceId)])]
  const waiting = events.filter((e) => !e.acknowledged)
  const unreadChats = conversationsFor(user, conversations).filter((c) => isUnread(c, user.id)).length

  const title = detailId && deviceIds.includes(detailId)
    ? `${wearerOf(detailId)}, ${detailId}`
    : itemOf(CAREGIVER_GROUPS, pathname)?.label || (home ? 'Dashboard' : 'Tidak ditemukan')

  return (
    <AppShell
      title={title}
      subtitle={home && deviceId ? <DeviceSubtitle deviceId={deviceId} /> : detailId && deviceIds.includes(detailId) ? <DeviceSubtitle deviceId={detailId} showDevice={false} /> : null}
      backTo={home ? null : detailId ? '/gelang-saya' : '/'}
      settingsTo="/pengaturan"
      // Dashboard tanpa scroll, kecuali tab Notifikasi yang bisa panjang.
      fixed={home && params.get('tab') !== 'notifikasi'}
      command={{
        groups: CAREGIVER_GROUPS,
        deviceIds,
        events,
        onDevice: (id) => {
          setPicked(id)
          navigate('/')
        },
        onEvent: (e) => navigate(sosLink(e.id)),
      }}
      alarm={{
        events: waiting,
        // Di Dashboard, alarm gelang yang sedang dilihat sudah tampil besar di kartu Status SOS.
        bannerEvents: home ? waiting.filter((e) => e.deviceId !== deviceId) : waiting,
        onAck: respond,
      }}
      sidebar={
        <Sidebar
          groups={CAREGIVER_GROUPS}
          badges={{
            '/riwayat-sos': { count: waiting.length, hint: 'belum ditanggapi', alert: true },
            '/pesan': { count: unreadChats, hint: 'percakapan belum dibaca' },
          }}
        >
          <DevicePicker deviceIds={deviceIds} selected={deviceId} onSelect={setPicked} />
        </Sidebar>
      }
    >
      <Routes>
        <Route path="riwayat-sos" element={<SosHistoryPage events={events} deviceIds={eventDeviceIds} />} />
        <Route path="gelang-saya" element={<MyDevicesPage deviceIds={deviceIds} />} />
        <Route path="gelang-saya/:deviceId" element={<MyDeviceDetailPage deviceIds={deviceIds} />} />
        <Route path="pesan" element={<MessagesPage sosLink={sosLink} />} />
        {/* Halaman lama: detak jantung & orientasi kini di tab Analitik, perangkat di Gelang Saya */}
        <Route path="detak-jantung" element={<Navigate to="/?tab=analitik" replace />} />
        <Route path="orientasi" element={<Navigate to="/?tab=analitik" replace />} />
        <Route path="perangkat" element={<Navigate to={deviceId ? `/gelang-saya/${deviceId}` : '/gelang-saya'} replace />} />
        <Route path="pengaturan/*" element={<SettingsLayout base="/pengaturan" groups={CAREGIVER_GROUPS} />} />
        <Route path="bantuan" element={<HelpPage />} />
        <Route
          path="*"
          element={
            deviceId ? (
              <DeviceView key={deviceId} deviceId={deviceId} />
            ) : (
              <section className="rounded-xl border bg-card">
                <EmptyState icon={Watch} title="Belum ada gelang" className="py-16">
                  Belum ada gelang yang ditugaskan kepadamu. Hubungi admin untuk penugasan.
                </EmptyState>
              </section>
            )
          }
        />
      </Routes>
    </AppShell>
  )
}
