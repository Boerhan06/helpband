# Rencana Lengkap — Dashboard Smart SOS Wristband

Website dashboard Smart SOS Wristband yang LENGKAP, memakai data dummy dan login demo, dan siap tersambung ke gelang asli lewat Firebase.

**Referensi gaya & struktur:** template shadcn-admin (screenshot dilampirkan per tahap). Tiru tata letak, komponen, dan perilakunya, tapi isinya disesuaikan dengan sistem darurat gelang SOS. Jangan menyalin kode atau aset dari repo shadcn-admin secara langsung; tiru tampilannya dengan komponen shadcn/ui yang terpasang di project ini.

**Stack tetap:** JavaScript (bukan TypeScript), react-router, Tailwind v4, shadcn/ui, Recharts, lucide-react.

**Cara kerja:** kerjakan per TAHAP. Setelah setiap tahap: jalankan `npm run build`, perbaiki error, commit dengan pesan yang jelas, lalu BERHENTI dan ringkas hasilnya sebelum lanjut. Kalau sebagian sudah dikerjakan sebelumnya, lanjutkan dan sesuaikan — jangan menulis ulang yang sudah berfungsi.

---

## Aturan umum (berlaku di semua tahap)

- Teks UI Bahasa Indonesia. Gaya ikut shadcn-admin; aksen hijau; merah/amber/abu-abu hanya untuk status.
- Prinsip darurat:
  - BPM tidak valid tampil "—" (bukan 0).
  - Gelang offline = abu-abu dan status "Tidak diketahui", bukan "Aman".
  - Status selalu berupa teks + ikon, bukan warna saja.
  - Alarm SOS tidak boleh hilang sebelum ditanggapi.
- Pakai ulang komponen yang sudah ada; komponen kecil per file.
- **Jangan menulis apa pun ke Firebase dan jangan ubah `database.rules.json`.** Mode firebase hanya MEMBACA.
- Konfigurasi rahasia hanya di `.env`; jangan pernah di-commit.

---

## TAHAP 1 — Data dummy yang "hidup"

- `src/data/mock/` berisi:
  - 6 gelang (`wristband-01` s.d. `06`) dengan pemakai dan kondisi beragam: normal, SOS kritis belum ditanggapi, HIGH, offline, baterai lemah, BPM tidak valid.
  - 1 admin + 5 penanggap (status Aktif / Diundang / Nonaktif / Menunggu persetujuan).
  - ~60 kejadian SOS dalam 14 hari: ID "SOS-1234", pemicu `gesture`/`touch`, urgensi, BPM, confidence, status (Terpicu / Ditanggapi / Selesai / Alarm palsu), penanggap, waktu tanggap, catatan.
  - Notifikasi, percakapan (chat), dan daftar integrasi.
- Simulator tiap 2 detik: BPM, baterai, `last_seen_ms` berubah realistis; sesekali muncul SOS baru. Bisa dijeda dan diatur intervalnya.
- `DataProvider` tunggal dengan dua mode, dipilih lewat `VITE_DATA_MODE` (default `demo`):
  - `demo` → mock + simulator.
  - `firebase` → hook Firebase yang sudah ada (`devices/<id>`, `sos_events/<id>`), hanya baca.
- Semua halaman HANYA mengambil data lewat provider ini.
- Semua perubahan (tanggapi, edit, tambah, hapus) disimpan di localStorage (dibungkus try/catch). Ada fungsi "Reset data demo".

## TAHAP 2 — Autentikasi demo (ikuti halaman Auth shadcn-admin)

- `/masuk`: layout dua kolom seperti referensi (form di kiri, pratinjau dashboard di kanan; di layar kecil hanya form). Username/email + password dengan tombol tampil/sembunyikan, link "Lupa password?", link "Daftar", opsi "Ingat saya". Tombol "Lanjutkan dengan Google" hanya tampilan (toast "belum tersedia di mode demo"). Kotak info "Akun demo".
- Akun demo:

  | Username | Password | Peran | Catatan |
  |---|---|---|---|
  | admin | admin123 | ADMIN | Setelah password benar wajib OTP di `/verifikasi`, kode demo `123456` |
  | penanggap | penanggap123 | PENANGGAP | Memegang wristband-01 & 02 |
  | penanggap2 | penanggap123 | PENANGGAP | Memegang wristband-03 |

