# Panduan Memahami Model AI & TinyML — Smart SOS Gesture Wristband

Dokumen ini dibuat sebagai **panduan belajar bersama tim** agar seluruh anggota (Divisi AI, Engineer, Fullstack, dan PM) paham **jenis-jenis model yang diuji, cara kerjanya, kelebihan/kekurangannya, hasil kinerjanya di Iterasi 1, dan alasan ilmiah kenapa `RandomForest_Tiny` dipilih untuk ESP32-S3**.

---

## 1. Kenapa Pakai Machine Learning Klasik (Bukan Deep Learning / CNN / LSTM)?

Gelang SOS berjalan di mikrokontroler **ESP32-S3 SuperMini** dengan daya baterai terbatas dan tanpa koneksi internet saat mendeteksi gerakan (*on-device inference*). Karena itu, kita tidak memasukkan data mentah langsung ke jaringan saraf tiruan yang berat, melainkan:

1. **Ekstraksi 38 Fitur Ringan (`sos_features.h`):** Sinyal 50 Hz selama 2 detik (`100` sampel) diringkas menjadi 38 angka statistik (rata-rata, simpangan baku, puncak kecepatan sudut, rasio energi gyro/accel, roll, pitch).
2. **Klasifikasi dengan Model Pohon Keputusan (`sos_model.h`):** Model hanya berupa kumpulan aturan `if-else` dalam C++ murni (*zero-dependency*), tanpa butuh runtime berat seperti TensorFlow Lite Micro.

**Perbandingan Singkat:**
- **Deep Learning (CNN / LSTM):** Butuh puluhan hingga ratusan KB Flash/RAM, waktu inferensi puluhan milidetik, dan butuh data ribuan klip per kelas agar tidak menghafal.
- **TinyML Random Forest Kita (Iterasi 1):** Ukuran file **`14.88 KB`** (5 pohon, 211 node), inferensi di ESP32-S3 sangat cepat (sub-milidetik), dan **`100.00%` identik (`80/80`)** antara Python dan C++.

---

## 2. Mengenal 5 Model yang Dibandingkan (`src/train_benchmark.py`)

Di proyek ini, kita menguji **5 model Machine Learning klasik** secara adil menggunakan data yang sama (`2.826` windows dari 11 subjek `S01`–`S11`) dengan metode **`GroupKFold` per subjek**.

### Tabel Hasil Kinerja (Iterasi 1 — [`benchmark_summary.csv`](../../outputs/reports/benchmark_summary.csv))

| No | Model | Cara Kerja Singkat | F1-Score SOS | Recall SOS | Precision SOS | False Alarm Rate |
| :-: | :--- | :--- | :---: | :---: | :---: | :---: |
| 1 | **`RandomForest_Tiny`** | Voting banyak pohon keputusan acak | **`0.9095`** *(tuned **`0.9265`**)* | `88.84%` *(tuned **`96.74%`**)* | **`93.17%`** | **`0.54%`** *(tuned `1.00%`)* |
| 2 | `LogisticRegression` | Rumus linear + kurva probabilitas Sigmoid | `0.9039` | **`96.28%`** | `85.19%` | `1.38%` |
| 3 | `ExtraTrees_Tiny` | Banyak pohon dengan titik potong super acak | `0.8821` | `86.98%` | `89.47%` | `0.84%` |
| 4 | `LinearSVM` | Mencari garis pemisah dengan margin terlebar | `0.8485` | `91.16%` | `79.35%` | `1.95%` |
| 5 | `DecisionTree_Tiny` | Satu pohon aturan `if-else` tunggal | `0.8261` | `79.53%` | `85.93%` | `1.07%` |

---

### Penjelasan Detail Tiap Model (Cara Kerja, Plus, & Minus)

#### 1. `DecisionTree_Tiny` (Pohon Keputusan Tunggal)
- **Cara kerja:** Membentuk **1 diagram alir `if-else` bertingkat**. Contohnya: *"Jika `gyro_svm_rms > 180` DAN `gx_ptp > 320`, maka SOS; jika tidak, Normal."*
- **Analogi:** Seperti bertanya pada **1 orang dokter** dengan daftar pertanyaan berurutan.
- **Kelebihan:** Paling ringan, paling mudah dibaca manusia.
- **Kekurangan:** Mudah goyah (*overfitting*). Jika ada 1 gerakan orang baru sedikit berbeda dari pola latih, tebakannya langsung meleset (`Recall` terendah `79.53%`, `F1 = 0.8261`).

#### 2. `RandomForest_Tiny` *(Model Terpilih)*
- **Cara kerja:** Menggabungkan **banyak pohon keputusan** (misalnya `5` pohon) yang masing-masing dilatih pada potongan data dan fitur acak. Keputusan akhir diambil dari **rata-rata suara (voting) seluruh pohon**.
- **Analogi:** Seperti meminta pendapat **5 orang dokter secara bersamaan**, lalu mengambil suara mayoritas — kesalahan 1 dokter akan tertutupi oleh 4 dokter lainnya.
- **Kelebihan:**
  - Sangat tahan terhadap *noise* gerakan tangan manusia yang bervariasi antar orang.
  - Mampu menangkap pola **non-linear** (misal gerakan memuntir cepat tapi akselerasinya sedang).
  - Tidak butuh normalisasi fitur (`StandardScaler`), jadi kode C++ di ESP32-S3 lebih sederhana dan bebas error skala.
