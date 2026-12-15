import { DAY, HOUR, MIN, between, pick, seededRandom } from './random'

// Penanggap tiap gelang saat kejadian; gelang 06 belum ditugaskan, jadi ditangani admin.
const RESPONDER = {
  'wristband-01': 'user-dapin',
  'wristband-02': 'user-dapin',
  'wristband-03': 'user-rani',
  'wristband-04': 'user-bagas',
  'wristband-05': 'user-bagas',
  'wristband-06': 'user-admin',
}

const NOTES = {
  resolved: [
    'Pemakai ditelepon, kondisi baik.',
    'Didatangi ke rumah, sempat pusing, sudah istirahat.',
    'Keluarga sudah mendampingi.',
    'Detak jantung kembali normal setelah 10 menit.',
    'Dibawa ke puskesmas untuk pemeriksaan.',
    null,
  ],
  false_alarm: [
    'Gelang tertekan saat tidur.',
    'Pemakai tidak sengaja memutar pergelangan tangan.',
    'Tersentuh saat mencuci piring.',
  ],
}

// sos_events/<deviceId>/<eventId>: field Firebase + field (usulan):
// status, acknowledged_by, acknowledged_at_ms, note.
function makeEvent(rng, deviceId, ts, over = {}) {
  const touch = over.trigger_source ? over.trigger_source === 'touch' : rng() < 0.3
  const bpmValid = deviceId === 'wristband-06' ? false : rng() > 0.08
  const bpm = bpmValid ? Math.round(between(rng, 62, 125)) : 0
  const status = over.status || (rng() < 0.15 ? 'false_alarm' : 'resolved')
  const acked = status !== 'triggered'
  const ackAt = ts + Math.round(between(rng, 1, 8) * MIN)
  return {
    timestamp_ms: ts,
    sos_detected: true,
    gesture: touch ? null : 'triple_wrist_twist',
    trigger_source: touch ? 'touch' : 'gesture',
    confidence: touch ? 1 : Math.round(between(rng, 0.78, 0.98) * 100) / 100,
    urgency: bpmValid && (bpm > 110 || bpm < 50) ? 'CRITICAL' : pick(rng, ['HIGH', 'HIGH', 'CRITICAL']),
    bpm,
    bpm_valid: bpmValid,
    inference_ms: touch ? 0 : Math.round(between(rng, 10, 15)),
    model_version: deviceId === 'wristband-05' ? 'rf-v1.1' : 'rf-v1.2',
    acknowledged: acked,
    status,
    ...(acked && {
      acknowledged_by: RESPONDER[deviceId],
      acknowledged_at_ms: ackAt,
      note: pick(rng, NOTES[status] || [null]),
    }),
    ...over,
  }
}

// ~60 kejadian dalam 14 hari. Kejadian terbaru konsisten dengan kondisi gelang:
// hanya 01 (CRITICAL) dan 05 (HIGH, sentuhan) yang belum ditanggapi.
export function createEvents(now) {
  const rng = seededRandom(20261202)
  const ids = Object.keys(RESPONDER)
  const list = []

  for (let i = 0; i < 56; i++) {
    const deviceId = ids[Math.floor(rng() * ids.length)]
    const ts = now - Math.round(between(rng, 3 * HOUR, 14 * DAY))
    list.push([deviceId, makeEvent(rng, deviceId, ts)])
  }

  list.push(
    ['wristband-01', makeEvent(rng, 'wristband-01', now - 2 * HOUR, { trigger_source: 'gesture', bpm: 0, bpm_valid: false, urgency: 'HIGH', status: 'resolved' })],
    ['wristband-01', makeEvent(rng, 'wristband-01', now - 25 * MIN, { trigger_source: 'touch', bpm: 96, bpm_valid: true, urgency: 'HIGH', status: 'acknowledged', note: 'Sedang menuju lokasi.' })],
    ['wristband-01', makeEvent(rng, 'wristband-01', now - 3 * MIN, { trigger_source: 'gesture', bpm: 118, bpm_valid: true, urgency: 'CRITICAL', status: 'triggered', confidence: 0.93, inference_ms: 12 })],
    ['wristband-05', makeEvent(rng, 'wristband-05', now - 6 * MIN, { trigger_source: 'touch', bpm: 96, bpm_valid: true, urgency: 'HIGH', status: 'triggered' })],
  )

  list.sort((a, b) => a[1].timestamp_ms - b[1].timestamp_ms)
  const eventsByDevice = Object.fromEntries(ids.map((id) => [id, {}]))
  list.forEach(([deviceId, e], i) => {
    eventsByDevice[deviceId][`SOS-${1001 + i}`] = e
  })
  return { eventsByDevice, nextSeq: 1001 + list.length }
}

// Kejadian baru dari simulator.
export function newSimulatedEvent(rng, deviceId, device, now) {
  const touch = rng() < 0.3
  const bpmValid = device.bpm_valid && device.bpm > 0
  const out = bpmValid && (device.bpm > 110 || device.bpm < 50)
  return makeEvent(rng, deviceId, now, {
    trigger_source: touch ? 'touch' : 'gesture',
    bpm: bpmValid ? device.bpm : 0,
    bpm_valid: bpmValid,
    urgency: out || rng() < 0.4 ? 'CRITICAL' : 'HIGH',
    model_version: device.model_version,
    status: 'triggered',
  })
}
