import { SAMPLE_SOS } from './options'
import { HOUR, MIN } from './random'

// Percakapan koordinasi, dikaitkan ke kejadian SOS.
// members: id pengguna, atau kontak luar { id, name, relation } (misalnya keluarga).
export const createConversations = (now) => allConversations(now).filter((c) => SAMPLE_SOS || !c.event_id)

const allConversations = (now) => [
  {
    id: 'chat-1',
    title: 'SOS Partisipan-01',
    event_id: 'SOS-1060',
    device_id: 'wristband-01',
    members: ['user-dapin', 'user-admin', { id: 'fam-sari', name: 'Kontak Keluarga 01', relation: 'Keluarga Partisipan-01' }],
    messages: [
      { id: 'm1', from: 'user-admin', text: 'SOS kritis dari Partisipan-01, BPM 118. Dapin bisa cek?', ts: now - 2 * MIN },
      { id: 'm2', from: 'fam-sari', text: 'Saya di kantor, ibu sendirian di rumah.', ts: now - 1 * MIN },
    ],
    read_by: ['user-admin'],
  },
  {
    id: 'chat-2',
    title: 'SOS Partisipan-02',
    event_id: 'SOS-1059',
    device_id: 'wristband-05',
    members: ['user-bagas', 'user-admin'],
    messages: [
      { id: 'm1', from: 'user-admin', text: 'Bagas, ada SOS sentuhan dari Partisipan-02.', ts: now - 5 * MIN },
    ],
    read_by: ['user-admin'],
  },
  {
    id: 'chat-3',
    title: 'Baterai gelang Partisipan-03',
    event_id: null,
    device_id: 'wristband-03',
    members: ['user-rani', { id: 'fam-wati', name: 'Kontak Keluarga 03', relation: 'Keluarga Partisipan 03' }],
    messages: [
      { id: 'm1', from: 'user-rani', text: 'Pak, baterai gelang Partisipan-03 tinggal 12%. Tolong dicas ya.', ts: now - 35 * MIN },
      { id: 'm2', from: 'fam-wati', text: 'Baik, nanti malam saya cas.', ts: now - 30 * MIN },
    ],
    read_by: ['user-rani', 'fam-wati'],
  },
  {
    id: 'chat-4',
    title: 'Koordinasi penanggap',
    event_id: null,
    device_id: null,
    members: ['user-admin', 'user-dapin', 'user-rani', 'user-bagas'],
    messages: [
      { id: 'm1', from: 'user-admin', text: 'Gelang Partisipan-03 offline sejak siang. Dapin, bisa dicek ke rumahnya?', ts: now - 90 * MIN },
      { id: 'm2', from: 'user-dapin', text: 'Siap, sore ini saya mampir.', ts: now - 80 * MIN },
      { id: 'm3', from: 'user-bagas', text: 'Gelang Partisipan-05 masih model lama, kapan diperbarui?', ts: now - 3 * HOUR },
    ],
    read_by: ['user-admin', 'user-dapin', 'user-rani', 'user-bagas'],
  },
]
