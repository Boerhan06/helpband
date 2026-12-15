// Integrasi (simulasi). Status Firebase tidak disimpan di sini: dihitung dari mode data.
export const createIntegrations = () => [
  { id: 'telegram', name: 'Telegram', category: 'Notifikasi', description: 'Kirim peringatan SOS ke grup Telegram penanggap.', connected: true },
  { id: 'whatsapp', name: 'WhatsApp', category: 'Notifikasi', description: 'Kirim pesan SOS ke nomor keluarga.', connected: false },
  { id: 'email', name: 'Email', category: 'Notifikasi', description: 'Ringkasan harian kejadian SOS.', connected: true },
  { id: 'firebase', name: 'Firebase Realtime DB', category: 'Data', description: 'Sumber data gelang (devices/ dan sos_events/).', connected: false },
  { id: 'mqtt', name: 'MQTT Broker', category: 'Data', description: 'Jalur data alternatif dari gelang.', connected: false },
  { id: 'maps', name: 'Google Maps', category: 'Lokasi', description: 'Tampilkan alamat pemakai untuk penanggap.', connected: false },
]
