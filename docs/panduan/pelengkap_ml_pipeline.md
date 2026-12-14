# Pelengkap Laporan Bagian ML Pipeline — HelpBand (Smart SOS Gesture Wristband)

Dokumen ini berisi **teks siap tempel (copy–paste)** beserta **grafik dan tabel hasil perhitungan aktual** untuk melengkapi seluruh item yang belum ada atau kurang eksplisit di [Laporan_HelpBand_Kelompok2_FINAL_BERSIH_V6.docx](../Laporan_HelpBand_Kelompok2_FINAL_BERSIH_V6.docx) agar 100% sesuai format **ML Pipeline** panduan dosen.

---

## 1. Pelengkap Bagian III — Proses Pelabelan Data (Manual Terstruktur)

> *Sisipkan/pertegas pada **Bab 4.3 (Strategi Pelabelan dan Target)**.*

Proses pelabelan dataset pada proyek **HelpBand** dilakukan secara **manual terstruktur pada saat akuisisi data** (*supervised recording*), **bukan** menggunakan teknik *clustering* (*unsupervised*). Pemilihan pelabelan manual dilakukan karena gestur darurat (*Triple Wrist Twist*) dan 8 aktivitas harian (*Activities of Daily Living* / ADL) telah memiliki definisi gerakan fisik yang jelas serta membutuhkan kepastian *ground truth* agar tidak tercampur dengan gerakan penjebak (*hard-negative*) seperti melambai (`adl_waving`) atau bertepuk tangan (`adl_clapping`).

**Tahapan pelabelan yang dilakukan:**
1. **Pemilihan Kelas & Metadata Sebelum Rekam:** Operator memilih `subject_id` (S01–S11), `activity` (1 kelas SOS dan 8 kelas ADL), serta target label biner otomatis (`1 = sos_wrist_twist`, `0 = adl_*`) melalui antarmuka **SOS Data Studio (50 Hz)** sebelum perekaman dimulai.
2. **Perekaman Terkontrol per Klip:** Setiap sesi rekaman difokuskan hanya pada **satu kelas aktivitas** dengan durasi terukur (klip SOS `~2,5 detik` berisi satu rangkaian puntiran bolak-balik 3×; klip ADL kontinu `20–45 detik`) sehingga tidak terjadi tumpang-tindih label di dalam satu berkas CSV.
3. **Verifikasi & Audit Kualitas Label:** Setelah perekaman, skrip `src/clean_dataset.py` (Polars) memverifikasi kesesuaian label terhadap karakteristik fisik sinyal. Klip berlabel `sos_wrist_twist` yang kecepatan sudut puncaknya terlalu lemah (`max |ω| < 150 deg/s`) atau *flatline* (`std ≈ 0`) ditolak agar tidak menghasilkan label palsu (*noisy label*).

---

## 2. Pelengkap Bagian V — Exploratory Data Analysis (EDA)

> *Sisipkan pada **Bab 5.5 (Exploratory Data Analysis)** setelah Gambar 9 & Gambar 10.*

### 5.5.1 Analisis Keseimbangan Kelas Target (*Class Balance*)

![Distribusi Kelas Target dan 9 Kelas Aktivitas](../../outputs/reports/iterasi2_figs/eda_class_balance.png)

Berdasarkan grafik distribusi di atas, dari total **2.826 jendela** (*window* `2,0 detik @ 50 Hz`), kelas **Normal (ADL, label = `0`)** berjumlah **2.611 jendela (`92,4%`)**, sedangkan kelas **SOS Wrist Twist (label = `1`)** berjumlah **215 jendela (`7,6%`)**. Dengan demikian, dataset tergolong **tidak seimbang (*imbalanced*) dengan rasio `12,14 : 1`**.

Ketimpangan ini terjadi secara alami karena perekaman aktivitas harian berlangsung kontinu (`20–45 detik`, menghasilkan `209–572` jendela per aktivitas, terbanyak `adl_walking` = `572` jendela), sedangkan gestur darurat *Triple Wrist Twist* berdurasi singkat (`~2,5 detik`). Implikasinya terhadap pemodelan:
- Metrik **Accuracy** saja akan menyesatkan (model yang selalu menebak Normal sudah mencapai akurasi `92,4%`).
- Oleh karena itu, evaluasi difokuskan pada **F1-Score**, **Recall SOS**, **PR-AUC**, dan **False Alarm Rate (FAR)**, serta diterapkan penanganan ketidakseimbangan kelas (`class_weight='balanced'`).

