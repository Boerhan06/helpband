import { BASE_BPM, newSimulatedEvent } from './mock'

const AVG_SOS_EVERY_MS = 3 * 60 * 1000 // rata-rata satu SOS baru tiap 3 menit
export const MAX_POINTS = 60 // titik riwayat BPM yang disimpan

const clamp = (v, min, max) => Math.min(max, Math.max(min, v))

// Satu langkah simulator (mode demo). Fungsi murni: mengembalikan state dan riwayat BPM baru.
// Gelang offline tidak berubah. Alarm tidak pernah dimatikan di sini.
// randomSos false = tanpa SOS acak (mis. saat presentasi).
export function tick(store, history, rng, now, intervalMs, randomSos = true) {
  const devices = { ...store.devices }
  const nextHistory = { ...history }

  for (const [id, d] of Object.entries(devices)) {
    if (d.status !== 'ONLINE') continue
    const next = { ...d, last_seen_ms: now }
    if (d.bpm_valid && d.bpm > 0) {
      const base = BASE_BPM[id] || 75
      const drift = Math.round((rng() - 0.5) * 4 + (base - d.bpm) * 0.2)
      next.bpm = clamp(d.bpm + drift, 40, 160)
      nextHistory[id] = [...(history[id] || []), { t: now, bpm: next.bpm }].slice(-MAX_POINTS)
    }
    if (d.battery_pct != null && rng() < 0.005) next.battery_pct = Math.max(1, d.battery_pct - 1)
    devices[id] = next
  }

  let next = { ...store, devices }

  if (randomSos && rng() < intervalMs / AVG_SOS_EVERY_MS) {
    const online = Object.keys(devices).filter((id) => devices[id].status === 'ONLINE')
    if (online.length) {
      const deviceId = online[Math.floor(rng() * online.length)]
      next = addSos(next, deviceId, newSimulatedEvent(rng, deviceId, devices[deviceId], now))
    }
  }
  return { store: next, history: nextHistory }
}

// Menambah kejadian SOS: gelang menyala SOS + notifikasi.
export function addSos(store, deviceId, event) {
  const eventId = `SOS-${store.nextSeq}`
  const wearer = store.deviceMeta[deviceId]?.wearer_name || deviceId
  const kritis = event.urgency === 'CRITICAL'
  return {
    ...store,
    nextSeq: store.nextSeq + 1,
    devices: {
      ...store.devices,
      [deviceId]: {
        ...store.devices[deviceId],
        sos_active: true,
        // Urgensi tidak turun selama ada SOS lain yang masih aktif
        urgency: kritis || store.devices[deviceId].urgency === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
      },
    },
    eventsByDevice: {
      ...store.eventsByDevice,
      [deviceId]: { ...store.eventsByDevice[deviceId], [eventId]: event },
    },
    notifications: [
      {
        id: `ntf-${eventId}`,
        type: 'sos',
        title: `SOS ${kritis ? 'kritis ' : ''}dari ${wearer}`,
        body: event.trigger_source === 'touch' ? 'Sensor sentuh ditekan.' : 'Gestur Triple Wrist Twist.',
        device_id: deviceId,
        event_id: eventId,
        audience: 'all',
        read: false,
        ts: event.timestamp_ms,
      },
      ...store.notifications,
    ],
  }
}
