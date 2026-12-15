import { SAMPLE_SOS } from './options'
import { HOUR } from './random'

// BPM dasar tiap gelang; simulator bergerak di sekitar nilai ini.
export const BASE_BPM = {
  'wristband-01': SAMPLE_SOS ? 116 : 82,
  'wristband-02': 80,
  'wristband-03': 76,
  'wristband-04': 72,
  'wristband-05': SAMPLE_SOS ? 94 : 86,
  'wristband-06': 78,
}

const base = {
  status: 'ONLINE', // ONLINE | OFFLINE
  battery_pct: 80,
  bpm_valid: true,
  sos_active: false,
  urgency: 'NORMAL', // NORMAL | HIGH | CRITICAL
  model_version: 'rf-v1.2',
}

// devices/<deviceId>: bentuknya SAMA seperti di Firebase RTDB.
// Tanpa SOS contoh (bawaan), wristband-01 dan 05 tidak sedang alarm.
export function createDevices(now) {
  const devices = sampleDevices(now)
  if (SAMPLE_SOS) return devices
  const calm = { sos_active: false, urgency: 'NORMAL' }
  return {
    ...devices,
    'wristband-01': { ...devices['wristband-01'], ...calm, bpm: 82 },
    'wristband-05': { ...devices['wristband-05'], ...calm, bpm: 86 },
  }
}

function sampleDevices(now) {
  return {
    // SOS kritis, belum ditanggapi
    'wristband-01': {
      ...base,
      last_seen_ms: now - 4000,
      battery_pct: 78,
      bpm: 118,
      sos_active: true,
      urgency: 'CRITICAL',
      roll_deg: 12.4,
      pitch_deg: -5.8,
      heading_deg: 132,
      compass_dir: 'SE',
    },
    // Offline sejak 2 jam lalu
    'wristband-02': {
      ...base,
      status: 'OFFLINE',
      last_seen_ms: now - 2 * HOUR,
      battery_pct: 41,
      bpm: 0,
      bpm_valid: false,
      roll_deg: 2.1,
      pitch_deg: 1.4,
      heading_deg: 270,
      compass_dir: 'W',
    },
    // Baterai lemah
    'wristband-03': {
      ...base,
      last_seen_ms: now - 6000,
      battery_pct: 12,
      bpm: 76,
      roll_deg: -18.2,
      pitch_deg: 9.5,
      heading_deg: 15,
      compass_dir: 'N',
    },
    // Normal
    'wristband-04': {
      ...base,
      last_seen_ms: now - 2000,
      battery_pct: 92,
      bpm: 72,
      roll_deg: 4.6,
      pitch_deg: -2.2,
      heading_deg: 88,
      compass_dir: 'E',
    },
    // SOS tinggi lewat sentuhan, belum ditanggapi
    'wristband-05': {
      ...base,
      last_seen_ms: now - 3000,
      battery_pct: 64,
      bpm: 96,
      sos_active: true,
      urgency: 'HIGH',
      model_version: 'rf-v1.1',
      roll_deg: -6.3,
      pitch_deg: 14.2,
      heading_deg: 205,
      compass_dir: 'SW',
    },
    // Online, tetapi sensor detak jantung tidak terbaca
    'wristband-06': {
      ...base,
      last_seen_ms: now - 5000,
      battery_pct: 57,
      bpm: 0,
      bpm_valid: false,
      roll_deg: 31.0,
      pitch_deg: -3.7,
      heading_deg: 320,
      compass_dir: 'NW',
    },
  }
}

// (usulan) device_meta/<deviceId>: nama pemakai, dipisah karena devices/ ditulis oleh gelang.
export const createDeviceMeta = () => ({
  'wristband-01': { wearer_name: 'Partisipan-01' },
  'wristband-02': { wearer_name: 'Partisipan-02' },
  'wristband-03': { wearer_name: 'Partisipan-03' },
  'wristband-04': { wearer_name: 'Partisipan-04' },
  'wristband-05': { wearer_name: 'Partisipan-05' },
  'wristband-06': { wearer_name: 'Partisipan-06' },
})

// Riwayat BPM untuk grafik (di Firebase hanya ada nilai terakhir). Tidak disimpan; dibuat ulang saat dimuat.
export function createBpmHistory(deviceId, device, now) {
  const end = device?.status === 'ONLINE' ? now : device?.last_seen_ms || now
  const last = device?.bpm_valid && device.bpm > 0 ? device.bpm : BASE_BPM[deviceId] || 75
  return Array.from({ length: 30 }, (_, i) => {
    const wave = i === 29 ? 0 : Math.sin(i / 3) * 4 + (i % 3) - 1
    // Gelang yang sedang SOS: naik di 10 titik terakhir
    const rise = device?.sos_active && i < 29 ? -Math.max(0, 19 - i) * 1.5 : 0
    return { t: end - (29 - i) * 5000, bpm: Math.round(last + wave + rise) }
  })
}