- **Kekurangan:** Lebih besar sedikit dari 1 pohon tunggal, namun dengan tuning (`5` pohon, `max_depth=8`) ukurannya tetap sangat kecil (**`14.88 KB`**).

#### 3. `ExtraTrees_Tiny` (*Extremely Randomized Trees*)
- **Cara kerja:** Mirip dengan Random Forest (sama-sama kumpulan banyak pohon), bedanya saat mencari titik batas pemisah (*split threshold*), `ExtraTrees` memilih titik potong secara **acak** tanpa mencari nilai paling optimal di tiap node.
- **Analogi:** Seperti panitia voting yang mengambil keputusan lebih cepat karena tidak terlalu perfeksionis memilih batas angka.
- **Kelebihan:** Training cepat, punya nilai `ROC-AUC` tertinggi (`0.9944`).
- **Kekurangan:** Karena batas potongnya acak, beberapa batas keputusan kurang tajam untuk memisahkan gerakan mirip (`F1 = 0.8821`, masih di bawah `RandomForest_Tiny`).

#### 4. `LogisticRegression`
- **Cara kerja:** Mengalikan ke-38 fitur dengan bobot masing-masing lalu menjumlahkannya, kemudian melewatkannya ke fungsi **Sigmoid** agar keluar probabilitas `0.0` sampai `1.0`. Model ini wajib memakai **`StandardScaler`** agar semua fitur punya skala seimbang.
- **Analogi:** Membuat **1 garis lurus miring** untuk memisahkan wilayah Normal dan SOS.
- **Kelebihan:** `Recall SOS` sangat tinggi (`96.28%`), jarang melewatkan gerakan SOS.
- **Kekurangan:** Karena batasnya **garis lurus (linear)**, gerakan normal yang agak agresif (seperti melambai cepat) ikut terdorong melewati garis sehingga memicu lebih banyak *False Alarm* (`1.38%`, `36` window salah alarm vs `14` pada `RandomForest_Tiny`).

#### 5. `LinearSVM` (*Support Vector Machine* Linear)
- **Cara kerja:** Sama-sama mencari **garis lurus pemisah (*hyperplane*)** (juga butuh `StandardScaler`), tetapi fokus memaksimalkan jarak aman (*margin*) antara titik Normal terdekat dan titik SOS terdekat.
- **Analogi:** Membuat **jalan pemisah selebar mungkin** di antara dua kubu data.
- **Kelebihan:** Bagus untuk data yang memang terpisah rapi secara garis lurus.
- **Kekurangan:** Gerakan manusia di dunia nyata saling tumpang-tindih secara non-linear, sehingga `LinearSVM` menghasilkan *False Alarm* paling tinggi (`1.95%`, `51` window salah alarm, `F1 = 0.8485`).

---

## 3. Kenapa Kita Memilih `Tuned RandomForest_Tiny`?

Setelah melalui uji *Hyperparameter Tuning* (`n_estimators` 5..30 dan `max_depth` 4..10) serta optimasi *threshold* di notebook, **`Tuned RandomForest_Tiny` (`n_estimators=5`, `max_depth=8`, `threshold=0.40`)** dipilih karena:

1. **Kinerja Tertinggi & Seimbang:** `CV F1-Score = 0.9265` dengan **Recall SOS `96.74%`** (`208/215` terdeteksi) dan **False Alarm hanya `1.00%`** (`0.00%` pada jalan, diam, mengetik, dan tepuk tangan).
2. **Super Ringan untuk ESP32-S3:** Hanya **`14.88 KB`** (`211` node total), muat sangat lega di Flash ESP32-S3 (4 MB).
3. **Nol Ketergantungan Library Eksternal:** Diekspor ke [`firmware_ai/sos_model.h`](../../firmware_ai/sos_model.h) sebagai fungsi `if-else` C++ murni.
4. **Terbukti Konsisten 100% di C++:** Diuji lewat [`src/verify_cpp_parity.py`](../../src/verify_cpp_parity.py) menggunakan compiler `g++`, hasil prediksi C++ sama persis **`80/80 (100.00%)`** dengan Python.

---

## 4. Analisis Ablasi Jumlah Fitur (Kenapa Pakai 38 Fitur?)

Sebelum memilih akhir, kami melakukan eksperimen **ablasi jumlah fitur** untuk mengetahui apakah 38 fitur benar-benar diperlukan atau cukup dengan hanya fitur-fitur teratas (Top-K). Eksperimen ini dijalankan dengan Random Forest (10 pohon, `max_depth=6`) terhadap subset fitur terurut berdasarkan *feature importance*.

![Ablasi Jumlah Fitur (Top-5 s.d. 38 Fitur) pada Random Forest TinyML](../../outputs/reports/iterasi2_figs/rf_feature_ablation.png)

