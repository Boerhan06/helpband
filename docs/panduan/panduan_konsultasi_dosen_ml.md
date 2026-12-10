# Panduan & Bahan Diskusi Konsultasi Dosen Machine Learning

Dokumen ini disusun sebagai **pegangan praktis saat bimbingan/konsultasi** dengan dosen pengampu mata kuliah Machine Learning untuk proyek **HelpBand (Smart SOS Gesture Wristband — Kelompok 2)**.

---

## 1. Checklist Bahan yang Wajib Dibuka Saat Konsultasi

Siapkan 4 berkas ini agar setiap pertanyaan dosen bisa langsung dijawab dengan bukti data dan grafik:
1. **Notebook Lengkap (sudah ter-render):** [`notebooks/01_sos_tinyml_experiment.ipynb`](../../notebooks/01_sos_tinyml_experiment.ipynb)
2. **Laporan Hasil Iterasi 1 & 2:** [`docs/eksperimen/iterasi-1.md`](../eksperimen/iterasi-1.md) dan [`docs/eksperimen/iterasi-2.md`](../eksperimen/iterasi-2.md)
3. **Draft Laporan Proyek UAS:** `d:\Download\Proposal_HelpBand_Kelompok2_RAPI.docx`
4. **Bukti Model TinyML C++:** [`firmware_ai/sos_model.h`](../../firmware_ai/sos_model.h) (`21,62 KB`, 10 pohon, 330 node)

---

## 2. Alur Pembuka Konsultasi (Pitch Singkat ±2 Menit)

Gunakan poin ini untuk mengawali diskusi agar dosen langsung menangkap gambaran utuh progres kita:
1. **Dataset Asli:** Kami sudah mengumpulkan **312 file rekaman asli (50 Hz GY-87)** dari **11 subjek (`S01`–`S11`)** untuk 1 kelas SOS (`Triple Wrist Twist`) dan 8 kelas ADL normal (termasuk 3 *hard-negative*: melambai, tepuk tangan, menulis/putar gagang).
2. **Cleaning & Anti-Leakage:** Data dibersihkan memakai **Polars** (**306 lolos, 6 klip SOS lemah `< 150 deg/s` ditolak**), menghasilkan **2.826 windows** (`215` SOS : `2.611` Normal, rasio `12,14 : 1`), dan dievaluasi ketat dengan **`GroupKFold` per subjek**.
3. **Progres Iterasi 1 → Iterasi 2:**
   - **Iterasi 1 (`RF 5×8, thr=0,40`):** `CV F1 = 0,9265`, `Recall = 96,74%`, `FAR = 1,00%` (`26` false alarm).
   - **Iterasi 2 (`Extended RF 10×6, leaf=3, thr=0,523`):** `CV F1 = 0,9297`, `Recall = 95,35%`, `FAR = 0,80%` (`21` false alarm), ukuran C++ **`21,62 KB`**, parity Python vs C++ (`g++`) **`100,00% (80/80)`**.
   - **Eksperimen *2-Window Temporal Smoothing* (`It2-D`):** `CV F1 = 0,9343`, `Precision = 97,96%`, `FAR` turun drastis menjadi **`0,15%`** (hanya `4` false alarm dari `2.611` window).

---

## 3. Tujuh Topik Penting untuk Didiskusikan dengan Dosen ML

### Topik 1 — Validasi Skema Evaluasi (`GroupKFold` 5-Fold vs LOSO 11-Fold)
- **Konteks kita:** Saat ini memakai `GroupKFold(n_splits=5)` berdasarkan `subject_id` (11 subjek) agar bebas *subject data leakage*.
- **Pertanyaan ke dosen:**
  > *"Pak/Bu, untuk 11 subjek apakah evaluasi `GroupKFold` 5-fold ini sudah cukup memadai untuk laporan UAS, atau sebaiknya kami tambahkan juga evaluasi Leave-One-Subject-Out (LOSO 11-fold)?"*

### Topik 2 — Pemilihan *Trade-off* Final: Recall Tinggi vs False Alarm Sangat Rendah
- **Konteks kita:**
  - `It2-A (10×6, thr=0,523)` memberi **Recall SOS 95,35%** dengan **FAR 0,80%** (`21` salah alarm).
  - `It2-D (2-Window Smoothing, thr=0,691)` menekan **FAR ke 0,15%** (`4` salah alarm, `Precision 97,96%`), tetapi **Recall turun ke 89,30%**.
- **Pertanyaan ke dosen:**
  > *"Untuk kasus aplikasi darurat (SOS), secara prinsip ML apakah lebih disarankan mempertahankan model `It2-A` yang Recall-nya 95,35% agar kejadian darurat jarang terlewat, atau menggunakan `2-Window Smoothing` dengan threshold diturunkan ke ~0,50 agar Recall tetap di atas 94%?"*

### Topik 3 — Penanganan Ketimpangan Kelas (*Class Imbalance* `12,14 : 1`)
- **Konteks kita:** Sudah menggunakan `class_weight="balanced"` (berhasil `F1 = 0,9297`) dan sudah membandingkannya dengan *In-Fold Oversampling + Jitter* (`F1 = 0,9194`). Fokus metrik utama pada `F1-Score` dan `PR-AUC (0,9595)` karena *dummy accuracy* sudah `92,39%`.
- **Pertanyaan ke dosen:**
  > *"Kami sudah membandingkan `class_weight='balanced'` vs oversampling di dalam training fold, dan `class_weight='balanced'` lebih tinggi. Apakah perlu mencoba SMOTE/undersampling lain, atau pendekatan ini sudah cukup valid secara metodologi?"*

