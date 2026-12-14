# Panduan & Script Video Demo UAS HelpBand (Maksimal 5 Menit)

Mengacu pada **Bagian 13 Panduan Teknis UAS (`docs/panduan/panduan-dosen.md`)**, **seluruh 6 poin wajib demonstrasi harus masuk ke dalam video** (durasi maksimal **5 menit**, ideal **4 menit 30 detik** agar aman dari batas waktu dan mudah diunggah ke Google Drive *Anyone with the link*).

---

## Checklist 6 Poin Wajib dari Dosen
1. **Masalah, pengguna, & ruang lingkup** (00:00 – 00:40)
2. **Data sensor masuk ke sistem** (00:40 – 01:25)
3. **Prediksi dihasilkan model yang terintegrasi di sistem** (01:25 – 02:15)
4. **Output / feedback yang dihasilkan sistem** (02:15 – 03:00)
5. **Satu kondisi sulit / kegagalan sistem** (03:00 – 03:50)
6. **Ringkasan perbandingan baseline vs hasil prediksi ML** (03:50 – 04:35)

---

## Script & Alur Pengambilan Video (00:00 – 04:35)

### Segmen 1: Masalah, Pengguna, & Ruang Lingkup (00:00 – 00:40)
- **Visual:** 1 orang memakai gelang **HelpBand** di pergelangan tangan kiri, lalu *close-up* komponen gelang (ESP32-S3, GY-87, MAX30102, Touch TTP223, Buzzer, Motor Getar).
- **Narasi:**
  > "Halo, kami dari Kelompok 2 Kelas 5B memperkenalkan **HelpBand**, gelang pintar pendeteksi gestur darurat **Triple Wrist Twist** berbasis TinyML dan IoT. Pada kondisi panik atau jatuh mendadak, lansia dan kelompok rentan sering kesulitan meraih ponsel atau menekan tombol kecil. Gelang ini dirancang *screenless* untuk mengenali puntiran pergelangan tangan 3 kali cepat langsung di ESP32-S3, terverifikasi detak jantung, dan terhubung ke dashboard *caregiver*."

---

### Segmen 2: Data Sensor Masuk ke Sistem (00:40 – 01:25)
- **Visual:** Layar laptop menampilkan **Dashboard `iotxml`** (`npm run web`) dan/atau Serial Monitor `115200` yang menunjukkan data live `roll_deg`, `pitch_deg`, `heading_deg`, `bpm`, serta `status: ONLINE`.
- **Narasi:**
  > "Saat gelang dinyalakan, sensor inersial GY-87 membaca akselerasi dan kecepatan sudut pada frekuensi **50 Hz**, sementara sensor MAX30102 membaca detak jantung (BPM) dengan filter *Inertial Gating*. Bisa kita lihat di dashboard web `iotxml`, orientasi gelang dan status perangkat masuk secara *real-time* melalui Firebase Realtime Database setiap 15 detik."

---

### Segmen 3: Prediksi Model Terintegrasi & Output/Feedback (01:25 – 03:00)
- **Visual:**
  1. **Gerakan Biasa (Anti-False Alarm):** Pengguna menggerakkan tangan biasa (melambai / mengetik) → dashboard tetap **`Aman`**, buzzer & motor getar diam.
  2. **Gestur SOS (*Triple Wrist Twist*):** Pengguna memutar pergelangan tangan 3× cepat → **Pre-Alarm 5 detik** bergetar/beep ringan → dibiarkan lewat 5 detik → **Alarm Aktif** (buzzer + motor getar menyala) → banner merah **`SOS Aktif`** muncul di dashboard `iotxml` lengkap dengan tingkat urgensi (`HIGH` / `CRITICAL`).
  3. **Kontrol Touch Sensor:** Pengguna melakukan **Tap 2×** pada sensor sentuh TTP223 (`GPIO 4`) → alarm langsung mati dan status di dashboard kembali aman (`cancelled_by_user`).
- **Narasi:**
  > "Model **Random Forest TinyML** berukuran **21,62 KB** berjalan 100% lokal di dalam ESP32-S3. Saat pengguna melakukan aktivitas biasa seperti melambai, model tidak memicu alarm palsu. Namun saat gestur *Triple Wrist Twist* dilakukan, sistem masuk masa tenggang **5 detik** sebelum mengirim SOS ke Firebase, menyalakan buzzer serta motor getar adaptif, dan memunculkan peringatan merah di dashboard. Untuk mematikan alarm, pengguna cukup melakukan **Tap 2 kali** pada sensor sentuh TTP223."

---

### Segmen 4: Kondisi Sulit / Kegagalan Sistem (03:00 – 03:50)
- **Visual (pilih 1 atau tunjukkan keduanya singkat):**
  - **Skenario A (Wi-Fi Terputus / Offline):** Matikan hotspot Wi-Fi → lakukan *Triple Wrist Twist* (atau tahan touch 3 detik) → tunjukkan **buzzer dan motor getar tetap menyala lokal**, dan di dashboard muncul badge **`Offline`**.
  - **Skenario B (Pembatalan False Alarm):** Lakukan *Triple Wrist Twist* → dalam masa tenggang 5 detik langsung **Tap 2×** → alarm batal dan tidak mengirim spam ke Firebase.
- **Narasi:**
  > "Untuk menguji kondisi kegagalan jaringan, kami mematikan koneksi Wi-Fi. Terlihat bahwa **interlock keselamatan lokal tetap berjalan penuh** tanpa internet—tinyML, buzzer, dan motor getar tetap aktif, sementara dashboard otomatis menandai perangkat berstatus **Offline** agar caregiver tidak menganggap data lama sebagai kondisi aman."

---

### Segmen 5: Perbandingan Baseline vs Hasil ML & Penutup (03:50 – 04:35)
- **Visual:** Tampilkan slide/layar **Tabel Perbandingan Iterasi 1 vs Iterasi 2** (`CV F1 = 0,9297`, `Recall = 95,35%`, `FAR = 0,80%`, `21,62 KB`, `Parity C++ 100%`).
- **Narasi:**
  > "Sebagai evaluasi, dibanding *baseline* awal maupun model lain, Random Forest TinyML Iterasi 2 dengan **38 fitur penuh** mencapai **CV F1-Score 0,9297**, **Recall SOS 95,35%**, dan **False Alarm Rate 0,80%** pada 11 subjek uji `GroupKFold`, dengan kesesuaian **100% antara Python dan C++**. Sekian demonstrasi prototipe HelpBand dari Kelompok 2, terima kasih."
