# Penjelasan Lengkap 38 Fitur IMU — Smart SOS Gesture Wristband

Dokumen ini menjelaskan secara rinci **arti, rumus, fungsi fisik, dan alasan pemilihan seluruh 38 fitur** yang diekstrak dari 1 *sliding window* (`100` sampel = `2,0 detik @ 50 Hz`) di [`src/features.py`](../../src/features.py) dan [`firmware_ai/sos_features.h`](../../firmware_ai/sos_features.h).

---

## 1. Kamus Singkat 7 Jenis Statistik yang Dipakai

Sebelum masuk ke daftar 38 fitur, pahami dulu arti **7 operasi dasar** ini (semuanya dihitung dengan presisi `float32` agar 100% identik antara Python dan ESP32-S3):

| Istilah | Rumus / Pengertian Sederhana | Fungsi di Gerakan Gelang |
| :--- | :--- | :--- |
| **`mean`** (Rata-rata) | Nilai tengah selama 2 detik | Mengetahui **posisi/pose dasar** tangan (misal tangan menggantung vs mendatar saat mengetik). |
| **`std`** (Simpangan Baku) | Seberapa menyebar/berubah nilai dari rata-ratanya ($\sqrt{\frac{1}{N}\sum(x_i-\bar{x})^2}$) | Mengukur **intensitas variasi gerakan**. Diam → `std ≈ 0`, bergerak aktif → `std` besar. |
| **`ptp`** (*Peak-to-Peak*) | Selisih nilai tertinggi dikurangi terendah ($\max(x) - \min(x)$) | Mengukur **lebar ayunan/rentang gerak penuh** (seberapa ekstrem hentakan atau puntiran bolak-balik). |
| **`rms`** (*Root Mean Square*) | Akar dari rata-rata kuadrat ($\sqrt{\frac{1}{N}\sum x_i^2}$) | Mengukur **energi / kekuatan rata-rata gerakan** tanpa terhapus oleh nilai positif & negatif yang saling meniadakan. |
| **`zcr`** (*Zero-Crossing Rate*) | Persentase berapa kali sinyal melewati angka `0` (dari `+` ke `-` atau sebaliknya) | Menghitung **seberapa sering arah putaran berbalik**. Kunci utama membedakan **Triple Wrist Twist** (bolak-balik cepat) dari ayunan satu arah! |
| **`SVM`** (*Signal Vector Magnitude*) | Panjang vektor gabungan 3 sumbu ($\sqrt{x^2 + y^2 + z^2}$) | Mengukur **total gerak tanpa peduli arah/kemiringan gelang** (*orientation-invariant*). |
| **`roll` & `pitch`** | Sudut kemiringan tangan (derajat) yang dihitung dari gravitasi `ax, ay, az` (`atan2`) | Mengukur **seberapa besar sudut kemiringan pergelangan** berputar ke kiri-kanan (`roll`) atau naik-turun (`pitch`). |

---

## 2. Rincian Lengkap Seluruh 38 Fitur

### Kelompok 1 — Akselerometer Per-Sumbu (`9` Fitur)
Mengukur **percepatan linear + gravitasi bumi (`g`)** pada masing-masing sumbu `ax`, `ay`, `az`.

| No | Nama Fitur | Arti & Kegunaannya untuk Membedakan SOS vs ADL |
| :-: | :--- | :--- |
| 1 | `ax_mean` | Rata-rata gravitasi/percepatan sumbu X (menunjukkan kemiringan lengan maju/mundur). |
| 2 | `ax_std` | Variasi getaran/hentakan pada sumbu X selama 2 detik. |
| 3 | `ax_ptp` | Rentang puncak akselerasi sumbu X (besar pada hentakan seperti `adl_clapping`). |
| 4 | `ay_mean` | Rata-rata gravitasi/percepatan sumbu Y (menunjukkan posisi tangan miring ke samping). |
| 5 | `ay_std` | Variasi percepatan sumbu Y selama 2 detik. |
| 6 | `ay_ptp` | Rentang puncak akselerasi sumbu Y. |
| 7 | `az_mean` | Rata-rata gravitasi sumbu Z (saat tangan datar diam di meja, `az_mean ≈ +1,0 g`). |
| 8 | `az_std` | Variasi naik-turun sumbu Z (terlihat jelas saat `adl_walking` atau `adl_clapping`). |
| 9 | `az_ptp` | Rentang puncak naik-turun sumbu Z. |

---