- `/daftar`: nama, email, password, konfirmasi password, validasi. Akun baru berstatus "Menunggu persetujuan admin" dan belum bisa masuk sampai disetujui di halaman Pengguna.
- `/lupa-password`: input email → pesan "Tautan reset dikirim" (simulasi) → link ke `/reset-password` (password baru + konfirmasi).
- `/verifikasi`: OTP 6 digit dalam 3 grup seperti referensi, tombol Verifikasi, "Kirim ulang kode" dengan hitung mundur.
- `AuthContext` + sesi di localStorage. Route terlindungi. Struktur dibuat supaya nanti mudah diganti Firebase Auth.
- Halaman error seperti referensi (angka besar, judul, deskripsi, tombol "Kembali" & "Ke Beranda"):
  - 401 — belum masuk
  - 403 — penanggap membuka halaman admin
  - 404 — route tidak ada
  - 500 — ErrorBoundary global
  - 503 — aktif saat admin menyalakan "Mode pemeliharaan"

## TAHAP 3 — Kerangka aplikasi (ikuti layout shadcn-admin)

- Sidebar shadcn yang bisa diciutkan, grup: "Umum", "Halaman", "Lainnya".
- Atas sidebar: switcher (seperti team switcher) untuk memilih gelang aktif (penanggap) atau "Semua gelang" (admin).
- Bawah sidebar: kartu pengguna (inisial, nama, email) dengan menu Profil, Pengaturan, Keluar.
- Header: tombol ciutkan sidebar, Search dengan Ctrl+K / ⌘K (command palette: pindah halaman, cari gelang, cari ID SOS, ganti tema), tombol tema terang/gelap, ikon pengaturan, avatar, label "Mode demo" / "Terhubung ke Firebase", dan "Diperbarui x detik lalu".
- Banner alarm global di semua halaman saat ada SOS belum ditanggapi: urgensi, pemicu, waktu, BPM, tombol "Tanggapi sekarang". Suara peringatan Web Audio (bisa dimatikan), badge jumlah di judul tab browser.
- Toast untuk setiap aksi, Skeleton saat memuat, empty state di setiap daftar.

## TAHAP 4 — Halaman PENANGGAP

Sidebar grup "Umum": Dashboard, Riwayat SOS, Gelang Saya, Pesan (badge belum dibaca). Grup "Lainnya": Pengaturan, Pusat Bantuan.

- **Dashboard** (ikuti Dashboard referensi), tabs Ringkasan / Analitik / Notifikasi:
  - Ringkasan: muat 1366x768 tanpa scroll. 4 kartu (Status SOS paling menonjol, Detak Jantung + sparkline, Baterai, Koneksi), grafik BPM (pengganti "Overview"), daftar "SOS Terakhir" (pengganti "Recent Sales": ikon pemicu, waktu, badge urgensi).
  - Analitik: grafik BPM rentang live / 1 jam / 24 jam, garis batas 50–110, min/maks/rata-rata; orientasi (kompas, roll, pitch, heading).
  - Notifikasi: daftar notifikasi, tandai sudah dibaca.
- **Riwayat SOS** (ikuti halaman Tasks referensi): data table dengan checkbox, kolom ID SOS, label pemicu, gelang, waktu, status (ikon + teks), urgensi (ikon panah + teks), menu "⋯". Filter teks, filter faceted Status & Urgensi, tombol View (atur kolom), sorting, pagination, aksi massal, Ekspor CSV. Klik baris → Sheet detail berisi timeline (Terpicu → Ditanggapi → Selesai) dan catatan.
- **Dialog "Tanggapi"**: pilih tindakan (menghubungi pemakai / menuju lokasi / alarm palsu) + catatan.
- **Gelang Saya**: kartu per gelang + halaman detail (status, baterai, last seen, versi model, waktu inferensi, kompas) + tombol "Hubungkan Gelang" (lihat Tahap 6).
- **Pesan** (ikuti halaman Chats referensi): daftar percakapan + pencarian di kiri, isi chat di kanan; percakapan dikaitkan ke kejadian SOS (koordinasi penanggap, admin, keluarga). Pesan tersimpan di state.

## TAHAP 5 — Halaman ADMIN (`/admin/*`)

Sidebar grup "Umum": Dashboard, Monitoring Gelang, Log SOS, Pengguna, Gelang & Penugasan, Laporan, Integrasi, Pesan.

- **Dashboard admin**: kartu total gelang, online/offline, SOS aktif, belum ditanggapi, rata-rata waktu tanggap; grid kartu kecil semua gelang (warna ikut urgensi, offline abu-abu).
- **Monitoring Gelang**: grid/tabel live semua gelang, klik → detail.
- **Log SOS**: data table seperti Riwayat SOS untuk semua gelang + kolom penanggap & waktu tanggap, tetapkan ulang penanggap, Ekspor & Impor CSV.
- **Pengguna** (ikuti halaman Users referensi): data table (username, nama, email, nomor HP, status badge, peran dengan ikon), filter Status & Peran, tombol "Undang Pengguna" dan "Tambah Pengguna" (Dialog form), menu baris: Edit, Setujui, Nonaktifkan, Hapus (dialog konfirmasi).
- **Gelang & Penugasan**: daftar gelang, pemakai, penanggap yang ditugaskan, edit/hapus, tombol "Hubungkan Gelang" (lihat Tahap 6).
- **Laporan**: SOS per hari (14 hari), komposisi gestur vs sentuhan, distribusi urgensi, rata-rata waktu tanggap per penanggap, rasio alarm palsu; tombol Unduh CSV.
- **Integrasi** (ikuti halaman Apps referensi): kartu Telegram, WhatsApp, Email, Firebase Realtime DB, MQTT Broker, Google Maps dengan tombol Hubungkan/Terhubung (simulasi), filter & pencarian. Kartu Firebase menampilkan status nyata (mode demo / terhubung / gagal).

