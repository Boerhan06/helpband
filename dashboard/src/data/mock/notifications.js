import { SAMPLE_SOS } from './options'
import { HOUR, MIN } from './random'

// Notifikasi. audience: 'all' (semua yang memegang gelang itu + admin) | 'admin'
// type: sos | battery | offline | user | system
export const createNotifications = (now) => allNotifications(now).filter((n) => SAMPLE_SOS || !n.event_id)

const allNotifications = (now) => [
  {
    id: 'ntf-6',
    type: 'sos',
    title: 'SOS kritis dari Partisipan-01',
    body: 'Gestur Triple Wrist Twist, BPM 118.',
    device_id: 'wristband-01',
    event_id: 'SOS-1060',
    audience: 'all',
    read: false,
    ts: now - 3 * MIN,
  },
  {
    id: 'ntf-5',
    type: 'sos',
    title: 'SOS dari Partisipan-05',
    body: 'Sensor sentuh ditekan, BPM 96.',
    device_id: 'wristband-05',
    event_id: 'SOS-1059',
    audience: 'all',
    read: false,
    ts: now - 6 * MIN,
  },
  {
    id: 'ntf-4',
    type: 'battery',
    title: 'Baterai gelang Partisipan-03 lemah',
    body: 'Sisa 12%. Minta keluarga mengisi daya gelang.',
    device_id: 'wristband-03',
    audience: 'all',
    read: false,
    ts: now - 40 * MIN,
  },
  {
    id: 'ntf-3',
    type: 'offline',
    title: 'Gelang Partisipan-02 offline',
    body: 'Tidak ada data sejak 2 jam lalu. Kondisi pemakai tidak diketahui.',
    device_id: 'wristband-02',
    audience: 'all',
    read: false,
    ts: now - 2 * HOUR,
  },
  {
    id: 'ntf-2',
    type: 'user',
    title: 'Pendaftar baru: Fajar',
    body: 'Menunggu persetujuan admin.',
    audience: 'admin',
    read: false,
    ts: now - 5 * HOUR,
  },
  {
    id: 'ntf-1',
    type: 'system',
    title: 'Model gelang Partisipan-05 belum diperbarui',
    body: 'wristband-05 masih memakai rf-v1.1.',
    device_id: 'wristband-05',
    audience: 'admin',
    read: true,
    ts: now - 26 * HOUR,
  },
]
