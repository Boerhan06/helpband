// Preferensi pribadi pengguna (Pengaturan). Disimpan di data pengguna (users[].prefs).
export const DEFAULT_PREFS = {
  bio: '',
  language: 'id', // id | en (baru pilihan; tampilan tetap Bahasa Indonesia)
  timezone: 'Asia/Jakarta',
  notify: 'all', // all | critical | none (suara alarm)
  telegram: false,
  dailyEmail: false,
  lowBattery: true,
  offline: true,
  hiddenMenu: [], // path menu sidebar yang disembunyikan
}

export const prefsOf = (account) => ({ ...DEFAULT_PREFS, ...account?.prefs })

// Menu yang selalu tampil (supaya pengguna tidak terkunci dari Dashboard/Pengaturan).
export const LOCKED_MENU = ['/', '/admin', '/pengaturan', '/admin/pengaturan']

// SOS yang membunyikan alarm menurut pilihan "Beri tahu saya tentang".
// Banner alarm tetap menampilkan semua SOS; pilihan ini hanya mengatur suara.
export const audibleEvents = (events, notify) =>
  notify === 'none' ? [] : notify === 'critical' ? events.filter((e) => e.urgency === 'CRITICAL') : events
