import { stamp, toCsv } from '../../utils/csv'
import { EVENT_STATUS_LABEL, RESPONSE_ACTIONS, TRIGGER_LABEL, formatBpm, formatTime, gestureLabel, urgencyStyle } from '../../utils/format'

const minutes = (e) =>
  e.acknowledged_at_ms ? Math.max(1, Math.round((e.acknowledged_at_ms - e.timestamp_ms) / 60000)) : ''

// Isi CSV kejadian SOS.
export function sosCsv(events, { wearerOf, userName }) {
  return toCsv(events, [
    ['ID SOS', (e) => e.id],
    ['Gelang', (e) => e.deviceId],
    ['Pemakai', (e) => wearerOf(e.deviceId)],
    ['Waktu', (e) => formatTime(e.timestamp_ms)],
    ['Waktu (ISO)', (e) => new Date(e.timestamp_ms).toISOString()],
    ['Pemicu', (e) => TRIGGER_LABEL[e.trigger_source]],
    ['Gestur', (e) => (e.trigger_source === 'touch' ? '' : gestureLabel(e.gesture))],
    ['Urgensi', (e) => urgencyStyle(e.urgency).label],
    ['BPM', (e) => formatBpm(e.bpm, e.bpm_valid)],
    ['Status', (e) => EVENT_STATUS_LABEL[e.status]],
    ['Penanggap', (e) => (e.acknowledged_by ? userName(e.acknowledged_by) : '')],
    ['Tindakan', (e) => RESPONSE_ACTIONS[e.response_action]?.label || ''],
    ['Waktu tanggap (menit)', minutes],
    ['Catatan', (e) => e.note || ''],
  ])
}

export const sosFilename = (suffix = '') => `riwayat-sos${suffix}-${stamp()}.csv`

// ---- Impor ----
const invert = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [v.toLowerCase(), k]))
const STATUS_BY_LABEL = invert(EVENT_STATUS_LABEL)
const TRIGGER_BY_LABEL = invert(TRIGGER_LABEL)
const URGENCY_BY_LABEL = { kritis: 'CRITICAL', tinggi: 'HIGH', normal: 'NORMAL' }
export const IMPORT_REQUIRED = ['ID SOS', 'Gelang', 'Waktu (ISO)', 'Pemicu', 'Urgensi', 'Status']

// Baris CSV → kejadian. Mengembalikan { events, errors: [teks] }.
export function eventsFromCsv(rows, knownDevices, unguard) {
  const [head, ...body] = rows
  const col = Object.fromEntries((head || []).map((h, i) => [h.trim(), i]))
  const missing = IMPORT_REQUIRED.filter((h) => col[h] == null)
  if (missing.length) return { events: [], errors: [`Kolom wajib tidak ada: ${missing.join(', ')}`] }

  const events = [], errors = []
  body.forEach((r, i) => {
    const get = (h) => (col[h] == null ? '' : unguard((r[col[h]] || '').trim()))
    const line = i + 2
    const id = get('ID SOS'), deviceId = get('Gelang'), ts = Date.parse(get('Waktu (ISO)'))
    const trigger = TRIGGER_BY_LABEL[get('Pemicu').toLowerCase()]
    const urgency = URGENCY_BY_LABEL[get('Urgensi').toLowerCase()]
    const status = STATUS_BY_LABEL[get('Status').toLowerCase()]
    const bpm = Number(get('BPM'))
    if (!/^[\w-]{1,40}$/.test(id)) return errors.push(`Baris ${line}: ID SOS tidak valid`)
    if (!knownDevices.includes(deviceId)) return errors.push(`Baris ${line}: gelang "${deviceId}" tidak terdaftar`)
    if (Number.isNaN(ts)) return errors.push(`Baris ${line}: Waktu (ISO) tidak valid`)
    if (!trigger || !urgency || !status) return errors.push(`Baris ${line}: pemicu, urgensi, atau status tidak dikenal`)
    events.push({
      id,
      deviceId,
      timestamp_ms: ts,
      sos_detected: true,
      trigger_source: trigger,
      gesture: trigger === 'gesture' ? 'triple_wrist_twist' : null,
      urgency,
      status,
      acknowledged: status !== 'triggered',
      bpm: bpm > 0 ? bpm : 0,
      bpm_valid: bpm > 0,
      ...(get('Catatan') && { note: get('Catatan').slice(0, 500) }),
      imported: true,
    })
  })
  return { events, errors }
}