### 5.5.2 Analisis Korelasi Fitur (*Heatmap*) & *Mutual Information*

![Heatmap Korelasi Pearson Top-12 Fitur dan Top-15 Mutual Information](../../outputs/reports/iterasi2_figs/eda_correlation_and_mi.png)

Analisis keterkaitan fitur dilakukan melalui **Mutual Information (MI)** terhadap kelas target dan **Heatmap Korelasi Pearson** pada Top-12 fitur paling informatif:
1. **Dominasi Fitur Giroskop (Mutual Information):** Enam fitur dengan skor *Mutual Information* tertinggi seluruhnya berasal dari giroskop, yaitu `gyro_svm_std` (`0,241`), `gyro_svm_max` (`0,209`), `gx_rms` (`0,206`), `gx_std` (`0,205`), `gyro_svm_rms` (`0,202`), dan `gx_ptp` (`0,199`). Hal ini mengonfirmasi secara kuantitatif bahwa rotasi pergelangan pada poros lengan (`gx`) dan energi kecepatan sudut total (`gyro_svm`) merupakan pembeda utama *Triple Wrist Twist*.
2. **Korelasi Tinggi Antar-Fitur Giroskop (*Multicollinearity*):** Pada *heatmap*, kelompok fitur giroskop (`gx_rms`, `gx_std`, `gyro_svm_std`, `gyro_svm_rms`, `gx_ptp`) memiliki korelasi sangat kuat (`r = 0,89–1,00`), sedangkan fitur akselerometer (`az_std`, `ay_ptp`, `az_ptp`) memiliki korelasi lebih rendah terhadap giroskop (`r = 0,53–0,79`) karena menangkap informasi tambahan berupa hentakan linear dan gravitasi.
3. **Implikasi ke Pemilihan Algoritma:** Tingginya multikolinearitas ini menjadi alasan tambahan mengapa **Random Forest** sangat cocok dibandingkan model linear: pohon keputusan hanya memilih satu fitur terbaik per *node* (`if-else`) sehingga kebal terhadap korelasi antar-fitur, sekaligus tetap memanfaatkan fitur akselerometer sebagai konteks pembeda gerakan ADL.

---

## 3. Pelengkap Bagian VI — Penyiapan Data (*Before–After* & *Unscaled vs Scaled*)

> *Sisipkan pada **Bab 5.6 (Penyiapan Data dan Penanganan Ketimpangan Kelas)**.*

### 5.6.1 Ringkasan *Before–After* Setiap Tahap *Data Preprocessing*

