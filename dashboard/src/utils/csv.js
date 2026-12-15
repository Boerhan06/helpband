// Ekspor CSV yang aman dibuka di Excel / Google Sheets.

// Sel yang diawali = + - @ bisa dijalankan sebagai rumus oleh spreadsheet (CSV injection).
const safe = (v) => {
  const s = v == null ? '' : String(v)
  const guarded = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s
  return /[",\n;]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

// columns: [[judul, (baris) => nilai], ...]
export function toCsv(rows, columns) {
  const head = columns.map(([h]) => safe(h)).join(',')
  const body = rows.map((r) => columns.map(([, get]) => safe(get(r))).join(','))
  return [head, ...body].join('\r\n')
}

// Unduh teks sebagai file. BOM di depan supaya Excel membaca UTF-8 dengan benar.
export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob(['﻿', text], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const stamp = (d = new Date()) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

// Membaca CSV (koma, tanda kutip, baris CRLF/LF, BOM). Mengembalikan array baris (array sel).
export function parseCsv(text) {
  const s = text.replace(/^﻿/, '')
  const rows = []
  let row = [], cell = '', quoted = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim() !== ''))
}

// Sel yang tadinya dilindungi dari rumus (diawali ') dikembalikan ke nilai asli.
export const unguard = (v) => (/^'[=+\-@]/.test(v) ? v.slice(1) : v)
