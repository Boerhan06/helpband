<div align="center">

<img src="assets/logo.png" alt="HelpBand Logo" width="128" />

# HelpBand

**Gelang pintar tanpa layar yang mengenali gestur darurat *Triple Wrist Twist* langsung di ESP32-S3.**

<p>
  <img src="https://img.shields.io/badge/MCU-ESP32--S3%20SuperMini-E7352C?style=flat-square&logo=espressif&logoColor=white" alt="ESP32-S3" />
  <img src="https://img.shields.io/badge/IMU-GY--87%2050Hz-2563EB?style=flat-square" alt="GY-87 50Hz" />
  <img src="https://img.shields.io/badge/TinyML-Random%20Forest%2021.62KB-16A34A?style=flat-square&logo=scikitlearn&logoColor=white" alt="TinyML" />
  <img src="https://img.shields.io/badge/Cloud-Firebase%20RTDB-FFCA28?style=flat-square&logo=firebase&logoColor=black" alt="Firebase RTDB" />
  <img src="https://img.shields.io/badge/Web-React%2019%20%2B%20Vite%208-0EA5E9?style=flat-square&logo=react&logoColor=white" alt="React 19 + Vite 8" />
  <img src="https://img.shields.io/badge/PWA-Enabled-5A0FC8?style=flat-square&logo=pwa&logoColor=white" alt="PWA" />
</p>