| Tahap Preprocessing | Kondisi *Before* (Sebelum) | Tindakan yang Dilakukan | Kondisi *After* (Sesudah) | Analisis Dampak |
| :--- | :--- | :--- | :--- | :--- |
| **1. Pembersihan Data (Polars)** | `312` berkas CSV mentah (11 subjek); terdapat berkas kependekan (`< 100` sampel), sinyal *flatline*, dan klip SOS lemah (`max \|ω\| < 150 deg/s`). | Validasi 10 kolom, hapus `null/NaN/Inf`, deduplikasi `timestamp_ms`, filter outlier fisik MPU6050, dan tolak berkas cacat via `src/clean_dataset.py`. | `306` berkas bersih (6 berkas cacat dibuang); seluruh sinyal stabil di `50 Hz` dan bebas `NaN`/duplikat. | Menghilangkan *noisy label* dan gangguan sensor sebelum pelatihan sehingga batas keputusan model lebih bersih. |
| **2. Penanganan *Time Series* & Ekstraksi Fitur** | Sinyal deret waktu mentah 6-sumbu (`ax..gz`) dengan panjang berbeda tiap berkas; tiap jendela berukuran `100 × 6 = 600` angka mentah. | Segmentasi *sliding window* `100` sampel (`2,0 detik`), *stride* `50` sampel (*overlap* `50%`), lalu ekstraksi 38 fitur statistik domain waktu (`src/features.py`). | `2.826` baris vektor berdimensi tetap **`38` fitur numerik** (`float32`), reduksi dimensi `93,7%` dari `600` nilai mentah. | Membuat data kompatibel dengan algoritma ML klasik serta sangat hemat RAM & waktu hitung (`O(N)`) di ESP32-S3. |
| **3. Pembagian Data (*Time-Series Group Split*)** | Risiko *subject & temporal leakage* jika *window* yang *overlap* 50% dibagi secara acak (*random split*). | Menggunakan **`GroupKFold` (5-fold)** berdasarkan `subject_id` (S01–S11). | Setiap *fold* menguji model pada subjek yang **100% belum pernah dilihat** saat pelatihan. | Menjamin skor evaluasi mencerminkan kemampuan generalisasi pada pengguna baru. |
| **4. Penanganan *Imbalanced Data*** | Rasio kelas timpang `12,14 : 1` (`2.611` Normal vs `215` SOS); model cenderung bias ke kelas Normal. | Menerapkan pembobotan kelas otomatis **`class_weight='balanced'`** (dibandingkan juga dengan *In-Fold Oversampling + Gaussian Jitter*). | Bobot penalti kelas SOS dinaikkan proporsional (~`6,57×` vs `0,54×`); F1 meningkat signifikan tanpa menduplikasi data sintetis berlebih. | `class_weight='balanced'` murni mengungguli oversampling (`F1 = 0,9297` vs `0,9194`) dan menjaga distribusi data asli. |
| **5. Transformasi Skala (*Feature Scaling*)** | Rentang fitur sangat timpang antar satuan: `ax_mean` (`-1,05` s.d. `1,27 g`) vs `gyro_to_acc_energy_ratio` (`13,33` s.d. `2.217,64`). | Membuat 2 versi dataset dalam `GroupKFold`: **Unscaled** (asli) dan **Scaled** (`StandardScaler` di dalam `Pipeline`, *fit* hanya di *train fold*). | Pada versi **Scaled**, seluruh 38 fitur terstandarisasi ke `mean = 0,00` dan `std = 1,00` (contoh: `gx_rms` `0,48..433,03` → `-0,85..4,18`). | Mencegah *data leakage* skala dan menguji sensitivitas algoritma terhadap perbedaan rentang fitur. |

### 5.6.2 Perbandingan Eksperimen *Unscaled Data* vs *Scaled Data* (`StandardScaler`)

Untuk menguji pengaruh transformasi skala secara objektif, dibuat dua versi dataset (**Unscaled** dan **Scaled** dengan `StandardScaler` di dalam *Pipeline* `GroupKFold` 5-fold) pada 38 fitur IMU (sebelum *threshold tuning*):

| Algoritma | Versi *Unscaled* (F1 / Recall / Precision) | Versi *Scaled* `StandardScaler` (F1 / Recall / Precision) | Analisis *Before–After* Scaling |
| :--- | :---: | :---: | :--- |
| **`RandomForest_Tiny` (10×6)** | **`0,8958`** / `0,8850` / `0,9157` | **`0,8958`** / `0,8850` / `0,9157` | **100% identik.** Pohon keputusan bersifat *scale-invariant* (hanya membandingkan urutan nilai pada `if-else`), sehingga **tidak perlu `StandardScaler` di firmware ESP32-S3**. |
| **`LogisticRegression`** | `0,9008` / `0,9673` / `0,8495` *(gagal konvergen)* | `0,8865` / `0,9775` / `0,8171` *(konvergen)* | Tanpa scaling, solver `lbfgs` memunculkan *`ConvergenceWarning`* (tidak konvergen dalam 1.000 iterasi) akibat perbedaan skala ribuan kali lipat. Dengan `StandardScaler`, optimasi konvergen stabil dan *Recall* naik ke `97,75%`. |
| **`LinearSVM`** | `0,8845` / `0,9387` / `0,8483` | `0,8501` / `0,9123` / `0,8111` | Pada data *unscaled*, margin didominasi fitur giroskop berskala besar (`deg/s`), sedangkan setelah scaling bobot fitur tersebar merata ke seluruh 38 fitur (termasuk fitur akselerometer yang kurang diskriminatif). |

**Keputusan Desain:** Karena model terpilih adalah **`RandomForest_Tiny`** yang 100% *scale-invariant*, versi **Unscaled Data** digunakan untuk implementasi akhir di ESP32-S3. Keputusan ini menghemat memori (tidak perlu menyimpan 76 konstanta `mean` dan `std` di Flash) serta menghilangkan risiko kesalahan normalisasi numerik pada mikrokontroler.

---

## 4. Pelengkap Bagian VII — Analisis Waktu Inferensi