### Kelompok 2 — Giroskop Per-Sumbu (`15` Fitur)
Mengukur **kecepatan sudut / kecepatan putar (`deg/s`)** pada sumbu `gx`, `gy`, `gz`. **Kelompok ini adalah fitur terpenting untuk mendeteksi *Triple Wrist Twist***.

| No | Nama Fitur | Arti & Kegunaannya untuk Membedakan SOS vs ADL |
| :-: | :--- | :--- |
| 10 | `gx_mean` | Rata-rata kecepatan putar sumbu X (sumbu sepanjang lengan bawah — poros utama pronasi–supinasi). |
| 11 | `gx_std` | Besar variasi kecepatan puntiran di poros lengan (`gx`). |
| 12 | `gx_ptp` | Rentang puncak kecepatan puntiran positif ke negatif (`max gx - min gx`); sangat tinggi saat SOS! |
| 13 | `gx_rms` | **Fitur #1 paling berpengaruh di model!** Mengukur kekuatan energi puntiran poros lengan `gx` (tidak hilang meski putaran bolak-balik `+` dan `-`). |
| 14 | `gx_zcr` | Seberapa sering putaran `gx` berbalik arah melewati `0 deg/s` — tinggi pada gerakan puntir bolak-balik cepat 3×. |
| 15 | `gy_mean` | Rata-rata kecepatan putar sumbu Y (gerak tekuk pergelangan ke atas/bawah). |
| 16 | `gy_std` | Variasi kecepatan sudut sumbu Y. |
| 17 | `gy_ptp` | Rentang puncak kecepatan sudut sumbu Y. |
| 18 | `gy_rms` | Energi rata-rata rotasi sumbu Y (sering aktif saat `adl_waving` atau `adl_reaching`). |
| 19 | `gy_zcr` | Frekuensi bolak-balik arah rotasi sumbu Y. |
| 20 | `gz_mean` | Rata-rata kecepatan putar sumbu Z (ayunan tangan menyamping). |
| 21 | `gz_std` | Variasi kecepatan sudut sumbu Z. |
| 22 | `gz_ptp` | Rentang puncak kecepatan sudut sumbu Z. |
| 23 | `gz_rms` | Energi rotasi sumbu Z (membantu membedakan ayunan lengan `adl_waving` dari puntiran `gx`). |
| 24 | `gz_zcr` | Frekuensi bolak-balik rotasi sumbu Z. |

---

### Kelompok 3 — Signal Vector Magnitude Akselerometer (`5` Fitur)
Dihitung dari $acc\_svm = \sqrt{ax^2 + ay^2 + az^2}$. Nilainya tetap konsisten meskipun posisi tangan pengguna berubah arah (*orientation-invariant*).

| No | Nama Fitur | Arti & Kegunaannya |
| :-: | :--- | :--- |
| 25 | `acc_svm_mean` | Rata-rata total gaya akselerasi + gravitasi (saat diam `≈ 1,0 g`). |
| 26 | `acc_svm_std` | **Tingkat keaktifan gerak tubuh keseluruhan.** Diam (`≈ 0`), berjalan (`sedang`), tepuk tangan/hentakan (`tinggi`). |
| 27 | `acc_svm_max` | Puncak benturan/hentakan terbesar dalam 2 detik (kunci mengenali tepuk tangan `adl_clapping`). |
| 28 | `acc_svm_min` | Nilai akselerasi total terendah (turun di bawah `1,0 g` saat tangan jatuh bebas / diayun ke bawah). |
| 29 | `acc_svm_rms` | Energi akselerasi total rata-rata selama window 2 detik. |

---

### Kelompok 4 — Signal Vector Magnitude Giroskop (`4` Fitur)
Dihitung dari $gyro\_svm = |\omega| = \sqrt{gx^2 + gy^2 + gz^2}$. Mengukur **total kecepatan sudut gabungan** tanpa peduli arah putaran.

| No | Nama Fitur | Arti & Kegunaannya |
| :-: | :--- | :--- |
| 30 | `gyro_svm_mean` | Rata-rata kecepatan putar total pergelangan tangan selama 2 detik. |
| 31 | `gyro_svm_std` | **Fitur top di Random Forest!** Menunjukkan lonjakan perubahan kecepatan putar total. |
| 32 | `gyro_svm_max` | Puncak kecepatan sudut total `|ω|` tertinggi (pada SOS umumnya menembus `250–600 deg/s`). |
| 33 | `gyro_svm_rms` | **Fitur top di Random Forest!** Mengukur total energi rotasi pergelangan tangan secara menyeluruh. |

---