[Quick Start](#quick-start) ·
[Arsitektur](#arsitektur) ·
[Performa Model](#performa-model) ·
[Perintah CLI](#perintah-cli) ·
[Dokumentasi](docs/README.md) ·
[Dashboard Web](dashboard/README.md)


</div>

---

Saat panik atau terjatuh, korban sering tidak sempat meraih ponsel atau menekan tombol kecil. **HelpBand** mendeteksi gerakan memuntir pergelangan tangan tiga kali cepat (*Triple Wrist Twist*) langsung di mikrokontroler **ESP32-S3 SuperMini**—tanpa internet saat inferensi.

Begitu gestur terdeteksi, gelang memberi jeda *Pre-Alarm* 5 detik (bisa dibatalkan lewat sensor sentuh TTP223), mengecek detak jantung MAX30102 untuk menentukan tingkat urgensi, lalu mengirim peringatan ke **Firebase Realtime Database** agar langsung muncul di dashboard pendamping.

---

## Performa Model

Diuji menggunakan `GroupKFold` pada **11 subjek asli (`S01`–`S11`)**, total `306` berkas bersih (`2.826` *window* berdurasi 2 detik @ 50 Hz, rasio Normal vs SOS `12,14 : 1`).

| Metrik | Hasil | Catatan |
| :--- | :---: | :--- |
| **Model Terpilih** | `RandomForest_Tiny` | `10` pohon, `max_depth=6`, 38 fitur domain waktu |
| **Threshold** | `0,523` | Dioptimasi dari kurva *Precision-Recall* |
| **CV F1-Score** | `0,9297` | Naik jadi `0,9343` dengan *2-Window Smoothing* |
| **Recall SOS** | `95,35%` | Konsisten di seluruh lipatan subjek baru |
| **False Alarm Rate** | `0,80%` → **`0,15%`** | `0%` salah alarm saat jalan, diam, mengetik, dan tepuk tangan |
| **Ukuran Header C++** | `21,62 KB` | `firmware_ai/sos_model.h` (murni C++, tanpa library ML) |
| **Latensi Inferensi** | `1,73 ms` | Dijalankan lokal di ESP32-S3 (`80 MHz`) |
| **Parity Python vs C++** | `100%` (`80/80`) | Selisih probabilitas maksimum `0,0000001` |

---

## Arsitektur

```mermaid
flowchart LR
    A["GY-87 (50 Hz)\nMPU6050 + Mag"] --> B["Window 2,0 dtk\n100 Sampel · Overlap 50%"]
    B --> C["sos_features.h\n38 Fitur IMU"]
    C --> D["sos_model.h\nRandom Forest 21,62 KB"]
    D --> E{"P(SOS) >= 0,523\n(2-Window Smooth)"}
    E -- Tidak --> F["NORMAL"]
    E -- Ya --> G["Pre-Alarm 5 dtk\nBuzzer & Getar\n(Tap 2x TTP223 = Batal)"]
    G --> H["MAX30102 BPM\nInertial Gating"]
    H --> I["Firebase RTDB\nsmart-sos-wistband"]
    I --> J["Dashboard Caregiver\n(dashboard)"]
```

---

## Fitur Utama

- **Deteksi Gestur SOS On-Device (TinyML):** Mengenali gerakan *Triple Wrist Twist* secara lokal di ESP32-S3 tanpa koneksi internet dengan latensi `1,73 ms`.
- **Pre-Alarm & Pembatalan Sentuh:** Jeda 5 detik disertai buzzer dan getaran sebelum sinyal dikirim; dapat dibatalkan dengan sentuhan 2x pada sensor TTP223.
- **Verifikasi Biometrik & Inertial Gating:** Membaca detak jantung (MAX30102) dan pola gerakan untuk mengurangi alarm palsu saat aktivitas normal.
- **Dashboard Caregiver Real-Time (PWA):** Aplikasi web (`dashboard/`) berbasis React 19 & Firebase RTDB untuk memantau status gelang, riwayat insiden SOS, grafik telemetri, dan notifikasi instan.
- **Web Studio Perekam Data 50 Hz:** Antarmuka lokal (`src/web_studio/`) untuk merekam data sensor IMU via USB Serial maupun Wi-Fi secara real-time.
- **OTA & USB Firmware Uploader:** Dukungan pembaruan firmware ESP32-S3 melalui USB (`npm run uu`) maupun Wi-Fi OTA (`npm run uw`).
- **HelpBand Signal Match:** Game interaktif (`src/booth_game/`) untuk demonstrasi dan kalibrasi pengenalan gestur.

---

## Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Hardware & Firmware** | ESP32-S3 SuperMini, IMU GY-87 (MPU6050 + Magnetometer), MAX30102 (BPM), TTP223 (Touch), C++ (`sos_model.h` & `sos_features.h`) |
| **AI & Data Pipeline** | Python 3.10+, `uv`, `scikit-learn` (Random Forest), `numpy`, `pandas`, `polars`, `scipy`, `matplotlib`, `joblib`, `pyserial`, Jupyter Notebook |
| **Dashboard Web (`dashboard/`)** | React 19, Vite 8, Tailwind CSS v4, Radix UI, Lucide React, Recharts, TanStack React Table, `cmdk`, `sonner`, `vite-plugin-pwa` |
| **Cloud & Backend** | Firebase Realtime Database (RTDB), Firebase SDK v13, `database.rules.json` |
| **Tooling & Automation** | Node.js 20+, `npm` scripts (`scripts/run.mjs`), `oxlint`, `g++` (verifikasi parity C++ vs Python) |

---

## Quick Start

Butuh **Node.js 20+**, **Python 3.10+**, dan **`uv`**. Seluruh perintah panjang sudah dibungkus di `package.json`.

```powershell
# 1. Buat .venv dan install semua dependensi Python (cukup sekali)
npm run setup

# 2. Jalankan pipeline AI lengkap (preprocess -> train -> export C++ -> parity check)
npm run ai:all

# 3. Jalankan dashboard caregiver (http://localhost:5173)
npm run web:install
npm run web
```

Untuk mencoba game interaktif pameran (*HelpBand Signal Match*) di laptop booth:

```powershell
npm run game:booth
```

---

## Perintah CLI

### Data & Pipeline AI
| Perintah | Fungsi |
| :--- | :--- |
| `npm run wifi:studio` | Buka Web Studio pengambilan data 50 Hz (USB & Wi-Fi) |
| `npm run data:clean` | Bersihkan & audit CSV mentah via Polars (`data/cleaned/`) |
| `npm run data:preprocess` | Segmentasi *sliding window* & ekstraksi 38 fitur (`features.csv`) |
| `npm run ai:train` | Benchmark 5 model (`GroupKFold`), tuning, dan simpan grafik |
| `npm run ai:export` | Export model terbaik ke `firmware_ai/sos_model.h` |
| `npm run ai:verify` | Uji kecocokan 1:1 Python vs C++ (`g++`) |
| `npm run ai:all` | Jalankan `preprocess` → `train` → `export` → `verify` |
| `npm run notebook:run` | Eksekusi ulang `notebooks/01_sos_tinyml_experiment.ipynb` |

### Firmware, Firebase & Booth
| Perintah | Fungsi |
| :--- | :--- |
| `npm run uu` / `npm run uw` | Upload firmware ke ESP32-S3 via USB / Wi-Fi OTA |
| `npm run firebase:test` | Kirim simulasi event SOS (`CRITICAL`) ke Firebase RTDB |
| `npm run firebase:read` | Baca status gelang & 3 event SOS terakhir dari Firebase |
| `npm run firebase:stream` | Simulasi streaming status tiap 2 detik ke Firebase |
| `npm run web` | Jalankan dashboard web caregiver (`dashboard`) |
| `npm run game:booth` | Jalankan game pameran *Signal Match* (`http://localhost:8765`) |

---

## Galeri Evaluasi

<table>
  <tr>
    <td width="50%">
      <img src="outputs/reports/confusion_matrix.png" alt="Confusion Matrix" />
      <p align="center"><b>Dual Confusion Matrix (Jumlah & %)</b></p>
    </td>
    <td width="50%">
      <img src="outputs/reports/roc_pr_curves.png" alt="ROC & PR Curves" />
      <p align="center"><b>Kurva ROC (AUC) & Precision-Recall</b></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="outputs/reports/tinyml_tradeoff.png" alt="TinyML Trade-off" />
      <p align="center"><b>TinyML Trade-off: F1-Score vs Ukuran Flash</b></p>
    </td>
    <td width="50%">
      <img src="outputs/reports/feature_importance.png" alt="Top-15 Feature Importance" />
      <p align="center"><b>Top-15 Fitur Paling Berpengaruh</b></p>
    </td>
  </tr>
</table>

---

## Struktur Proyek

```text
iot-last/
├── firmware_ai/
│   ├── esp32_s3_sos_all_in_one/   # Firmware produksi all-in-one (TinyML + BPM + Touch + Firebase + OTA)
│   ├── gy87_driver.h              # Driver I2C MPU6050 + HMC5883L/QMC5883L
│   ├── heartbeat_driver.h         # Driver MAX30102 + Inertial Gating
│   ├── sos_features.h             # Ekstraksi 38 fitur C++ (parity 1:1 dengan Python)
│   └── sos_model.h                # Model Random Forest terkompilasi (21,62 KB)
├── src/
│   ├── clean_dataset.py           # Audit & pembersihan CSV berbasis Polars
│   ├── preprocess.py              # Sliding window & ekstraksi 38 fitur
│   ├── train_benchmark.py         # Benchmark 5 model, tuning, & ekspor grafik
│   ├── export_tinyml.py           # Generator header C++ sos_model.h
│   ├── verify_cpp_parity.py       # Verifikasi parity Python vs C++ (g++)
│   ├── wifi_studio.py             # Web Studio perekam data 50 Hz
│   └── booth_game/                # Game pameran HelpBand Signal Match
├── dashboard/                     # Dashboard caregiver (React + Vite + Tailwind + Firebase)
├── notebooks/                     # Notebook eksperimen lengkap (01_sos_tinyml_experiment.ipynb)
├── docs/                          # Dokumentasi teknis, diagram arsitektur, panduan, & literatur
├── outputs/                       # Model terlatih (.joblib) & grafik evaluasi (.png)
├── scripts/                       # Runner npm, OTA/USB uploader, & skrip publish game
└── database.rules.json            # Aturan validasi skema Firebase RTDB
```

---

## Tim Pengembang

- **Project Manager:** Yasir
- **AI & TinyML:** Burhan *(Koord.)*, Rasya, Harun
- **Hardware & Firmware:** Tyas & Kenji *(Koord.)*, Zulfa, Nelah, Bayu, Diki, Faiz
- **Fullstack Dashboard:** Alif *(Koord.)*, Dapin, Bob
