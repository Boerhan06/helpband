import { useData } from '../context/useData'
import { useNow } from '../hooks/useNow'
import { timeAgo } from '../utils/format'

// Teks kecil di header: pemakai, ID gelang, dan waktu data terakhir.
export default function DeviceSubtitle({ deviceId, showDevice = true }) {
  useNow()
  const { devices, wearerOf } = useData()
  const device = devices[deviceId]
  const prefix = device.stale || device.status !== 'ONLINE' ? 'Offline · ' : ''

  return (
    <>
      {showDevice && `${wearerOf(deviceId)} · `}
      {prefix}
      {timeAgo(device.last_seen_ms)}
    </>
  )
}
