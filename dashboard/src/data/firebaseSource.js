import { limitToLast, onValue, orderByChild, query, ref, update } from 'firebase/database'
import { db, isFirebaseConfigured } from '../firebase'

// Mode firebase: HANYA MEMBACA devices/<id> dan sos_events/<id> lewat onValue.
// File ini dimuat dengan import() dinamis, jadi Firebase tidak ikut di bundle mode demo.
// Tidak ada set/update/push/remove di sini; perubahan pengguna disimpan di localStorage.
export function subscribe(deviceIds, { onDevice, onEvents, onError }) {
  if (!isFirebaseConfigured) {
    onError('Konfigurasi Firebase di .env belum diisi.')
    return () => {}
  }

  const stops = deviceIds.flatMap((id) => [
    onValue(
      ref(db, `devices/${id}`),
      (snap) => onDevice(id, snap.val()),
      (err) => onError(err.message),
    ),
    onValue(
      query(ref(db, `sos_events/${id}`), orderByChild('timestamp_ms'), limitToLast(200)),
      (snap) => onEvents(id, snap.val() || {}),
      (err) => onError(err.message),
    ),
  ])
  return () => stops.forEach((stop) => stop())
}

export async function writeEventPatch(deviceId, eventId, patch, clearDeviceSos = false) {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Konfigurasi Firebase di .env belum diisi.')
  }

  const updates = {}
  for (const [key, value] of Object.entries(patch || {})) {
    if (value !== undefined) {
      updates[`sos_events/${deviceId}/${eventId}/${key}`] = value
    }
  }
  if (clearDeviceSos) {
    updates[`devices/${deviceId}/sos_active`] = false
    updates[`devices/${deviceId}/urgency`] = 'NORMAL'
  }
  if (Object.keys(updates).length === 0) return

  await update(ref(db), updates)
}
