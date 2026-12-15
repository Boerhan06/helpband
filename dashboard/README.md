# HelpBand Dashboard

Dashboard pemantauan untuk gelang **HelpBand**. Digunakan oleh **penanggap** (*caregiver*) untuk merespons alarm SOS dan oleh **admin** untuk memantau seluruh perangkat secara *real-time*.

Dibangun dengan React, Vite, Tailwind v4, shadcn/ui, Recharts, TanStack Table, dan Firebase Realtime Database.

---

## Menjalankan

Butuh **Node.js 20.19+** atau **22.12+**.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Jalankan server pengembangan |
| `npm run build` | Build produksi ke folder `dist/` |
| `npm run preview` | Pratinjau hasil build |
| `npm run lint` | Pemeriksaan kode (`oxlint`) |

Tanpa file `.env`, aplikasi otomatis berjalan di **mode demo** lengkap dengan simulator data.

---

## Akun Demo

| Peran | Username | Password | Catatan |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Kode OTP: **`123456`** |
| **Penanggap** | `penanggap` | `penanggap123` | Mengelola `wristband-01` dan `02` |
| **Penanggap** | `penanggap2` | `penanggap123` | Mengelola `wristband-03` |

Akun `sinta` (diundang), `yoga` (nonaktif), dan `fajar` (menunggu persetujuan) memakai password `penanggap123` untuk menguji pesan error login. Login ini hanya simulasi lokal di browser.

---

## Mode Data: Demo vs Firebase

Diatur lewat variabel `VITE_DATA_MODE` di `.env`:

| Aspek | `demo` (bawaan) | `firebase` |
| :--- | :--- | :--- |
| **Sumber Data** | 6 gelang contoh + simulator tiap 2 detik | Firebase RTDB: `devices/<id>` & `sos_events/<id>` |
| **Log SOS Awal** | Kosong (isi `VITE_DEMO_SOS=contoh` untuk data dummy 14 hari) | Langsung membaca riwayat event dari Firebase |
| **Penyimpanan Aksi** | `localStorage` browser | `localStorage` sebagai lapisan lokal (tidak menulis balik ke Firebase) |

### Mengaktifkan Mode Firebase
1. Salin `.env.example` menjadi `.env`.
2. Isi konfigurasi dari **Firebase Console → Project settings → Your apps**.
3. Ubah `VITE_DATA_MODE=firebase`, lalu jalankan ulang `npm run dev`.

> Jangan pernah meng-commit `.env`. Jika koneksi Firebase gagal, header menampilkan status `"Firebase gagal"` dan gelang berubah abu-abu (`Tidak diketahui`).

---

## Menghubungkan Gelang Baru

1. Buka **Gelang Saya** (penanggap) atau **Gelang & Penugasan** (admin), lalu klik **Hubungkan Gelang**.
2. Isi ID gelang (misalnya `wristband-07`), nama pemakai, dan penanggap.
3. Salin ID gelang serta URL Firebase ke firmware ESP32-S3 (Wi-Fi `2,4 GHz`).
4. Dashboard menunggu sinyal pertama pada `devices/<id>` selama 60 detik (di mode demo otomatis tersambung dalam ~5 detik).

Struktur payload yang dibaca dari gelang:
- `devices/<id>`: `status`, `last_seen_ms`, `bpm`, `bpm_valid`, `battery_pct`, `sos_active`, `urgency`, `model_version`, `roll_deg`, `pitch_deg`, `heading_deg`, `compass_dir`
- `sos_events/<id>/<eventId>`: `timestamp_ms`, `trigger_source`, `gesture`, `urgency`, `bpm`, `bpm_valid`, `acknowledged`

---

## Prinsip Tampilan Darurat

- **BPM tidak valid** ditampilkan sebagai `—`, bukan `0`.
- **Gelang offline** tampil abu-abu dengan status `Tidak diketahui`, bukan `Aman` (timeout bawaan `60 detik`).
- **Status selalu memakai teks dan ikon**, bukan warna saja.
- **Banner alarm SOS tetap bertahan** di layar hingga ditanggapi.

---

## Peta Halaman

Tekan **`Ctrl+K`** di halaman mana pun untuk mencari halaman, gelang, atau event SOS dengan cepat.

- **Umum:** `/masuk`, `/verifikasi`, `/daftar`, `/lupa-password`, `/reset-password`, `/galat/401|403|404|500|503`
- **Penanggap:** `/` (Ringkasan, Analitik, Notifikasi), `/riwayat-sos`, `/gelang-saya`, `/pesan`, `/pengaturan/*`, `/bantuan`
- **Admin:** `/admin`, `/admin/monitoring`, `/admin/sos`, `/admin/pengguna`, `/admin/penugasan`, `/admin/laporan`, `/admin/integrasi`, `/admin/pesan`, `/admin/gelang/:id/*`, `/admin/pengaturan/*`, `/admin/bantuan`

---

## Struktur Folder `src/`

```text
src/
├── App.jsx, main.jsx      # Routing utama dan provider (tema, data, auth)
├── menu.js                # Konfigurasi sidebar penanggap & admin
├── context/               # DataContext, Auth, dan Theme (Palet Hijau, Terang, Gelap)
├── data/                  # Data mock, simulator, firebaseSource.js, dan localStorage
├── services/auth.js       # Simulasi login, OTP, dan validasi akun
├── pages/                 # Halaman penanggap, admin, auth, pengaturan, dan bantuan
├── components/            # Komponen fitur (sos, connect, chat, analytics, shadcn/ui)
├── hooks/                 # Custom hooks (useNow, useAlarmSound, useBpmLimits)
└── utils/                 # Helper format, status, CSV, dan statistik
```

## Deploy

Vercel men-deploy otomatis dari branch `main`. File `vercel.json` mengarahkan seluruh *path* ke `index.html`. Atur variabel `VITE_*` langsung di **Environment Variables** Vercel.
