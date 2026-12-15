export const FRESH_MS = 15 * 1000

// Gelang dianggap tersambung bila ada data dalam 15 detik terakhir.
export const isFresh = (device, now = Date.now()) => !!device?.last_seen_ms && now - device.last_seen_ms <= FRESH_MS

export function connectionTips(mode) {
  return [
    'Pastikan gelang menyala dan baterainya terisi.',
    'Gelang harus tersambung ke WiFi 2,4 GHz dengan internet.',
    'ID di firmware harus sama persis dengan ID yang didaftarkan (huruf kecil, tanda minus).',
    'URL Firebase di firmware harus sama dengan project dashboard.',
    ...(mode === 'demo' ? ['Dashboard masih di mode demo. Set VITE_DATA_MODE=firebase untuk membaca gelang asli.'] : []),
  ]
}

export const WAIT_LIMIT_MS = 60 * 1000

// Langkah 3: menunggu data pertama di devices/<id>.
// Terhubung bila last_seen_ms baru (setelah mulai menunggu); gagal setelah 60 detik
// atau bila Firebase tidak bisa dibaca.
export function waitState(device, startedAt, now, connection) {
  if (device && isFresh(device, now) && device.last_seen_ms >= startedAt - 15000) return 'connected'
  if (connection === 'error' || now - startedAt > WAIT_LIMIT_MS) return 'failed'
  return 'waiting'
}

// Nilai "belum ditugaskan" pada pilihan penanggap.
export const NONE = 'none'
