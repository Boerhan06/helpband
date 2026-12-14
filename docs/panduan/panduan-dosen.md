# Panduan Teknis UAS: Proyek Integratif IoT × Machine Learning

**Mata Kuliah:** UAS IoT × Machine Learning (Mahasiswa Semester 5, Kelompok Besar)  
**Bentuk Ujian:** Prototipe fisik interaktif, pengambilan data primer, pengolahan dengan *machine learning* klasik, integrasi IoT, dan demonstrasi langsung.

---

## 1. Informasi Pelaksanaan

- **Persetujuan topik:** Minggu ke-1 November
- **Pemeriksaan progres:** Minggu ke-4 November – Minggu ke-1 Desember
- **Batas unggah SPOT:** 11/12 Desember 2026
- **Demonstrasi UAS:** Minggu ke-3 Desember
- **Durasi:** 28 Oktober – 11 Desember 2026

## 2. Tujuan UAS

Mahasiswa mampu:
1. Merumuskan satu masalah yang spesifik dan menentukan indikator keberhasilannya.
2. Merancang perangkat IoT yang membaca sensor fisik dan memberikan respons interaktif.
3. Menyusun eksperimen, mengambil data primer, dan membuat label atau target yang dapat dipertanggungjawabkan.
4. Membersihkan data, membangun fitur, serta membandingkan *baseline* dengan model ML klasik.
5. Mengevaluasi model menggunakan data yang benar-benar baru.
6. Mengintegrasikan inferensi ke dashboard dan respons sistem.
7. Menjelaskan manfaat, keterbatasan, keselamatan, dan kontribusi setiap anggota.

## 3. Gambaran Tugas

Setiap kelompok membuat satu prototipe yang cukup untuk dibawa ke kampus yang menyelesaikan bagian kecil dari masalah nyata (lingkungan, medis/asistif, mekatronika, kebencanaan, pangan, atau *energy harvesting*).

**Alur wajib:**  
Masalah & kebutuhan pengguna → rancangan eksperimen → perangkat & pengambilan data primer → pembersihan & ekstraksi fitur → baseline & pelatihan ML → evaluasi pada data baru → inferensi terintegrasi IoT → umpan balik/aktuator → pengukuran manfaat & keterbatasan.

> Proyek tidak boleh berhenti pada notebook, simulasi, atau dashboard yang menampilkan data tanpa inferensi dari sensor baru.

## 4. Ruang Lingkup Teknis

### Wajib
- Prototipe berukuran meja atau portabel.
- Sensor minimal 2 jenis, mikrokontroler seperti ESP32, dan konektivitas IoT.
- Dataset utama adalah hasil pengambilan data kelompok sendiri.
- Dashboard yang menampilkan data sensor, prediksi, status perangkat, dan riwayat kejadian.
- Respons berupa aktuator, alarm, konfirmasi, rekomendasi interaktif, atau umpan balik visual/audio yang relevan (**minimal 1 aktuator mekanik**).
- Penanganan minimal satu kondisi sensor tidak valid dan satu kondisi komunikasi gagal.

### Tidak Diwajibkan
- *Deep learning* (CNN, LSTM, YOLO, Transformer, dan sejenisnya tidak digunakan sebagai inti tugas).
- Menanam model di ESP32 (boleh dijalankan di laptop/server Python).
- Aplikasi Android, PCB khusus, *conveyor* penuh, atau cloud berbayar.
- Pengujian pasien, pengujian di lokasi bencana, atau pembuktian kelayakan industri.

### Arsitektur yang Diperbolehkan
- `Sensor → ESP32 → MQTT atau HTTPS → Python/inferensi → Dashboard/database → status/perintah → ESP32 → output`
- Firebase digunakan untuk pertukaran data dan dashboard.
- *Interlock* keselamatan dijalankan lokal dan tidak boleh bergantung pada koneksi internet atau keputusan ML.

## 5. Pilihan Topik & Pembagian Kelompok

- Topik Kelompok 2: **Topik 2 — Gelang Pengenal Gerakan untuk Meminta Bantuan** (`ESP32`, `MPU6050`, `LED/buzzer`, `dashboard`).
- Sheet Pembagian Kelompok: [Daftar Pembagian Kelompok IoTxML](https://docs.google.com/spreadsheets/d/1w-E8MvFHfKuydp3Dz5VRgMYKckat6k_2LEtROJ21Lb4/edit?usp=sharing)
- Catatan medis/asistif: prototipe untuk kebutuhan edukasi, bukan diagnosis, terapi, atau sistem darurat yang dapat diandalkan 100%.

## 6. Protokol Data Primer & End-to-End ML Pipeline

- **Variasi minimum:** minimal 5 sesi pada sedikitnya 3 hari berbeda; data mentah tidak ditimpa.
- **Tahapan wajib:** Data ingestion → Data validation → EDA → Data preparation (cleaning & feature extraction) → Pemisahan data bebas kebocoran → Training model ML klasik → Evaluasi model → Training final best model → Deploy best model ke aplikasi.
- **Dashboard minimum:** nilai sensor + satuan, timestamp + indikator kedaluwarsa, hasil prediksi ML, status perangkat, mode manual/otomatis, log history, status koneksi & gangguan.

## 7. Luaran, Pengumpulan SPOT, & Refleksi Individu

- **Format nama file PDF:** `UAS_IoTML_KelompokXX_Topik.pdf`
- **Format bagian ML:** [Template Laporan ML](https://docs.google.com/document/d/134UzMtXpdJvlBfCUhL_wy7HJCf3Bi6YY/edit?usp=sharing&ouid=105015197168562968659&rtpof=true&sd=true)
- **Link pengumpulan Drive (video ≤ 5 menit, laporan, pipeline, refleksi):** [Folder Drive Pengumpulan](https://drive.google.com/drive/folders/1QGPkPuPjG81PrtPK8pZU9CdNPUszQ_Os?usp=sharing)
- **Refleksi Individu (200–300 kata per anggota dengan Nama & NIM):** menjawab asumsi awal vs perubahan setelah eksperimen, kontribusi teknis + bukti, masalah data/integrasi + penanganannya, nilai tambah ML, keterbatasan yang belum bisa diklaim, dan 1 prioritas perbaikan.
