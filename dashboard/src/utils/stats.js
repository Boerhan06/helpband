// Perhitungan untuk Dashboard admin dan Laporan.

const DAY = 24 * 60 * 60 * 1000

// Menit dari terpicu sampai ditanggapi (null bila belum / alarm tanpa waktu tanggap).
export const responseMinutes = (e) =>
  e.acknowledged_at_ms ? Math.max(0, (e.acknowledged_at_ms - e.timestamp_ms) / 60000) : null

export function avgResponse(events) {
  const v = events.map(responseMinutes).filter((m) => m != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

export const formatMinutes = (m) => (m == null ? '—' : m < 1 ? '< 1 menit' : `${m.toFixed(1).replace('.', ',')} menit`)

// Jumlah SOS per hari selama `days` hari terakhir (hari ini paling kanan).
export function perDay(events, days, now = Date.now()) {
  const start = new Date(now)
  start.setHours(0, 0, 0, 0)
  const first = start.getTime() - (days - 1) * DAY
  return Array.from({ length: days }, (_, i) => {
    const from = first + i * DAY
    const list = events.filter((e) => e.timestamp_ms >= from && e.timestamp_ms < from + DAY)
    return {
      day: from,
      label: new Date(from).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }),
      total: list.length,
    }
  })
}

export const countBy = (events, key, keys) => keys.map((k) => ({ key: k, count: events.filter((e) => e[key] === k).length }))

// Rata-rata waktu tanggap per penanggap (hanya yang pernah menanggapi).
export function perResponder(events, userName) {
  const groups = {}
  for (const e of events) {
    const m = responseMinutes(e)
    if (m == null || !e.acknowledged_by) continue
    ;(groups[e.acknowledged_by] ||= []).push(m)
  }
  return Object.entries(groups)
    .map(([id, list]) => ({ id, name: userName(id), count: list.length, avg: list.reduce((a, b) => a + b, 0) / list.length }))
    .sort((a, b) => a.avg - b.avg)
}

export const falseAlarmRatio = (events) => {
  const closed = events.filter((e) => ['resolved', 'false_alarm'].includes(e.status))
  return closed.length ? events.filter((e) => e.status === 'false_alarm').length / closed.length : null
}

export const inRange = (events, days, now = Date.now()) => events.filter((e) => e.timestamp_ms >= now - days * DAY)
