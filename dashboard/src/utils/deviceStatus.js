import { timeAgo } from './format'
import { sensorFaults } from './status'

// Keterangan singkat kondisi gelang (dipakai kartu gelang admin & penanggap).
export function statusLine(device, pending) {
  if (device.stale) {
    return pending ? `${pending} SOS menunggu` : `Terakhir ${timeAgo(device.last_seen_ms)}`
  }
  if (device.sos_active) return pending ? 'Menunggu tanggapan' : 'Sudah ditanggapi'
  if (pending) return `${pending} SOS menunggu`
  if (device.status !== 'ONLINE') return `Terakhir ${timeAgo(device.last_seen_ms)}`
  const faults = sensorFaults(device)
  if (faults.length > 0) return `Sensor ${faults.map((f) => f.key.toUpperCase()).join(' & ')} error`
  if (device.battery_pct != null && device.battery_pct < 20) return 'Baterai lemah'
  return timeAgo(device.last_seen_ms)
}
