<div align="center">

<img src="assets/logo.png" alt="Smart SOS Gesture Wristband Logo" width="140" />

# Smart SOS Gesture Wristband — AI & TinyML

**Sistem Pengenalan Gerakan Permintaan Bantuan Berbasis TinyML, ESP32-S3, dan Firebase IoT**  
*Proyek Akhir UAS IoT × Machine Learning — Kelompok 2 (Divisi AI)*

<p>
  <img src="https://img.shields.io/badge/MCU-ESP32--S3%20SuperMini-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32-S3" />
  <img src="https://img.shields.io/badge/IMU-GY--87%2010--DOF%2050Hz-2563EB?style=for-the-badge" alt="GY-87 (MPU6050 + HMC5883L)" />
  <img src="https://img.shields.io/badge/TinyML-Random%20Forest%2021.62KB-16A34A?style=for-the-badge&logo=scikitlearn&logoColor=white" alt="TinyML" />
  <img src="https://img.shields.io/badge/Database-Firebase%20RTDB-FFCA28?style=for-the-badge&logo=firebase&logoColor=black" alt="Firebase" />
  <img src="https://img.shields.io/badge/Export-Zero--Dependency%20C%2B%2B-00599C?style=for-the-badge&logo=cplusplus&logoColor=white" alt="C++" />
  <img src="https://img.shields.io/badge/CLI-npm%20scripts-CB3837?style=for-the-badge&logo=npm&logoColor=white" alt="npm" />
</p>

