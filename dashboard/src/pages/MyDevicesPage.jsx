import { Watch } from 'lucide-react'
import ConnectDeviceDialog from '../components/connect/ConnectDeviceDialog'
import { useAuth } from '../context/useAuth'
import DeviceCard from '../components/DeviceCard'
import EmptyState from '../components/EmptyState'

// Gelang Saya: kartu tiap gelang yang dipegang penanggap.
export default function MyDevicesPage({ deviceIds }) {
  const { user } = useAuth()
  const connect = <ConnectDeviceDialog fixedCaregiver={user} detailPath={(id) => `/gelang-saya/${id}`} size="default" />

  if (!deviceIds.length) {
    return (
      <section className="rounded-xl border bg-card">
        <EmptyState icon={Watch} title="Belum ada gelang" action={connect} className="py-16">
          Hubungkan gelang baru atau hubungi admin.
        </EmptyState>
      </section>
    )
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{deviceIds.length} gelang dipantau</p>
        {connect}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {deviceIds.map((id) => (
          <DeviceCard key={id} deviceId={id} to={`/gelang-saya/${id}`} />
        ))}
      </div>
    </div>
  )
}
