import { Route, Routes, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import ConnectionCard from './connect/ConnectionCard'
import AnalyticsTab from './analytics/AnalyticsTab'
import DashboardSkeleton from './DashboardSkeleton'
import DashboardTabs from './DashboardTabs'
import ErrorPage from './ErrorPage'
import NotificationsList from './NotificationsList'
import { useRespond } from './sos/useRespond'
import { BasePathContext } from '../context/BasePathContext'
import { useAuth } from '../context/useAuth'
import { useData } from '../context/useData'
import DashboardPage from '../pages/DashboardPage'
import HeartRatePage from '../pages/HeartRatePage'
import SosHistoryPage from '../pages/SosHistoryPage'
import OrientationPage from '../pages/OrientationPage'
import DevicePage from '../pages/DevicePage'
import { notificationsFor } from '../utils/scope'

const notifLink = (n) =>
  n.event_id ? `/riwayat-sos?sos=${n.event_id}` : n.device_id ? `/gelang-saya/${n.device_id}` : null

// Dashboard (tab Ringkasan / Analitik / Notifikasi) + halaman detail satu gelang.
// readOnly (admin): tanpa tombol Tanggapi dan tanpa tab Notifikasi.
export default function DeviceView({ deviceId, base = '', readOnly = false }) {
  const { user } = useAuth()
  const { devices, bpmHistoryOf, eventsOf, pendingOf, loading, notifications, devicesOf, removeDevice } = useData()
  const navigate = useNavigate()
  const act = useRespond()

  const device = devices[deviceId]
  const events = eventsOf(deviceId)
  const bpmHistory = bpmHistoryOf(deviceId)
  // Tombol "Tanggapi" membuka dialog tanggapan (pilih tindakan + catatan).
  const ack =
    readOnly || !act
      ? null
      : { savingIds: [], acknowledge: (eventId) => act.respond(events.find((e) => e.id === eventId)) }
  const myNotifications = readOnly ? [] : notificationsFor(user, notifications, devicesOf(user.id))

  const tabs = [
    {
      value: 'ringkasan',
      label: 'Ringkasan',
      content: loading ? (
        <DashboardSkeleton />
      ) : (
        <DashboardPage device={device} bpmHistory={bpmHistory} events={events} pending={pendingOf(deviceId)} ack={ack} />
      ),
    },
    {
      value: 'analitik',
      label: 'Analitik',
      content: <AnalyticsTab deviceId={deviceId} device={device} events={events} bpmHistory={bpmHistory} />,
    },
    ...(readOnly
      ? []
      : [
          {
            value: 'notifikasi',
            label: 'Notifikasi',
            count: myNotifications.filter((n) => !n.read).length,
            content: <NotificationsList items={myNotifications} linkOf={notifLink} />,
          },
        ]),
  ]

  return (
    <BasePathContext.Provider value={base}>
      <Routes>
        <Route index element={<DashboardTabs tabs={tabs} />} />
        <Route path="detak-jantung" element={<HeartRatePage bpmHistory={bpmHistory} />} />
        <Route path="riwayat-sos" element={<SosHistoryPage events={events} deviceIds={[deviceId]} />} />
        <Route path="orientasi" element={<OrientationPage device={device} />} />
        <Route
          path="perangkat"
          element={
            <div className="grid gap-3">
              <ConnectionCard
                deviceId={deviceId}
                remove={
                  readOnly
                    ? {
                        label: 'Hapus gelang',
                        description: 'Gelang dikeluarkan dari daftar dan dilepas dari penanggapnya. Data di Firebase tidak diubah.',
                        onConfirm: () => {
                          navigate('/admin/penugasan')
                          removeDevice(deviceId)
                          toast.success(`${deviceId} dihapus dari daftar`)
                        },
                      }
                    : null
                }
              />
              <DevicePage device={device} events={events} deviceId={deviceId} />
            </div>
          }
        />
        <Route path="*" element={<ErrorPage code={404} embedded />} />
      </Routes>
    </BasePathContext.Provider>
  )
}