## TAHAP 6 — Hubungkan Gelang (koneksi ke gelang asli)

Konsep: dashboard TIDAK terhubung langsung ke gelang. Gelang ESP32 menulis ke Firebase `devices/<id>` dan `sos_events/<id>` lewat WiFi; dashboard membaca path yang sama. Gelang "terhubung" kalau ID di firmware sama dengan ID yang terdaftar di dashboard.

- Dialog bertahap (stepper) "Hubungkan Gelang", tersedia di admin (Gelang & Penugasan) dan penanggap (Gelang Saya):
  1. **Data gelang**: ID gelang (contoh `wristband-01`), nama pemakai, penanggap yang ditugaskan. Validasi format ID (huruf kecil, angka, tanda minus) dan pastikan belum terdaftar.
  2. **Panduan untuk tim Engineer**: ID yang harus diisi di firmware (tombol salin), URL Firebase (tombol salin), pengingat WiFi 2.4 GHz, daftar field yang wajib dikirim (status, last_seen_ms, bpm, bpm_valid, battery_pct, sos_active, urgency, trigger_source, dll.).
  3. **Menunggu sinyal gelang**: dashboard menunggu data pertama di `devices/<id>` (cek `last_seen_ms`). Status: Menunggu → Terhubung (centang hijau) atau Gagal setelah 60 detik, dengan tips pemecahan masalah (WiFi, ID tidak sama, gelang belum menyala, mode masih demo).
- Mode demo: langkah 3 disimulasikan — gelang baru "terhubung" setelah ±5 detik lalu ikut di simulator.
- Mode firebase: langkah 3 hanya MEMBACA `devices/<id>`. Daftar gelang terdaftar disimpan di localStorage (jangan menulis ke Firebase).
- Di detail gelang: status koneksi, waktu terakhir terlihat, tombol "Uji koneksi" (ada data dalam 15 detik terakhir?), tombol "Putuskan / Hapus gelang" dengan dialog konfirmasi.
- Event lama tanpa `trigger_source` dianggap `gesture`.

## TAHAP 7 — Pengaturan & Bantuan (ikuti halaman Settings referensi)

- `/pengaturan` dengan menu samping: Profil, Akun, Tampilan, Notifikasi, Sidebar (+ Sistem khusus admin).
  - **Profil**: username, nama, email, nomor HP darurat, bio.
  - **Akun**: nama, bahasa (Indonesia/English, cukup tampilan), zona waktu (default WIB).
  - **Tampilan**: font (Inter/Manrope/System), tema Terang/Gelap dengan kartu pratinjau seperti referensi.
  - **Notifikasi**: radio "Beri tahu saya tentang" (Semua SOS / Hanya CRITICAL / Tidak ada) + toggle dalam kartu: suara alarm, notifikasi Telegram, email ringkasan harian, peringatan baterai lemah, peringatan gelang offline.
  - **Sidebar**: checkbox menu yang ingin ditampilkan.
  - **Sistem (admin)**: batas BPM, timeout offline, interval simulator, Mode pemeliharaan (memicu 503 untuk penanggap), Reset data demo.
  - Setiap sub-halaman punya tombol simpan + toast.
- `/bantuan` (Pusat Bantuan): FAQ akordeon (cara memakai gelang, gerakan Triple Wrist Twist, SOS lewat sentuhan, arti urgensi NORMAL/HIGH/CRITICAL, apa yang dilakukan saat SOS, cara menghubungkan gelang baru), nomor darurat Indonesia (112, 118/119, 110), kontak tim.

## TAHAP 8 — Penyempurnaan

- Responsif sampai 375px (sidebar jadi Sheet, tabel bisa di-scroll horizontal).
- Aksesibilitas dasar: label form, fokus keyboard, kontras warna.
- README: cara menjalankan, daftar akun demo + kode OTP, mode demo vs firebase, cara menghubungkan gelang, struktur folder, daftar halaman.
- Cek akhir: `npm run build` tanpa error, semua route bisa dibuka, refresh di halaman detail tidak 404 (vercel.json).
