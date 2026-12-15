import { Link } from 'react-router-dom'
import { UrgencyLabel } from '../../components/sos/labels'

// Isi FAQ Pusat Bantuan. ctx: { base, admin, lo, hi } (batas BPM dari Pengaturan > Sistem).
// text = versi teks biasa untuk pencarian.
export function faqItems({ base, admin, lo, hi }) {
  const devicesPage = admin ? `${base}/penugasan` : '/gelang-saya'
  return [
    {
      q: 'Cara pakai gelang',
      text: 'pakai gelang pergelangan tangan isi daya baterai wifi',
      a: (
        <ul className="list-disc space-y-1 pl-5">
          <li>Tempelkan sensor ke kulit pergelangan agar BPM terbaca.</li>
          <li>Peringatan baterai muncul otomatis di bawah 20%.</li>
          <li>Gunakan Wi-Fi 2,4 GHz.</li>
          <li>Jika BPM "—", kencangkan tali gelang.</li>
        </ul>
      ),
    },
    {
      q: 'Gestur Triple Wrist Twist',
      text: 'gestur gerakan triple wrist twist putar pergelangan',
      a: <p>Putar pergelangan 3× cepat bolak-balik untuk memicu SOS. Sumber tercatat sebagai "Gestur".</p>,
    },
    {
      q: 'SOS lewat sensor sentuh',
      text: 'sos sentuhan tombol sentuh touch',
      a: <p>Tahan sensor sentuh 3 detik untuk SOS manual. Tap 2× untuk membatalkan atau mematikan alarm.</p>,
    },
    {
      q: 'Arti status urgensi',
      text: 'urgensi normal high critical tinggi kritis arti',
      a: (
        <dl className="grid gap-2">
          <div>
            <dt className="font-medium">
              NORMAL · <UrgencyLabel urgency="NORMAL" className="font-normal" />
            </dt>
            <dd>Aman, tidak ada SOS.</dd>
          </div>
          <div>
            <dt className="font-medium">
              HIGH · <UrgencyLabel urgency="HIGH" className="font-normal" />
            </dt>
            <dd>SOS aktif, BPM normal/belum terbaca.</dd>
          </div>
          <div>
            <dt className="font-medium">
              CRITICAL · <UrgencyLabel urgency="CRITICAL" className="font-normal" />
            </dt>
            <dd>SOS aktif dengan BPM di luar {lo}–{hi}.</dd>
          </div>
        </dl>
      ),
    },
    {
      q: 'Langkah saat SOS aktif',
      text: 'sos tanggapi apa yang dilakukan langkah alarm palsu selesai',
      a: (
        <ol className="list-decimal space-y-1 pl-5">
          <li>Klik <strong>Tanggapi</strong> pada banner atau Riwayat SOS.</li>
          <li>Hubungi pemakai atau langsung menuju lokasi.</li>
          <li>Hubungi 112 jika kondisi gawat darurat.</li>
          <li>Tandai <strong>Selesai</strong> atau <strong>Alarm palsu</strong> setelah aman.</li>
        </ol>
      ),
    },
    {
      q: 'Hubungkan gelang baru',
      text: 'hubungkan gelang baru daftar sambungkan firmware engineer',
      a: (
        <p>
          Buka{' '}
          <Link to={devicesPage} className="font-medium text-primary underline-offset-4 hover:underline">
            {admin ? 'Gelang & Penugasan' : 'Gelang Saya'}
          </Link>
          , klik <strong>Hubungkan Gelang</strong>, salin konfigurasi ke firmware, lalu tunggu sinyal.
        </p>
      ),
    },
    {
      q: 'Penyebab status offline',
      text: 'offline tidak diketahui tidak terhubung data terakhir',
      a: (
        <p>
          Baterai habis, Wi-Fi terputus, atau di luar jangkauan. Cek koneksi lewat tombol <strong>Uji</strong> di halaman perangkat.
        </p>
      ),
    },
  ]
}