### Kelompok 5 — Rasio Energi Rotasi vs Akselerasi (`1` Fitur)

| No | Nama Fitur | Rumus & Kegunaannya |
| :-: | :--- | :--- |
| 34 | `gyro_to_acc_energy_ratio` | $\frac{gyro\_svm\_rms}{acc\_svm\_std + 0,05}$<br>**Pembeda utama SOS vs Jalan/Tepuk Tangan:** Saat *Triple Wrist Twist*, energi rotasi giroskop tinggi sementara hentakan linearnya tidak sebesar tepuk tangan/lari, sehingga rasionya sangat tinggi. Angka `+ 0,05` mencegah pembagian nol saat tangan diam. |

---

### Kelompok 6 — Orientasi Kemiringan Roll & Pitch (`4` Fitur)
Dihitung dari komponen gravitasi akselerometer:
- $\text{roll} = \text{atan2}(ay, az) \times \frac{180}{\pi}$
- $\text{pitch} = \text{atan2}(-ax, \sqrt{ay^2 + az^2}) \times \frac{180}{\pi}$

| No | Nama Fitur | Arti & Kegunaannya |
| :-: | :--- | :--- |
| 35 | `roll_std` | Variasi sudut kemiringan putar pergelangan (`roll`) selama 2 detik. |
| 36 | `roll_ptp` | Rentang perubahan sudut `roll` (pada puntiran tangan penuh bisa mencapai `90°–180°`). |
| 37 | `pitch_std` | Variasi sudut kemiringan naik-turun lengan (`pitch`). |
| 38 | `pitch_ptp` | Rentang perubahan sudut `pitch` (lebih besar saat `adl_reaching` atau `adl_eating` mengangkat sendok). |

---

## 3. Perbandingan Jumlah Fitur (Ablasi) & Alasan Memakai 38 Fitur

Untuk memastikan jumlah fitur yang dipakai benar-benar optimal, dilakukan eksperimen **ablasi jumlah fitur** (*Feature Ablation*) menggunakan model **Random Forest TinyML** (`10` pohon, `max_depth=6`) dengan menguji subset **Top-5, Top-10, Top-15, Top-20, Top-25, Top-30, hingga seluruh 38 fitur**:

![Ablasi Jumlah Fitur (Top-5 s.d. 38 Fitur) pada Random Forest TinyML](../../outputs/reports/iterasi2_figs/rf_feature_ablation.png)

### Analisis Hasil Perbandingan
| Jumlah Fitur | CV F1-Score | Recall SOS | False Alarm Rate (FAR) | Karakteristik |
| :--- | :---: | :---: | :---: | :--- |
| **Top-5** | `0,913` | ~`95,3%` | ~`1,13%` | F1 & Recall tinggi, tetapi FAR paling tinggi karena hanya mengandalkan 5 fitur giroskop tanpa konteks akselerometer/orientasi. |
| **Top-10** | `0,903` | ~`91,2%` | ~`0,89%` | FAR turun signifikan, namun Recall SOS ikut turun. |
| **Top-15** | `0,895` | ~`91,6%` | ~`1,09%` | Performa sedikit menurun saat fitur menengah mulai masuk. |
| **Top-20** | `0,908` | ~`91,6%` | ~`0,85%` | Keseimbangan baik dengan FAR terendah (`0,85%`). |
| **Top-25 & Top-30** | `0,904` / `0,897` | ~`92,1%` / `91,2%` | ~`0,97%` / `1,01%` | Performa stabil di kisaran F1 `0,90`. |
| **38 Fitur (Semua)** | **`0,909`** | ~**`93,0%`** | ~**`0,98%`** | **Kombinasi paling seimbang** antara Recall SOS tinggi, FAR rendah (`< 1%`), dan ketahanan terhadap variasi gerakan ADL baru. |

### Kenapa Tetap Memakai 38 Fitur (Bukan Top-5 atau Top-20)?
1. **Menekan *False Alarm* pada Gerakan ADL Kompleks:**
   Pada Top-5, model hanya melihat fitur giroskop (`gx_ptp`, `gyro_svm_std`, `gx_rms`, dll.). Akibatnya, gerakan non-SOS yang punya putaran cepat sesaat (seperti `adl_waving` atau `adl_clapping`) lebih mudah memicu *false alarm* (`FAR ≈ 1,13%`). Dengan 38 fitur, model mendapat konteks tambahan dari akselerometer (`acc_svm_*`), sudut orientasi (`roll`, `pitch`), dan `gyro_to_acc_energy_ratio` untuk membedakan hentakan/ayunan biasa dari *Triple Wrist Twist*.