### Tabel Ringkasan Hasil Ablasi

| Jumlah Fitur Top-K | CV F1-Score | Recall SOS | False Alarm Rate (%) | Keterangan |
| :---: | :---: | :---: | :---: | :--- |
| **5** | **`0.913`** | **`0.950`** | ~`1.25%` | Cukup baik, tapi hanya representasi parsial |
| **10** | `0.903` | `0.923` | ~`1.25%` | Turun sedikit |
| **15** | `0.895` | `0.913` | ~`1.25%` | Masih stabil, tapi F1 mulai menurun |
| **20** | `0.908` | `0.910` | ~`0.75%` | F1 pulih, FAR turun |
| **25** | `0.904` | `0.903` | ~`1.25%` | Plateau (stabil) |
| **30** | `0.897` | `0.899` | ~`1.25%` | Turun sedikit |
| **38** | `0.909` | `0.911` | ~`0.88%` | **Terpilih** — paling lengkap & seimbang |

### Alasan Memilih 38 Fitur (Bukan Cuma Top-5)

Meskipun hanya dengan **5 fitur teratas** F1-Score sudah mencapai `0.913` (cukup tinggi), kami tetap memilih **38 fitur** karena:

1. **Perwakilan sinyal yang lebih komprehensif:** 5 fitur teratas hampir semuanya dari kelompok giroskop (`gx_rms`, `gyro_svm_std`, `gyro_svm_rms`, `gz_rms`, `gyro_svm_max`). Dengan 38 fitur, model juga mendapat informasi komplementer dari accelerometer (hentakan linear), rasio energi rotasi/akselerasi, dan orientasi roll/pitch — yang membantu membedakan SOS dari gerakan mirip seperti `adl_waving` atau `adl_writing`.

2. **Perbedaan F1 sangat kecil:** Selisih F1 antara 5 fitur (`0.913`) dan 38 fitur (`0.909`) hanya sekitar **0,4 poin**, yang tidak signifikan secara statistik. Namun 38 fitur memberikan representasi sinyal yang jauh lebih kaya tanpa biaya komputasi yang berarti.

3. **Biaya komputasi tetap sangat rendah:** Seluruh 38 fitur dihitung dengan operasi aritmatika dasar (`+`, `-`, `*`, `/`, `sqrtf`) dalam waktu **< 0,8 ms** di ESP32-S3, jadi menambahkan fitur tidak membebani CPU atau RAM mikrokontroler.

4. **Robustness terhadap variasi pengguna:** Beberapa fitur mungkin kurang relevan untuk satu subjek, tetapi sangat penting untuk subjek lain dengan pola gerakan yang sedikit berbeda. Menggunakan 38 fitur membuat model lebih tahan terhadap variasi antar pengguna.

5. **Sinkronisasi 1:1 antara Python dan C++:** Semua 38 fitur sudah didefinisikan identik di `src/config.py` (`FEATURE_NAMES`), `src/features.py`, dan `firmware_ai/sos_features.h`, sehingga tidak ada risiko ketidaksamaan urutan fitur saat model di-export ke header C++.

---

## 5. Kamus Istilah Penting (Biar Paham Saat Diskusi / Sidang)

| Istilah | Arti Sederhana di Proyek Gelang SOS |
| :--- | :--- |
| **`GroupKFold` per Subjek** | Cara menguji model di mana data milik orang yang sedang dites (misal `S03`) **tidak boleh ikut masuk ke data latih**. Tujuannya memastikan model benar-benar bisa mengenali gerakan **orang baru**, bukan sekadar menghafal gaya tangan orang yang sama. |
| **Recall (Sensitivity)** | Dari semua kejadian SOS asli, berapa persen yang berhasil ditangkap? *(Penting agar keadaan darurat tidak terlewat).* |
| **Precision** | Dari semua alarm SOS yang berbunyi, berapa persen yang benar-benar SOS asli? |
| **False Alarm Rate (FAR)** | Berapa persen aktivitas biasa (jalan, menulis, melambai) yang salah dikira SOS? *(Harus sekecil mungkin agar pengguna tidak terganggu).* |
| **F1-Score** | Nilai rata-rata harmonis antara *Precision* dan *Recall*. Ini patokan utama kita karena data Normal jauh lebih banyak daripada data SOS (`12.14 : 1`). |
| **Threshold (`0.40`)** | Batas minimal skor probabilitas dari 5 pohon (`>= 40%`) agar gelang menyalakan status SOS. |
| **`class_weight="balanced"`** | Pengaturan saat latihan agar kelas SOS yang jumlahnya lebih sedikit (`215` window) diberi bobot perhatian lebih besar setara kelas Normal (`2.611` window). |
| **Verifikasi Sekunder BPM** | Setelah AI mendeteksi gerakan SOS, sensor detak jantung (`MAX30102`) dicek di [`heartbeat_driver.h`](../../firmware_ai/heartbeat_driver.h) untuk menentukan tingkat urgensi (`HIGH` vs `CRITICAL`). |