### Topik 4 — Batasan Pemakaian Tangan Kiri vs Multi-Tangan
- **Konteks kita:** Sempat mencoba menggabungkan data tangan kanan (`S12` lengkap + `S13`–`S20` lari), tetapi karena klip SOS tangan kanan baru 1 subjek (`S12`), Recall global turun ke `88,55%` (meski *false alarm* lari kanan `0/968 = 0,00%`). Akhirnya dataset dikunci pada 11 subjek tangan kiri.
- **Pertanyaan ke dosen:**
  > *"Apakah untuk ruang lingkup proyek UAS ini wajar bila kami membatasi prototipe khusus untuk pergelangan tangan kiri (11 subjek konsisten) dan menuliskan multi-tangan sebagai saran pengembangan, atau sebaiknya kami tambah 3–4 subjek lengkap tangan kanan?"*

### Topik 5 — Pemisahan Sensor BPM (Verifikasi Sekunder) dari Fitur Model IMU
- **Konteks kita:** Sensor detak jantung (`MAX30102`) sengaja **tidak** dimasukkan sebagai fitur ke Random Forest karena *motion artifact* PPG saat tangan memuntir cepat, melainkan dipakai sebagai verifikasi sekunder berbasis aturan (*Inertial Gating*: `HIGH` vs `CRITICAL`).
- **Pertanyaan ke dosen:**
  > *"Apakah arsitektur hybrid (Random Forest untuk klasifikasi gestur IMU + rule-based BPM sebagai penentu urgensi sekunder) sudah tepat menurut Bapak/Ibu?"*

### Topik 6 — Seleksi Fitur (38 Fitur vs Top-15 Fitur)
- **Konteks kita:** Dari grafik *Feature Importance*, sebagian besar keputusan didominasi oleh fitur giroskop (`gx_rms`, `gyro_svm_std`, `gyro_svm_rms`, `gz_rms`, `gyro_svm_max`).
- **Pertanyaan ke dosen:**
  > *"Apakah menurut Bapak/Ibu menarik jika di Iterasi 3 kami tambahkan eksperimen ablation/feature selection (memangkas 38 fitur menjadi Top-10 atau Top-15) untuk membandingkan apakah akurasi tetap stabil sambil mempercepat komputasi di ESP32-S3?"*

### Topik 7 — Kecukupan Grafik Evaluasi & Syarat Menuju Finalisasi
- **Konteks kita:** Notebook sudah memuat Audit Cleaning, Boxplot IQR, PCA 2D, Benchmark 5 Model, ROC/PR Curve, TinyML Trade-off, Learning Curve, Performa per Subjek, 4 jenis Confusion Matrix (2×2, 5-Model, 9×2, 9×9), serta Diagram Pohon `plot_tree`.
- **Pertanyaan ke dosen:**
  > *"Dari visualisasi dan metrik yang sudah ada di notebook dan draft laporan kami, bagian analisis mana lagi yang masih kurang atau perlu kami perdalam sebelum sidang UAS?"*

---

## 4. Antisipasi Pertanyaan Kritis Dosen (Jawaban Cepat)

| Pertanyaan yang Sering Muncul | Jawaban Singkat & Ilmiah |
| :--- | :--- |
| **"Kenapa tidak pakai Deep Learning (CNN / LSTM)?"** | Targetnya **ESP32-S3 SuperMini** bertenaga baterai. Studi literatur (Gupta & Shivhare 2025; Ali & Akhtar 2026) menunjukkan CNN/LSTM memakan 172–268 KB Flash & puluhan ms, sedangkan Random Forest kita hanya **`21,62 KB`** C++ murni tanpa runtime TFLite, inferensi sub-ms, dan F1 sudah `0,9297`. |
| **"Akurasi 98,6% bukannya *overfitting* atau data bocor?"** | Bukan. Pertama, split pakai **`GroupKFold` per subjek** (orang uji tidak pernah ikut dilatih). Kedua, kami jujur melaporkan bahwa *dummy accuracy* memang `92,39%` karena rasio kelas `12,14 : 1`, sehingga patokan utama kami adalah **F1-Score (`0,9297`)** dan **PR-AUC (`0,9595`)**. Learning Curve juga sehat (`Train 0,9747` vs `CV 0,9045`, gap ~7%). |
| **"Kenapa 6 file SOS dibuang saat cleaning? Bukannya pilih-pilih data (*cherry-picking*)?"** | Bukan *cherry-picking*, melainkan aturan objektif berbasis fisika sensor (`max \|ω\| < 150 deg/s`) yang diterapkan konsisten lewat script `Polars` sebelum training. Klip yang dibuang memiliki puncak `5–42 deg/s` (hampir diam karena subjek telat bergerak saat hitung mundur 2,5 detik). |
| **"Kenapa tidak pakai AutoML (misal H2O)?"** | AutoML seperti H2O menghasilkan *Stacked Ensemble* / format Java (MOJO/POJO) yang tidak bisa di-compile langsung ke mikrokontroler C++ ESP32-S3. Karena itu kami membangun *Grid Search* khusus TinyML yang mengoptimasi F1 sekaligus ukuran Flash KB. |

---

## 5. Catatan Hasil Konsultasi (Isi Saat Bimbingan)

| Tanggal | Poin Masukan / Saran Dosen | Keputusan Tim | Tindak Lanjut (Revisi / Iterasi 3) |
| :---: | :--- | :--- | :--- |
| `.../12/2026` | *(Catat saran tentang split data / metrik)* | | |
| `.../12/2026` | *(Catat saran tentang trade-off Recall vs FAR)* | | |
| `.../12/2026` | *(Catat saran tentang data tangan kanan / fitur)* | | |
| `.../12/2026` | *(Catat saran tentang isi laporan & demo)* | | |