2. **Stabilitas Generalisasi di Dunia Nyata:**
   Dataset eksperimen memiliki jumlah subjek terbatas. Membuang fitur hingga hanya Top-5 berisiko membuat model *overfit* terhadap pola puntiran subjek tertentu. Menyediakan 38 fitur memberi Random Forest ruang untuk memilih kombinasi kondisi `if-else` yang lebih *robust* terhadap variasi gaya puntiran pengguna baru.
3. **Biaya Komputasi di ESP32-S3 Tetap Sangat Ringan:**
   - **Ekstraksi fitur:** Seluruh 38 fitur hanya membutuhkan operasi statistik dasar domain waktu (`mean`, `std`, `ptp`, `rms`, `zcr`) dalam 1–2 kali *loop* sederhana (`O(N)` untuk `N = 100` sampel) tanpa FFT atau alokasi memori kompleks.
   - **Inferensi Random Forest:** Pohon keputusan (`depth = 6`) hanya mengevaluasi fitur yang benar-benar dipakai di percabangan `if-else` saat inferensi, sehingga memiliki 38 fitur tidak membebani RAM maupun latensi mikrokontroler.

### Grafik Kontribusi Fitur (*Feature Importance*) & *False Alarm* per ADL
![Recall SOS vs False Alarm per ADL dan Top-15 Fitur Paling Berpengaruh](../../outputs/reports/iterasi2_figs/13_false_alarm_dan_feature_importance.png)

Dari grafik di atas terlihat bahwa fitur giroskop (`gx_ptp`, `gyro_svm_std`, `gx_rms`, `gyro_svm_rms`, `gy_ptp`) memang mendominasi *Gini Importance*, sementara fitur akselerometer (`az_ptp`, `acc_svm_rms`, `acc_svm_max`, `az_mean`, `acc_svm_std`) berperan sebagai **penjaga konteks** agar *false alarm* pada `adl_walking`, `adl_typing`, `adl_reaching`, dan `adl_idle` tetap `0,0%`.

---

## 4. Pertanyaan Wajib dari Dosen Tentang Fitur (Siap Jawab!)

### A. "Dari 38 fitur, mana yang paling berpengaruh di model kalian?"
Berdasarkan grafik *Feature Importance* di [`notebooks/01_sos_tinyml_experiment.ipynb`](../../notebooks/01_sos_tinyml_experiment.ipynb), **Top-5 fitur paling menentukan** semuanya berasal dari **giroskop**:
1. **`gx_rms`** (energi puntiran sepanjang poros lengan bawah)
2. **`gyro_svm_std`** (variasi kecepatan sudut total)
3. **`gyro_svm_rms`** (energi rotasi total)
4. **`gz_rms`** (energi putar sumbu Z untuk membedakan ayunan lengan biasa)
5. **`gyro_svm_max`** (puncak kecepatan sudut total)

### B. "Kenapa Magnetometer (`mx, my, mz, heading`) tidak dijadikan fitur ML?"
Agar model bersifat ***heading-invariant***: hasil deteksi SOS tidak boleh berubah hanya karena pengguna menghadap Utara, Timur, atau berada di dekat meja besi/peralatan elektronik yang mengganggu medan magnet. Magnetometer tetap dibaca hanya untuk konteks arah kompas di payload Firebase.

### C. "Kenapa Detak Jantung (`BPM`) tidak ikut dimasukkan ke dalam 38 fitur?"
Karena sensor optik PPG (`MAX30102`) mengalami ***motion artifact*** (sinyal kacau) justru pada saat pergelangan tangan memuntir cepat melakukan SOS. Jika BPM dimasukkan sebagai fitur model gerak, pembacaan error saat tangan bergerak akan merusak klasifikasi. Maka BPM dipisah sebagai **verifikasi sekunder (*Inertial Gating*)** setelah gerakan SOS terdeteksi.

### D. "Kenapa pakai 38 fitur statistik domain waktu, bukan fitur frekuensi (FFT) atau data mentah?"
1. **Hemat RAM & CPU ESP32-S3:** Seluruh 38 fitur dihitung dalam 1–2 kali loop sederhana (`O(N)` dengan `N=100`) tanpa alokasi array kompleks seperti FFT.
2. **Bebas *scaling*:** Karena kita memakai **Random Forest** (pohon keputusan `if-else`), ke-38 fitur tidak perlu dinormalisasi (`StandardScaler`) di C++, sehingga mengurangi risiko error angka di mikrokontroler.
