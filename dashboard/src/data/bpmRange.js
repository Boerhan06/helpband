import { BASE_BPM } from './mock'
import { seededRandom } from './mock/random'

// Rentang grafik BPM di tab Analitik. "live" memakai riwayat yang dikumpulkan selama halaman terbuka.
export const RANGES = {
  live: { label: 'Live', step: 0 },
  '1j': { label: '1 jam', step: 60 * 1000, points: 60 },
  '24j': { label: '24 jam', step: 5 * 60 * 1000, points: 288 },
}

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)

// Mode demo: riwayat 1 jam / 24 jam dibuat dari pola harian + kejadian SOS.
// Hasilnya tetap sama untuk langkah waktu yang sama (seed dari ID gelang + waktu).
// Titik tanpa data (gelang offline / sensor tidak valid) bernilai null → celah di grafik.
export function rangeHistory(deviceId, device, events, now, range) {
  const { step, points } = RANGES[range]
  const end = Math.floor(now / step) * step
  // Detak istirahat: gelang yang sedang SOS punya BASE_BPM tinggi, padahal sebelumnya normal.
  const base = Math.min(BASE_BPM[deviceId] || 75, 86)
  const lastSeen = device?.last_seen_ms || 0
  const sosTimes = events.filter((e) => e.bpm_valid && e.bpm > 0).map((e) => [e.timestamp_ms, e.bpm])

  return Array.from({ length: points }, (_, i) => {
    const t = end - (points - 1 - i) * step
    if (t > lastSeen + step) return { t, bpm: null }
    if (!device?.bpm_valid && t > lastSeen - 30 * 60 * 1000) return { t, bpm: null }
    const rng = seededRandom(hash(deviceId) ^ Math.floor(t / step))
    const hour = new Date(t).getHours() + new Date(t).getMinutes() / 60
    const daily = -6 * Math.cos(((hour - 4) / 24) * 2 * Math.PI) // lebih rendah dini hari
    let bpm = base - 4 + daily + (rng() - 0.5) * 6
    for (const [ts, v] of sosTimes) {
      const d = Math.abs(t - ts)
      if (d < 10 * 60 * 1000) bpm += (v - bpm) * (1 - d / (10 * 60 * 1000))
    }
    return { t, bpm: Math.round(bpm) }
  })
}

// Ringkasan nilai valid: min, rata-rata, maks.
export function bpmStats(points) {
  const v = points.map((p) => p.bpm).filter((b) => b != null && b > 0)
  if (!v.length) return null
  return {
    min: Math.min(...v),
    max: Math.max(...v),
    avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length),
  }
}
