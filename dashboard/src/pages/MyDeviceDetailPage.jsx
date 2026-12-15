import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import ConnectionCard from '../components/connect/ConnectionCard'
import CompassCard from '../components/CompassCard'
import ErrorPage from '../components/ErrorPage'
import { useData } from '../context/useData'
import DevicePage from './DevicePage'

// Detail satu gelang milik penanggap: koneksi (uji / putuskan), status, baterai, model, inferensi, kompas.
export default function MyDeviceDetailPage({ deviceIds }) {
  const { deviceId } = useParams()
  const { devices, eventsOf, assignDevice } = useData()
  const navigate = useNavigate()
  if (!deviceIds.includes(deviceId)) return <ErrorPage code={404} embedded />

  const device = devices[deviceId]
  return (
    <div className="grid gap-3 xl:grid-cols-3">
      <div className="xl:col-span-3">
        <ConnectionCard
          deviceId={deviceId}
          remove={{
            label: 'Putuskan',
            description: 'Gelang dilepas dari daftarmu dan SOS-nya tidak lagi masuk ke akunmu. Admin bisa menugaskannya lagi.',
            onConfirm: () => {
              assignDevice(deviceId, null)
              toast.success(`${deviceId} diputuskan dari akunmu`)
              navigate('/gelang-saya')
            },
          }}
        />
      </div>
      <div className="xl:col-span-2">
        <DevicePage device={device} events={eventsOf(deviceId)} deviceId={deviceId} />
      </div>
      <div className="min-h-96">
        <CompassCard device={device} />
      </div>
    </div>
  )
}