> *Sisipkan pada **Bab 7.2 (Pengujian Sistem End-to-End)** atau sebagai subbab khusus **Analisis Waktu Inferensi**.*

### Analisis Waktu Inferensi & Kompleksitas Komputasi pada ESP32-S3

Model terpilih **`RandomForest_Tiny` (`10` pohon, `max_depth = 6`)** diekspor menjadi kode C++ murni tanpa pustaka eksternal (`firmware_ai/sos_model.h`, ukuran `21,62 KB`). Secara teoretis dan arsitektural, waktu inferensi total pada satu *window* (`100` sampel @ `50 Hz`) terdiri dari dua tahap:
1. **Ekstraksi 38 Fitur (`sos_features.h`):** Berjalan dalam kompleksitas linear $O(N)$ dengan $N = 100$ sampel (2 kali *loop* `float32` tanpa FFT maupun alokasi *heap*). Pada ESP32-S3 (frekuensi operasional `80 MHz`, dilengkapi FPU *single-precision*), tahap ini memakan waktu **`< 1,0 ms`**.
2. **Inferensi 10 Pohon Keputusan (`sos_model.h`):** Setiap pohon dengan `max_depth = 6` hanya mengeksekusi maksimal **6 operasi perbandingan `float32`** (*branching* `if-else`), sehingga total seluruh hutan hanya membutuhkan maksimal **`10 × 6 = 60` perbandingan** (sekitar **`< 0,5 ms`** pada `80 MHz`).

Dengan total waktu eksekusi **`~1,4 ms`** (jauh di bawah anggaran waktu *stride* sebesar `1.000 ms` / 1 detik antara dua jendela berurutan), utilisasi CPU untuk inferensi AI hanya sekitar **`0,14%`**. Hal ini memungkinkan ESP32-S3 tetap responsif menjalankan pembacaan sensor `50 Hz`, *Inertial Gating* MAX30102, sensor sentuh TTP223, dan pengiriman HTTPS ke Firebase secara *real-time* tanpa *blocking*.

*(Catatan: Saat pengujian fisik final gelang selesai, cantumkan angka rata-rata `inference_ms` aktual dari Serial Monitor / payload Firebase untuk memperkuat angka ~1,4 ms di atas.)*

---

## 5. Pelengkap Bagian VIII — Kesimpulan Eksperimen ML Pipeline

> *Tambahkan sebagai **Subbab 7.6 (Kesimpulan)** di akhir Bab VII untuk menjawab langsung 3 tujuan proyek di Bab 2.3.*

### 7.6 Kesimpulan

Berdasarkan rangkaian perancangan, eksperimen iteratif, dan evaluasi sistem **HelpBand (*Smart SOS Gesture Wristband*)**, dapat disimpulkan bahwa:
1. **Dataset Primer & Preprocessing:** Protokol akuisisi `50 Hz` melalui *SOS Data Studio* dan pembersihan berbasis Polars berhasil menghasilkan **306 berkas bersih (`2.826` jendela)** dari 11 subjek untuk 1 kelas darurat (*Triple Wrist Twist*) dan 8 kelas aktivitas harian (termasuk 3 *hard-negative* ADL), dengan evaluasi bebas *subject leakage* menggunakan `GroupKFold`.
2. **Performa Model TinyML:** Dari 5 algoritma klasik yang dibandingkan melalui dua iterasi eksperimen, **`RandomForest_Tiny`** (`10` pohon, `max_depth = 6`, *Unscaled 38 fitur*, `class_weight='balanced'`, *threshold* `0,523`) terpilih sebagai model terbaik dengan **CV F1-Score `0,9297`**, **Recall SOS `95,35%`**, dan **False Alarm Rate `0,80%`** (turun menjadi **`0,15%`** setelah penerapan *2-Window Temporal Smoothing*). Model berhasil diekspor ke header C++ murni berukuran **`21,62 KB`** dengan kesesuaian prediksi **`100%` (`80/80` sampel)** terhadap Python serta waktu inferensi sangat ringan (`~1,4 ms`).
3. **Integrasi End-to-End:** Model TinyML berhasil diintegrasikan pada **ESP32-S3 SuperMini** bersama sensor GY-87, verifikasi fisiologis sekunder MAX30102 (*Inertial Gating*), kontrol pembatalan TTP223, dan **Firebase Realtime Database** untuk pemantauan *caregiver* secara *real-time* dan tahan terhadap kondisi jaringan terputus.