[Instalasi](docs/panduan/instalisasi.md) •
[Ambil Data Studio](docs/panduan/PANDUAN_SOS_DATA_STUDIO_WIFI.md) •
[Cleaning Polars](docs/panduan/cleaning.md) •
[Penjelasan Model](docs/panduan/penjelasan_model.md) •
[Upload ke ESP32-S3](docs/panduan/upload-tiny.md) •
[Laporan Iterasi 1–3](docs/eksperimen/iterasi-2.md) •
[Q&A Dosen](docs/panduan/PANDUAN_PRESENTASI_DAN_QNA_DOSEN.md) •
[Arsitektur](#-arsitektur-sistem) •
[Perintah npm](#-perintah-singkat-npm-run)

</div>

---

## Ringkasan Proyek

**Smart SOS Gesture Wristband** adalah prototipe gelang pintar (*screenless wearable*) yang mampu mengenali gerakan permintaan bantuan (**Triple Wrist Twist** — pronasi–supinasi pergelangan tangan 3× cepat dalam ~1.5–2 detik) secara **lokal di mikrokontroler ESP32-S3 SuperMini** tanpa bergantung pada koneksi internet saat inferensi.

Model **Random Forest** diekspor menjadi file header C++ murni (*zero-dependency*) sehingga dapat langsung di-`#include` pada Arduino IDE / PlatformIO tanpa runtime berat. Sensor **Heartbeat (BPM)** digunakan sebagai **verifikasi sekunder (*rule-based urgency*)** untuk mencegah *motion artifact* PPG saat tangan bergerak, lalu hasilnya diteruskan ke **MQTT / Firebase Realtime Database**.

### Highlight Performa Model Saat Ini (Iterasi 2 — 11 Subjek Asli `S01`–`S11`)

| Metrik Evaluasi | Hasil Terverifikasi | Keterangan |
| :--- | :---: | :--- |
| **Model Terpilih (Iterasi 2)** | `RandomForest_Tiny` | `n_estimators=10`, `max_depth=6`, `min_samples_leaf=3`, `GroupKFold` per subjek |
| **Threshold Optimal** | **`0.523`** | Hasil optimasi kurva *Precision-Recall* |
| **CV F1-Score / Recall SOS** | **`0.9297` / `95.35%`** | Diuji pada **11 subjek asli** (2.826 windows, rasio `12.14 : 1`) |
| **False Alarm Rate (FAR)** | **`0.80%`** *(turun ke **`0.15%`** dgn 2-Win Smooth)* | Nol salah deteksi pada jalan kaki, diam, mengetik, dan tepuk tangan |
| **Ukuran TinyML C++ (`sos_model.h`)** | **`21.62 KB`** | 10 pohon, 330 node total, murni C++ tanpa library ML tambahan |
| **Parity Python vs C++ (`g++`)** | **`100.00%` (80/80)** | Selisih probabilitas maksimum `0.0000001` |

> **Peta Dokumentasi Lengkap ([`docs/`](docs/README.md)):**
> - **Laporan Utama:** [`docs/Laporan_HelpBand_Kelompok2.docx`](docs/Laporan_HelpBand_Kelompok2.docx) (Laporan UAS lengkap versi terbaru)
> - **Panduan Praktis (`docs/panduan/`):** [Instalasi](docs/panduan/instalisasi.md) · [Ambil Data Studio](docs/panduan/PANDUAN_SOS_DATA_STUDIO_WIFI.md) · [Cleaning Polars](docs/panduan/cleaning.md) · [Penjelasan 5 Model](docs/panduan/penjelasan_model.md) · [Upload ke ESP32-S3](docs/panduan/upload-tiny.md) · [Presentasi & 22 Q&A Dosen](docs/panduan/PANDUAN_PRESENTASI_DAN_QNA_DOSEN.md)
> - **Laporan Eksperimen (`docs/eksperimen/`):** [Iterasi 1 (Baseline + 15 Grafik)](docs/eksperimen/iterasi-1.md) · [Iterasi 2 (Optimasi Tanpa Data Baru)](docs/eksperimen/iterasi-2.md) · [Persiapan Iterasi 3](docs/eksperimen/iterasi-3.md)
> - **Referensi & Literatur (`docs/referensi/`):** [Master Literatur](docs/referensi/MASTER_LITERATUR_PROJECT_IOT_GELANG_SOS.md) · `semua_pdf/` · `klaster/`

---

## Arsitektur Sistem

```mermaid
flowchart LR
    A["GY-87 (MPU6050 + HMC5883L)\n50 Hz (±8g, ±500 dps)"] --> B["Ring Buffer ESP32-S3\nWindow 2.0s (100 sampel)\nOverlap 50%"]
    B --> C["sos_features.h\n38 Fitur Statistik & Roll/Pitch"]
    C --> D["sos_model.h\nTinyML Random Forest\n(3.08 KB Pure C++)"]
    D --> E{"P(SOS) >= 0.60\n& Cooldown 10s?"}
    E -- "Tidak" --> F["Status: NORMAL"]
    E -- "Ya" --> G["Aktifkan LED + Buzzer Lokal"]
    G --> H["Sensor Heartbeat (BPM)\nInertial Gating & Urgency"]
    H --> I["MQTT / Firebase RTDB\n(smart-sos-wistband)"]
    I --> J["Dashboard Monitoring\n& Notifikasi Caregiver"]
```

---

## Perintah Singkat (`npm run`)

Seluruh perintah panjang Python, Jupyter Notebook, Firebase CLI, dan GitHub sudah dibungkus rapi melalui **`package.json`** + **`scripts/run.mjs`** (Node.js) dan otomatis mengatur `OPENBLAS_NUM_THREADS=1` agar stabil di Windows.

### Setup Awal (Cukup Sekali)
```powershell
npm run setup
```
*(Membuat virtual environment `.venv` dengan `uv` dan memasang seluruh paket dari `requirements.txt`.)*

### Daftar Lengkap Perintah `npm`

| Perintah | Fungsi |
| :--- | :--- |
| `npm run data:synth` | Membuat dataset sintetis GY-87 (MPU6050 + HMC5883L) realistis (6 subjek, 1 SOS + 8 ADL) di `data/raw/` |
| **`npm run wifi:studio`** | **Membuka Web Studio Pengambilan Data Wi-Fi 50 Hz (anti-lag, 1 klik per gerakan, support laptop & HP)** |
| `npm run wifi:collect` | Rekam data GY-87 via Wi-Fi hotspot `SOS-Collector` lewat terminal (mode mentah atau berlabel ML) |
| `npm run wifi:plot` | Grafik realtime GY-87 via Wi-Fi hotspot `SOS-Collector` (Matplotlib) |
| **`npm run data:clean`** | **Cleaning & audit dataset mentah dengan `Polars` → `data/cleaned/` & `cleaning_report.csv`** |
| `npm run data:preprocess` | Cleaning data, *sliding window* (2s, overlap 50%), & ekstraksi 38 fitur → `data/processed/features.csv` |
| `npm run ai:train` | Benchmark 5 model (`GroupKFold`), hyperparameter tuning, optimasi threshold, & simpan 6 grafik PNG |
| `npm run ai:export` | Konversi model `.joblib` → C++ header zero-dependency `firmware_ai/sos_model.h` |
| `npm run ai:verify` | Uji parity 1:1 antara Python (`scikit-learn`) dan C++ (`g++`) pada 80 window mentah |
| **`npm run ai:all`** | **Jalankan seluruh pipeline AI sekaligus** (`preprocess` → `train` → `export` → `verify`) |
| `npm run notebook:run` | Eksekusi ulang `notebooks/01_sos_tinyml_experiment.ipynb` & render seluruh 9 grafik *inline* |
| `npm run firebase:test` | Simulasi inferensi gestur SOS (`bpm=124`) → kirim `CRITICAL` ke Firebase RTDB & baca balik |
| `npm run firebase:normal` | Simulasi aktivitas normal (`adl_walking`, `bpm=78`) → update status `NORMAL` di Firebase RTDB |
| `npm run firebase:read` | Membaca status perangkat terkini & 3 riwayat event SOS terakhir dari Firebase RTDB |
| `npm run firebase:stream` | **Streaming simulasi realtime** (kirim update tiap 2 detik + event SOS berkala ke Firebase RTDB) |
| `npm run firebase:deploy` | Deploy aturan validasi `database.rules.json` ke project `smart-sos-wistband` |
| `npm run git:push` | Buat repo GitHub / commit & push perubahan menggunakan `scripts/push_to_github.ps1` |

### Merekam Data Primer dari Gelang ESP32-S3 (Minggu 2–3)
Gunakan `--` untuk meneruskan argumen ke `collect_serial.py`:
```powershell
# Rekam 10 klip SOS (masing-masing 2.5 detik per tekan Enter)
npm run data:collect -- --port COM5 --subject S01 --activity sos_wrist_twist --mode clip --clips 10 --duration 2.5

# Rekam aktivitas normal (ADL) kontinu 30 detik
npm run data:collect -- --port COM5 --subject S01 --activity adl_walking --mode continuous --duration 30
```
Setelah data real terkumpul, ikuti langkah cleaning & training lewat terminal di bawah ini.

### Step-by-Step Cleaning Data (`uv` + `Polars`) & Training Lewat Terminal

> Panduan lengkap beserta flowchart dan penjelasan aturan validasi tersedia di **[`docs/panduan/cleaning.md`](docs/panduan/cleaning.md)**, sedangkan daftar software & script download lengkap ada di **[`docs/panduan/instalisasi.md`](docs/panduan/instalisasi.md)**.

```powershell
# 1. Install Polars ke .venv proyek menggunakan uv (cukup sekali)
uv pip install --python .venv\Scripts\python.exe polars

# 2. Pisahkan data sintetis lama agar model dilatih 100% dari rekaman asli
New-Item -ItemType Directory -Force -Path "data\synth_archive" | Out-Null
Move-Item -Path "data\raw\synth_*.csv" -Destination "data\synth_archive\" -ErrorAction SilentlyContinue

# 3. Jalankan script cleaning Polars (data/raw/ -> data/cleaned/ + outputs/reports/cleaning_report.csv)
npm run data:clean
# (Atau langsung: .\.venv\Scripts\python.exe -m src.clean_dataset)

# 4. Ekstraksi 38 fitur dari data bersih, lalu latih ulang, export sos_model.h, & verifikasi C++
.\.venv\Scripts\python.exe -m src.preprocess --raw-dir data/cleaned
npm run ai:train
npm run ai:export
npm run ai:verify
```

---

## Eksperimen Interaktif (`.ipynb`) & Galeri Evaluasi

Seluruh eksplorasi data dan evaluasi model tersedia secara interaktif di **[`notebooks/01_sos_tinyml_experiment.ipynb`](notebooks/01_sos_tinyml_experiment.ipynb)**. Notebook ini memanggil langsung modul di `src/` sehingga tidak ada duplikasi kode dan 100% sinkron dengan `firmware_ai/sos_model.h`.

### 8 Tahap di Dalam Notebook (9 Grafik *Inline*)
1. **Sinyal 6-Axis GY-87 (MPU6050 + HMC5883L):** Plot `ax, ay, az` & `gx, gy, gz` membandingkan `sos_wrist_twist` vs 3 *hard-negative* ADL (`adl_writing`, `adl_waving`, `adl_clapping`).
2. **Distribusi Fitur & PCA 2D:** Histogram 4 fitur kunci + peta *scatter plot* PCA 2D klaster SOS vs 8 ADL.
3. **Benchmark 5 Model ML Klasik:** Tabel metrik `GroupKFold`, Grouped Bar Chart, serta **ROC Curve (AUC)** & **Precision-Recall Curve (AP)**.
4. **Hyperparameter Tuning & TinyML Trade-off:** Kurva F1-Score vs estimasi ukuran Flash ESP32-S3 (KB) + **Kurva Optimasi Threshold**.
5. **Learning Curve:** Diagnostik *overfitting/underfitting* terhadap jumlah data training.
6. **Evaluasi Detail:** **Dual Confusion Matrix** (jumlah & %), **Recall SOS vs False Alarm per ADL**, dan **Top-15 Feature Importance**.
7. **Export TinyML & Parity Test:** Export `firmware_ai/sos_model.h` + uji kecocokan C++ via `g++`.
8. **Simulasi Heartbeat (BPM) & Payload MQTT:** Pengujian logika urgency `NORMAL` / `HIGH` / `CRITICAL`.

### Galeri Hasil Evaluasi (`outputs/reports/`)

<table>
  <tr>
    <td width="50%">
      <img src="outputs/reports/confusion_matrix.png" alt="Confusion Matrix" />
      <p align="center"><b>Dual Confusion Matrix (Count & %)</b></p>
    </td>
    <td width="50%">
      <img src="outputs/reports/roc_pr_curves.png" alt="ROC & PR Curves" />
      <p align="center"><b>ROC Curve (AUC) & Precision-Recall Curve</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="outputs/reports/tinyml_tradeoff.png" alt="TinyML Trade-off" />
      <p align="center"><b>TinyML Trade-off: F1-Score vs Ukuran Flash (KB)</b></p>
    </td>
    <td width="50%">
      <img src="outputs/reports/feature_importance.png" alt="Top-15 Feature Importance" />
      <p align="center"><b>Top-15 Fitur Paling Berpengaruh</b></p>
    </td>
  </tr>
</table>

---

## Integrasi Firebase Realtime Database

Project Firebase aktif sudah disiapkan dan tervalidasi skema melalui [`database.rules.json`](database.rules.json):

- **Project ID:** `smart-sos-wistband` (Spark Plan)
- **Region:** `asia-southeast1` (Singapore)
- **Database URL:** `https://smart-sos-wistband-default-rtdb.asia-southeast1.firebasedatabase.app`

### Struktur JSON Tervalidasi
```json
{
  "devices": {
    "wristband-01": {
      "status": "ONLINE",
      "owner_name": "Pengguna Prototipe 1",
      "last_seen_ms": 1795996419344,
      "battery_pct": 88,
      "bpm": 124,
      "bpm_valid": true,
      "roll_deg": 10.51,
      "pitch_deg": 9.68,
      "heading_deg": 23.33,
      "compass_dir": "Timur Laut",
      "sos_active": true,
      "urgency": "CRITICAL",
      "model_version": "rf_v1.0"
    }
  },
  "sos_events": {
    "wristband-01": {
      "-P7dicms6vf5iJDB_D5l": {
        "timestamp_ms": 1795996419344,
        "sos_detected": true,
        "gesture": "triple_wrist_twist",
        "confidence": 1.0,
        "urgency": "CRITICAL",
        "bpm": 124,
        "bpm_valid": true,
        "inference_ms": 19.04,
        "model_version": "rf_v1.0",
        "acknowledged": false
      }
    }
  }
}
```
Jalankan `npm run firebase:test` untuk langsung mengirim hasil inferensi TinyML ke Firebase, dan `npm run firebase:read` untuk membaca balik datanya.

---

## Panduan Integrasi Antardivisi

- **Divisi Engineer (Tyas, Kenji, dkk.):**
  - Salin 4 header *zero-dependency* di folder `firmware_ai/`: [`gy87_driver.h`](firmware_ai/gy87_driver.h) (driver I2C real MPU6050 + auto-detect HMC5883L/QMC5883L), [`heartbeat_driver.h`](firmware_ai/heartbeat_driver.h) (MAX30102 + *Inertial Gating*), [`sos_features.h`](firmware_ai/sos_features.h), dan [`sos_model.h`](firmware_ai/sos_model.h) ke project Arduino IDE / PlatformIO.
  - Gunakan [`firmware_ai/esp32_s3_data_collector.ino`](firmware_ai/esp32_s3_data_collector.ino) untuk sesi rekam data 50 Hz, dan [`firmware_ai/esp32_s3_sos_inference.ino`](firmware_ai/esp32_s3_sos_inference.ino) sebagai firmware produksi penuh (NTP WIB, LiPo ADC real, Wi-Fi non-blocking, Firebase HTTPS).
- **Divisi Fullstack (Alif, Dapin, Bob):**
  - Spesifikasi topik MQTT (`smart-sos/device/<id>/alert` & `/telemetry`), struktur payload JSON, serta node Firebase RTDB (`devices/` & `sos_events/`) terdokumentasi di [`docs/ai/05_kontrak_integrasi_engineer_dan_fullstack.md`](docs/ai/05_kontrak_integrasi_engineer_dan_fullstack.md).

---

## Dokumentasi PR Minggu 1 (Divisi AI)

| No | Dokumen | Isi Ringkas |
| :-: | :--- | :--- |
| 1 | [01 — Studi Literatur & Dataset Eksternal](docs/ai/01_studi_literatur_dan_dataset_eksternal.md) | Sintesis 7 klaster referensi ilmiah diselaraskan ke ESP32-S3 + GY-87 (MPU6050 + HMC5883L) & 5 dataset rujukan (WISDM, UCI HAR, SisFall, MobiAct, Opportunity) |
| 2 | [02 — Kandidat Gesture SOS & Keputusan](docs/ai/02_kandidat_gesture_sos_dan_keputusan.md) | Matriks perbandingan 4 kandidat gesture SOS & alasan mengunci **Triple Wrist Twist** |
| 3 | [03 — Rancangan Collecting & Spesifikasi Sensor](docs/ai/03_rancangan_collecting_dataset_dan_spesifikasi_sensor.md) | Setting GY-87 (MPU6050 + HMC5883L) (`50 Hz`, `±8g`, `±500 dps`), kuota per subjek, SOP lapangan, & pembagian tugas AI |
| 4 | [04 — Arsitektur TinyML & Metode Evaluasi](docs/ai/04_arsitektur_tinyml_dan_evaluasi_model.md) | Formula 38 fitur ringan, kandidat ML klasik, *rule-based urgency* BPM, & evaluasi `GroupKFold` |
| 5 | [05 — Kontrak Integrasi Engineer & Fullstack](docs/ai/05_kontrak_integrasi_engineer_dan_fullstack.md) | Kontrak format Serial CSV, API C++ `sos_predict_proba()`, dan payload JSON MQTT/Firebase |
| 6 | [06 — Sintesis Seluruh Literatur & Kesimpulan Pilihan Teknis](docs/ai/06_sintesis_literatur_dan_kesimpulan_pilihan_teknis.md) | Rangkuman 7 klaster (33 referensi) → justifikasi ilmiah pemilihan model Random Forest, 38 fitur, library, & Firebase |
| ★ | **[Panduan Presentasi & Q&A Sidang Dosen](docs/panduan/PANDUAN_PRESENTASI_DAN_QNA_DOSEN.md)** | **Justifikasi lengkap model, fitur, GY-87, gestur, Firebase, & bank 22 pertanyaan kritis/jebakan dosen** |
| ★ | **[Panduan SOS Data Studio (Wi-Fi & USB 50 Hz)](docs/panduan/PANDUAN_SOS_DATA_STUDIO_WIFI.md)** | **SOP lengkap pemakaian web pengambilan data anti-lag, kalibrasi 1x, 9 gerakan, & troubleshooting lab** |
| ★ | **[Panduan Upload Model ke ESP32-S3](docs/panduan/upload-tiny.md)** | **Langkah compile & upload `sos_model.h` + firmware ke ESP32-S3 SuperMini via Arduino IDE / CLI** |

---

## Referensi Ilmiah Utama

Proyek ini berlandaskan **37 referensi ilmiah tervalidasi**, terdiri dari **33 referensi inti** yang dipetakan dalam 7 klaster di [`docs/referensi/MASTER_LITERATUR_PROJECT_IOT_GELANG_SOS.md`](docs/referensi/MASTER_LITERATUR_PROJECT_IOT_GELANG_SOS.md) ditambah **4 studi empiris TinyML/ESP32/MPU6050 terbaru (2025–2026)** hasil penyaringan folder `docs/referensi/semua_pdf/` *(20 PDF lain di folder tersebut yang bertema NLP/LLM/RAG dan industri non-wearable sengaja dikecualikan agar ruang lingkup riset tetap fokus)*:

### A. 4 Referensi Baru Tervalidasi dari `docs/referensi/semua_pdf/` (2025–2026)

| No | Penulis & Tahun | Judul & Publikasi | Kontribusi Langsung untuk Proyek |
| :-: | :--- | :--- | :--- |
| 1 | **Gupta & Shivhare (2025)** | [*Embedded TinyML for Predictive Maintenance: Vibration Analysis on ESP32*](docs/referensi/semua_pdf/01_Gupta_2025_TinyML_ESP32_Vibration_Analysis.pdf) — *IJCMA*, Vol. 2(2), pp. 1–17 | Benchmark empiris pada ESP32: 1D-CNN butuh **172 KB Flash / 52 KB RAM / 13 ms** dan CNN-LSTM butuh **268 KB Flash / 84 KB RAM / 26 ms** — memvalidasi keunggulan ekstrem Random Forest kita (**21.62 KB**, ~8–12× lebih ringan). |
| 2 | **Gao et al. (2025)** | [*An edge-deployable TinyML approach enhanced by transfer learning*](docs/referensi/semua_pdf/02_Gao_2025_ESP32S3_TinyML_TransferLearning_Bearing.pdf) — *Science China Technological Sciences*, 68(12) | Benchmark langsung di **ESP32-S3**: Res-CNN-LSTM INT8 memakan **73 KB Flash, 74.2 KB RAM, 44.9 ms, 119 mA** (88.28% acc). Memvalidasi ESP32-S3 sebagai MCU TinyML sekaligus membuktikan model pohon jauh lebih hemat daya untuk gelang. |
| 3 | **Mohan et al. (2026)** | [*AI-Based Fault Detection Using FFT-Based Vibration Analysis and Edge AI*](docs/referensi/semua_pdf/05_Mohan_2026_EdgeAI_FFT_Multisensor_EV_Motors.pdf) — *ICIPAI 2026 (AISR 211)* | Menggunakan kombinasi hardware **identik: MPU6050 + ESP32-S3** dengan fitur magnitudo vektor `sqrt(ax²+ay²+az²)` & RMS untuk inferensi Edge AI mandiri tanpa cloud (MLP 20–30 KB). |
| 4 | **Okoro et al. (2026)** | [*TinyML-Optimised Multimodal LSTM for Unsupervised Anomaly Detection in Smart Home IoT*](docs/referensi/semua_pdf/TinyML-Optimised%20Multimodal%20Lstm%20for%20Unsupervised%20Anomaly%20Detection%20in%20Smart%20Home%20IoT%20Systems.pdf) — *FUDMA Journal of Sciences*, 10(20), pp. 145–156 | Menunjukkan risiko LSTM unsupervised pada IoT: model 196 KB terlalu berat untuk MCU (butuh Raspberry Pi 4) dan menghasilkan **Precision hanya 8.79% (3.994 false positives)** — menguatkan keputusan kita memakai **supervised Random Forest + optimasi threshold PR-Curve**. |

### B. Rangkuman 7 Klaster Referensi Inti (`MASTER_LITERATUR_PROJECT_IOT_GELANG_SOS.md`)

- **Klaster 1 — TinyML & Edge Wearable:** Ali & Akhtar (2026), Saha et al. (2022), Ray (2022), Warden & Situnayake (2019), David et al. (2021) — *justifikasi model ringan berbasis pohon & inferensi on-device*.
- **Klaster 2 — Sistem Darurat / SOS & IoT Wearable:** Sangeetha et al. (2023), Akram et al. (2019), Bhardwaj et al. (2022) — *arsitektur gelang panik, aktuator lokal, & integrasi cloud/notifikasi*.
- **Klaster 3 & 4 — HAR Pergelangan Tangan & Benchmark Dataset:** Anguita et al. (2013 — UCI HAR), Weiss et al. (2019 — WISDM), Sucerquia et al. (2017 — SisFall), Chatzaki et al. (2016 — MobiAct), Casilari et al. (2017), Roggen et al. (2010 — Opportunity) — *dasar 50 Hz, sliding window 2.0s overlap 50%, fitur statistik, & evaluasi `GroupKFold`*.
- **Klaster 5 — Sensor PPG & Motion Artifact:** Salehizadeh et al. (2016), Tamura (2019) — *dasar pemisahan BPM sebagai verifikasi sekunder + Inertial Gating*.
- **Klaster 6 & 7 — ESP32, GY-87/MPU6050, MQTT, & Firebase RTDB:** Maier et al. (2017), Kurniawan (2019), OASIS MQTT 3.1.1/5.0, Dokumentasi Resmi Espressif ESP32-S3 & Firebase Realtime Database.

---

## Struktur Direktori

```text
iot-last/
├── README.md                                       # Halaman utama, ringkasan metrik, & peta dokumentasi
├── assets/
│   └── logo.png                                    # Logo utama bersudut melengkung
├── docs/
│   ├── Laporan_HelpBand_Kelompok2.docx             # Laporan UAS terbaru (pinout, Touch, Smart Alarm, OTA, Web)
│   ├── README.md                                   # Indeks dokumentasi proyek
│   ├── ai/                                         # 6 dokumen desain & arsitektur AI
│   ├── panduan/                                    # Panduan instalasi, studio data, cleaning, model, upload ESP32, & Q&A
│   ├── eksperimen/                                 # Laporan iterasi-1.md, iterasi-2.md, & iterasi-3.md
│   └── referensi/                                  # Semua literatur (MASTER_LITERATUR, semua_pdf/, klaster/, metadata)
├── notebooks/
│   └── 01_sos_tinyml_experiment.ipynb              # Notebook eksperimen interaktif (9 grafik inline)
├── scripts/
│   ├── run.mjs                                     # Node.js runner untuk seluruh perintah `npm run`
│   └── push_to_github.ps1                          # Otomatisasi buat repo & push ke GitHub
├── src/
│   ├── config.py                                   # Konfigurasi tunggal (50Hz, window, 38 fitur, BPM rules)
│   ├── features.py                                 # Ekstraksi 38 fitur IMU (1:1 parity dengan C++)
│   ├── collect_serial.py                           # Serial CSV data collector untuk ESP32-S3
│   ├── generate_synthetic_data.py                  # Generator dataset sintetis GY-87 (MPU6050 + HMC5883L) + hard-negative
│   ├── clean_dataset.py                            # Cleaning & audit dataset IMU berbasis Polars -> data/cleaned/
│   ├── preprocess.py                               # Cleaning, sliding window, & ekstraksi features.csv
│   ├── train_benchmark.py                          # Benchmark, tuning, threshold optimization, & 6 grafik
│   ├── export_tinyml.py                            # Konversi Random Forest -> firmware_ai/sos_model.h
│   ├── verify_cpp_parity.py                        # Verifikasi parity 1:1 Python vs C++ (g++)
│   └── firebase_bridge.py                          # Bridge & tester kirim/baca data ke Firebase RTDB
├── firmware_ai/
│   ├── gy87_driver.h                               # Driver I2C murni MPU6050 + auto-detect HMC5883L/QMC5883L
│   ├── heartbeat_driver.h                          # Driver I2C MAX30102 + Inertial Gating (anti motion artifact)
│   ├── sos_features.h                              # Ekstraksi 38 fitur C++ zero-dependency
│   ├── sos_model.h                                 # Model Random Forest terkompilasi (3.08 KB)
│   ├── esp32_s3_data_collector.ino                 # Firmware collecting 50 Hz (14 kolom GY-87)
│   └── esp32_s3_sos_inference.ino                  # Firmware produksi TinyML + BPM + NTP + LiPo ADC + Firebase
├── outputs/
│   ├── models/                                     # random_forest_tiny.joblib + training_metadata.json
│   └── reports/                                    # CSV, JSON, & 6 grafik evaluasi PNG
├── package.json                                    # Daftar perintah singkat `npm run`
├── requirements.txt                                # Dependensi Python
├── firebase.json & .firebaserc                     # Konfigurasi Firebase CLI (`smart-sos-wistband`)
└── database.rules.json                             # Rules validasi skema Firebase RTDB
```

---

## Tim Proyek (Kelompok 2)

- **Project Manager (PM):** Yasir
- **Divisi AI:** Burhan *(Koordinator)*, Rasya, Harun
- **Divisi Engineer:** Tyas & Kenji *(Koordinator)*, Zulfa, Nelah, Bayu, Diki, Faiz
- **Divisi Fullstack:** Alif *(Koordinator)*, Dapin, Bob
