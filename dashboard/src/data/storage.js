import { STORE_VERSION } from './mock'

// Penyimpanan perubahan di localStorage. Semua dibungkus try/catch:
// mode privat, kuota penuh, atau JSON rusak tidak boleh membuat dashboard mati.
const REQUIRED = ['deviceMeta', 'users', 'notifications', 'conversations', 'integrations', 'settings']

export function loadStore(key, extraRequired = []) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const data = JSON.parse(raw)
    const ok =
      data?.version === STORE_VERSION &&
      [...REQUIRED, ...extraRequired].every((k) => data[k] && typeof data[k] === 'object')
    return ok ? data : null
  } catch {
    return null
  }
}

export function saveStore(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // Gagal simpan: perubahan tetap berlaku sampai halaman ditutup.
  }
}

export function clearStore(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // abaikan
  }
}
