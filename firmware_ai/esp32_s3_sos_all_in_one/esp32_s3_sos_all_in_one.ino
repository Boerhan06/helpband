/*
 * Smart SOS Gesture Wristband — Firmware Rill ESP32-S3 SuperMini + GY-87 + Heartbeat + Firebase
 *
 * 100% Zero External Library (hanya library bawaan core ESP32 Arduino):
 *  - GY-87 (MPU6050 ±8g/±500dps + auto-detect HMC5883L/QMC5883L) -> `gy87_driver.h`
 *  - Heartbeat (auto-detect MAX30102 I2C / PulseSensor ADC + Inertial Gating) -> `heartbeat_driver.h`
 *  - TinyML 38 Fitur + Random Forest (3.08 KB Pure C++) -> `sos_features.h`, `sos_model.h`
 *  - Baterai LiPo rill via ADC (`analogReadMilliVolts`)
 *  - Unix Epoch Timestamp rill via NTP (`configTime`)
 *  - Cloud Sync rill via Wi-Fi + HTTPClient ke Firebase RTDB `smart-sos-wistband`
 *
 * Cara pakai di Arduino IDE:
 *  1. Taruh 5 file dalam 1 folder: `.ino` ini + `gy87_driver.h` + `heartbeat_driver.h` + `sos_features.h` + `sos_model.h`
 *  2. Pilih Board: ESP32S3 Dev Module | Aktifkan `Tools -> USB CDC On Boot: Enabled`
 *  3. Isi WIFI_SSID & WIFI_PASS di bawah, lalu sesuaikan nomor pin sesuai skematik Engineer.
 */

#include <Arduino.h>
#include <Wire.h>
#include <math.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoOTA.h>
#include <time.h>


// ============================================================================
// 1. DRIVER SENSOR GY-87 (MPU6050 + HMC5883L/QMC5883L)
// ============================================================================
/*
 * Smart SOS Gesture Wristband — Driver GY-87 Zero External Library (Pure Wire.h)
 * Modul GY-87 berisi:
 *   - MPU6050 (0x68): 3-axis Accelerometer (±8g) + 3-axis Gyroscope (±500 deg/s)
 *   - Magnetometer via I2C Bypass: otomatis deteksi HMC5883L (0x1E) atau QMC5883L (0x0D)
 *
 * Kompatibel penuh dengan ESP32-S3 SuperMini (Arduino IDE & PlatformIO).
 * Catatan Arduino IDE: aktifkan `Tools -> USB CDC On Boot: Enabled` untuk Serial USB.
 */



struct GY87Sample {
  float ax, ay, az;      // g
  float acc_mag;         // g
  float gx, gy, gz;      // deg/s
  float roll, pitch;     // deg
  float mx, my, mz;      // uT
  float heading;         // deg (0..360)
};

class GY87Driver {
 public:
  static constexpr uint8_t ADDR_MPU6050  = 0x68;
  static constexpr uint8_t ADDR_HMC5883L = 0x1E;
  static constexpr uint8_t ADDR_QMC5883L = 0x0D;

  // Skala MPU6050: Accel ±8g (4096 LSB/g), Gyro ±500 dps (65.5 LSB/(deg/s))
  static constexpr float ACCEL_SENS = 4096.0f;
  static constexpr float GYRO_SENS  = 65.5f;

  bool begin(int sda_pin, int scl_pin, uint32_t i2c_freq = 400000) {
    Wire.begin(sda_pin, scl_pin);
    Wire.setClock(i2c_freq);
    delay(50);

    // 1. Cek MPU6050
    if (!_probe(ADDR_MPU6050)) {
      return false;
    }

    // Wake up MPU6050 (PWR_MGMT_1 = 0x00)
    _writeReg(ADDR_MPU6050, 0x6B, 0x00);
    delay(20);
    // DLPF ~21 Hz (CONFIG = 0x04) untuk redam noise vibrasi tinggi
    _writeReg(ADDR_MPU6050, 0x1A, 0x04);
    // Gyro ±500 deg/s (GYRO_CONFIG = 0x08)
    _writeReg(ADDR_MPU6050, 0x1B, 0x08);
    // Accel ±8g (ACCEL_CONFIG = 0x10)
    _writeReg(ADDR_MPU6050, 0x1C, 0x10);

    // Aktifkan I2C Master Bypass agar Magnetometer di GY-87 langsung terlihat di bus I2C
    _writeReg(ADDR_MPU6050, 0x6A, 0x00);  // USER_CTRL: disable I2C master
    _writeReg(ADDR_MPU6050, 0x37, 0x02);  // INT_PIN_CFG: BYPASS_EN = 1
    delay(10);

    // 2. Auto-detect Magnetometer (HMC5883L asli atau QMC5883L)
    if (_probe(ADDR_HMC5883L)) {
      mag_type_ = MAG_HMC5883L;
      _writeReg(ADDR_HMC5883L, 0x00, 0x70);  // 8-average, 15 Hz, normal
      _writeReg(ADDR_HMC5883L, 0x01, 0x20);  // Gain = 1.3 Ga (1090 LSB/G)
      _writeReg(ADDR_HMC5883L, 0x02, 0x00);  // Continuous measurement mode
    } else if (_probe(ADDR_QMC5883L)) {
      mag_type_ = MAG_QMC5883L;
      _writeReg(ADDR_QMC5883L, 0x0B, 0x01);  // SET/RESET period
      _writeReg(ADDR_QMC5883L, 0x09, 0x1D);  // OSR=512, RNG=8G, ODR=200Hz, Continuous
    } else {
      mag_type_ = MAG_NONE;
    }
    return true;
  }

  bool read(GY87Sample& out) {
    // Baca 14 byte sekaligus dari MPU6050 (ACCEL_XOUT_H = 0x3B)
    Wire.beginTransmission(ADDR_MPU6050);
    Wire.write(0x3B);
    if (Wire.endTransmission(false) != 0) return false;
    if (Wire.requestFrom(ADDR_MPU6050, (uint8_t)14) != 14) return false;

    int16_t raw_ax = (Wire.read() << 8) | Wire.read();
    int16_t raw_ay = (Wire.read() << 8) | Wire.read();
    int16_t raw_az = (Wire.read() << 8) | Wire.read();
    Wire.read(); Wire.read();  // skip temperature
    int16_t raw_gx = (Wire.read() << 8) | Wire.read();
    int16_t raw_gy = (Wire.read() << 8) | Wire.read();
    int16_t raw_gz = (Wire.read() << 8) | Wire.read();

    out.ax = (float)raw_ax / ACCEL_SENS;
    out.ay = (float)raw_ay / ACCEL_SENS;
    out.az = (float)raw_az / ACCEL_SENS;
    out.acc_mag = sqrtf(out.ax * out.ax + out.ay * out.ay + out.az * out.az);

    out.gx = (float)raw_gx / GYRO_SENS;
    out.gy = (float)raw_gy / GYRO_SENS;
    out.gz = (float)raw_gz / GYRO_SENS;

    const float rad2deg = 57.2957795f;
    out.roll  = atan2f(out.ay, out.az) * rad2deg;
    out.pitch = atan2f(-out.ax, sqrtf(out.ay * out.ay + out.az * out.az)) * rad2deg;

    // Baca Magnetometer (opsional untuk konteks heading kompas)
    out.mx = 0.0f; out.my = 0.0f; out.mz = 0.0f; out.heading = 0.0f;
    if (mag_type_ == MAG_HMC5883L) {
      Wire.beginTransmission(ADDR_HMC5883L);
      Wire.write(0x03);
      if (Wire.endTransmission(false) == 0 && Wire.requestFrom(ADDR_HMC5883L, (uint8_t)6) == 6) {
        int16_t rx = (Wire.read() << 8) | Wire.read();
        int16_t rz = (Wire.read() << 8) | Wire.read();  // HMC urutan X, Z, Y
        int16_t ry = (Wire.read() << 8) | Wire.read();
        // 1090 LSB/Gauss, 1 Gauss = 100 uT -> factor 100/1090
        out.mx = rx * (100.0f / 1090.0f);
        out.my = ry * (100.0f / 1090.0f);
        out.mz = rz * (100.0f / 1090.0f);
        float h = atan2f(out.my, out.mx) * rad2deg;
        if (h < 0.0f) h += 360.0f;
        out.heading = h;
      }
    } else if (mag_type_ == MAG_QMC5883L) {
      Wire.beginTransmission(ADDR_QMC5883L);
      Wire.write(0x00);
      if (Wire.endTransmission(false) == 0 && Wire.requestFrom(ADDR_QMC5883L, (uint8_t)6) == 6) {
        int16_t rx = Wire.read() | (Wire.read() << 8);  // QMC little-endian X, Y, Z
        int16_t ry = Wire.read() | (Wire.read() << 8);
        int16_t rz = Wire.read() | (Wire.read() << 8);
        // 3000 LSB/Gauss (RNG=8G), 1 Gauss = 100 uT
        out.mx = rx * (100.0f / 3000.0f);
        out.my = ry * (100.0f / 3000.0f);
        out.mz = rz * (100.0f / 3000.0f);
        float h = atan2f(out.my, out.mx) * rad2deg;
        if (h < 0.0f) h += 360.0f;
        out.heading = h;
      }
    }
    return true;
  }

  const char* magnetometerName() const {
    if (mag_type_ == MAG_HMC5883L) return "HMC5883L (0x1E)";
    if (mag_type_ == MAG_QMC5883L) return "QMC5883L (0x0D)";
    return "NONE";
  }

 private:
  enum MagType { MAG_NONE, MAG_HMC5883L, MAG_QMC5883L };
  MagType mag_type_ = MAG_NONE;

  bool _probe(uint8_t addr) {
    Wire.beginTransmission(addr);
    return (Wire.endTransmission() == 0);
  }

  void _writeReg(uint8_t addr, uint8_t reg, uint8_t val) {
    Wire.beginTransmission(addr);
    Wire.write(reg);
    Wire.write(val);
    Wire.endTransmission();
  }
};


// ============================================================================
// 2. DRIVER SENSOR HEARTBEAT (MAX30102 / PULSESENSOR + INERTIAL GATING)
// ============================================================================
/*
 * Smart SOS Gesture Wristband — Driver Sensor Heartbeat Rill (Zero External Library)
 * Mendukung:
 *   1. MAX30102 (I2C 0x57) — Pure Wire.h (baca IR FIFO, deteksi jari/kulit, hitung BPM)
 *   2. Opsional PulseSensor Analog (ADC) jika MAX30102 tidak terpasang
 *
 * Menerapkan Inertial Gating (IRJMETS 2026; Shukla 2026):
 *   Jika akselerasi pergelangan tangan > 1.5g (atau < 0.5g), sampel PPG ditandai
 *   motion-artifact agar BPM tidak loncat palsu saat tangan berputar/berayun.
 */



class HeartbeatDriver {
 public:
  static constexpr uint8_t ADDR_MAX30102 = 0x57;
  static constexpr uint32_t FINGER_IR_THRESHOLD = 50000;  // Ambang deteksi kulit/jari MAX30102
  static constexpr int MIN_VALID_BPM = 40;
  static constexpr int MAX_VALID_BPM = 210;

  bool begin(int analog_pin = -1) {
    analog_pin_ = analog_pin;

    // 1. Cek apakah MAX30102 terpasang pada bus I2C yang sama dengan GY-87
    Wire.beginTransmission(ADDR_MAX30102);
    if (Wire.endTransmission() == 0) {
      mode_ = MODE_MAX30102;
      _initMax30102();
      return true;
    }

    // 2. Fallback opsional ke PulseSensor analog jika pin diberikan (>= 0)
    if (analog_pin_ >= 0) {
      pinMode(analog_pin_, INPUT);
      mode_ = MODE_ANALOG;
      return true;
    }

    mode_ = MODE_NONE;
    return false;
  }

  /*
   * Panggil rutin di loop 50 Hz (setiap 20 ms) dengan `acc_mag` dari GY-87.
   */
  void update(float acc_mag, uint32_t now_ms) {
    if (mode_ == MODE_NONE) {
      bpm_valid_ = false;
      bpm_ = 0;
      return;
    }

    // Inertial Gating: jika tangan sedang bergerak keras, tunda validasi PPG
    bool motion_artifact = (acc_mag > 1.55f || acc_mag < 0.50f);
    if (motion_artifact) {
      last_motion_ms_ = now_ms;
      bpm_valid_ = false;
      return;
    }

    float raw_sig = 0.0f;
    if (mode_ == MODE_MAX30102) {
      uint32_t ir = _readMax30102IR();
      if (ir < FINGER_IR_THRESHOLD) {
        bpm_valid_ = false;
        bpm_ = 0;
        return;
      }
      raw_sig = (float)ir;
    } else {
      raw_sig = (float)analogRead(analog_pin_);
    }

    // DC removal + EMA smoothing sederhana untuk ekstraksi komponen AC denyut
    if (!filter_init_) {
      dc_avg_ = raw_sig;
      ac_prev_ = 0.0f;
      ac_curr_ = 0.0f;
      filter_init_ = true;
      return;
    }
    dc_avg_ = 0.95f * dc_avg_ + 0.05f * raw_sig;
    float ac = raw_sig - dc_avg_;
    float ac_smooth = 0.7f * ac_curr_ + 0.3f * ac;

    // Deteksi puncak (rising -> falling) dengan refractory period 300 ms (~200 BPM max)
    bool is_peak = (ac_curr_ > ac_prev_) && (ac_curr_ > ac_smooth) && (ac_curr_ > peak_thresh_);
    if (is_peak && (now_ms - last_beat_ms_) > 300) {
      if (last_beat_ms_ > 0) {
        uint32_t ibi_ms = now_ms - last_beat_ms_;
        int inst_bpm = (int)(60000UL / ibi_ms);
        if (inst_bpm >= MIN_VALID_BPM && inst_bpm <= MAX_VALID_BPM) {
          bpm_buf_[bpm_idx_] = inst_bpm;
          bpm_idx_ = (bpm_idx_ + 1) % 4;
          if (bpm_count_ < 4) bpm_count_++;

          int sum = 0;
          for (int i = 0; i < bpm_count_; ++i) sum += bpm_buf_[i];
          bpm_ = sum / bpm_count_;
          // Valid setelah minimal 2 detak stabil dan tangan diam >= 1.5 detik
          bpm_valid_ = (bpm_count_ >= 2) && ((now_ms - last_motion_ms_) >= 1500);
        }
      }
      last_beat_ms_ = now_ms;
      // Adaptasi threshold puncak
      peak_thresh_ = 0.6f * peak_thresh_ + 0.4f * (ac_curr_ * 0.45f);
      if (peak_thresh_ < 15.0f) peak_thresh_ = 15.0f;
    } else if ((now_ms - last_beat_ms_) > 3500) {
      // Timeout > 3.5 detik tanpa detak -> tandai tidak valid
      bpm_valid_ = false;
      peak_thresh_ *= 0.98f;
      if (peak_thresh_ < 10.0f) peak_thresh_ = 10.0f;
    }

    ac_prev_ = ac_curr_;
    ac_curr_ = ac_smooth;
  }

  int bpm() const { return bpm_; }
  bool isValid() const { return bpm_valid_; }

  const char* sensorName() const {
    if (mode_ == MODE_MAX30102) return "MAX30102 (I2C 0x57)";
    if (mode_ == MODE_ANALOG) return "PulseSensor (ADC)";
    return "NONE (belum terpasang)";
  }

 private:
  enum Mode { MODE_NONE, MODE_MAX30102, MODE_ANALOG };
  Mode mode_ = MODE_NONE;
  int analog_pin_ = -1;

  bool filter_init_ = false;
  float dc_avg_ = 0.0f;
  float ac_prev_ = 0.0f;
  float ac_curr_ = 0.0f;
  float peak_thresh_ = 30.0f;

  uint32_t last_beat_ms_ = 0;
  uint32_t last_motion_ms_ = 0;
  int bpm_buf_[4] = {0, 0, 0, 0};
  int bpm_idx_ = 0;
  int bpm_count_ = 0;
  int bpm_ = 0;
  bool bpm_valid_ = false;

  void _writeReg(uint8_t reg, uint8_t val) {
    Wire.beginTransmission(ADDR_MAX30102);
    Wire.write(reg);
    Wire.write(val);
    Wire.endTransmission();
  }

  void _initMax30102() {
    _writeReg(0x09, 0x40);  // Reset
    delay(50);
    _writeReg(0x08, 0x4F);  // FIFO config: sample avg=4, rollover=1
    _writeReg(0x09, 0x03);  // Mode: SpO2 (Red + IR)
    _writeReg(0x0A, 0x27);  // SpO2 config: 4096nA, 100Hz, 411us (18-bit)
    _writeReg(0x0C, 0x24);  // LED1 (Red) pulse amplitude ~7 mA
    _writeReg(0x0D, 0x24);  // LED2 (IR) pulse amplitude ~7 mA
    _writeReg(0x04, 0x00);  // Clear FIFO write ptr
    _writeReg(0x05, 0x00);  // Clear OVF counter
    _writeReg(0x06, 0x00);  // Clear FIFO read ptr
  }

  uint32_t _readMax30102IR() {
    // Baca 6 byte (3 byte Red + 3 byte IR) dari FIFO_DATA (0x07)
    Wire.beginTransmission(ADDR_MAX30102);
    Wire.write(0x07);
    if (Wire.endTransmission(false) != 0) return 0;
    if (Wire.requestFrom(ADDR_MAX30102, (uint8_t)6) != 6) return 0;

    Wire.read(); Wire.read(); Wire.read();  // skip Red
    uint32_t ir = ((uint32_t)Wire.read() << 16) |
                  ((uint32_t)Wire.read() << 8) |
                  ((uint32_t)Wire.read());
    return ir & 0x3FFFF;  // 18-bit
  }
};


// ============================================================================
// 3. EKSTRAKSI 38 FITUR TINYML (1:1 PARITY PYTHON)
// ============================================================================
/*
 * Smart SOS Gesture Wristband — TinyML Feature Extraction (C++ Zero-Dependency)
 * Target: ESP32-S3 SuperMini + GY-87 (MPU6050 6-axis IMU + HMC5883L Magnetometer)
 *
 * 1:1 identik dengan `src/features.py` (38 fitur statistik ringan: 6-axis IMU + Roll/Pitch).
 * Tidak memerlukan library eksternal selain <math.h> dan <stddef.h>.
 */



#define SOS_SAMPLING_RATE_HZ   50
#define SOS_WINDOW_SIZE        100
#define SOS_STEP_SIZE          50
#define SOS_NUM_FEATURES       38
#define SOS_BPM_HIGH_THRESHOLD 110
#define SOS_BPM_LOW_THRESHOLD  50

static inline void _sos_axis_basic_stats(
    const float* x,
    size_t n,
    float* out_mean,
    float* out_std,
    float* out_ptp
) {
    float sum = 0.0f;
    float min_v = x[0];
    float max_v = x[0];
    for (size_t i = 0; i < n; ++i) {
        float v = x[i];
        sum += v;
        if (v < min_v) min_v = v;
        if (v > max_v) max_v = v;
    }
    float mean = sum / (float)n;
    float var_sum = 0.0f;
    for (size_t i = 0; i < n; ++i) {
        float d = x[i] - mean;
        var_sum += d * d;
    }
    *out_mean = mean;
    *out_std = sqrtf(var_sum / (float)n);
    *out_ptp = max_v - min_v;
}

static inline void _sos_axis_gyro_stats(
    const float* x,
    size_t n,
    float* out_mean,
    float* out_std,
    float* out_ptp,
    float* out_rms,
    float* out_zcr
) {
    _sos_axis_basic_stats(x, n, out_mean, out_std, out_ptp);
    float sq_sum = 0.0f;
    int crossings = 0;
    for (size_t i = 0; i < n; ++i) {
        sq_sum += x[i] * x[i];
        if (i > 0 && (x[i - 1] * x[i]) < 0.0f) {
            crossings++;
        }
    }
    *out_rms = sqrtf(sq_sum / (float)n);
    *out_zcr = (n > 1) ? ((float)crossings / (float)(n - 1)) : 0.0f;
}

/*
 * Ekstrak 34 fitur dari buffer 6-axis IMU (ax, ay, az dalam g; gx, gy, gz dalam dps).
 * `out_features` harus memiliki panjang minimal SOS_NUM_FEATURES (34).
 */
static inline void sos_extract_features(
    const float* ax,
    const float* ay,
    const float* az,
    const float* gx,
    const float* gy,
    const float* gz,
    size_t n,
    float* out_features
) {
    size_t idx = 0;

    // 1. Accel per-axis (9 fitur)
    _sos_axis_basic_stats(ax, n, &out_features[idx], &out_features[idx + 1], &out_features[idx + 2]);
    idx += 3;
    _sos_axis_basic_stats(ay, n, &out_features[idx], &out_features[idx + 1], &out_features[idx + 2]);
    idx += 3;
    _sos_axis_basic_stats(az, n, &out_features[idx], &out_features[idx + 1], &out_features[idx + 2]);
    idx += 3;

    // 2. Gyro per-axis (15 fitur)
    _sos_axis_gyro_stats(
        gx, n,
        &out_features[idx], &out_features[idx + 1], &out_features[idx + 2],
        &out_features[idx + 3], &out_features[idx + 4]
    );
    idx += 5;
    _sos_axis_gyro_stats(
        gy, n,
        &out_features[idx], &out_features[idx + 1], &out_features[idx + 2],
        &out_features[idx + 3], &out_features[idx + 4]
    );
    idx += 5;
    _sos_axis_gyro_stats(
        gz, n,
        &out_features[idx], &out_features[idx + 1], &out_features[idx + 2],
        &out_features[idx + 3], &out_features[idx + 4]
    );
    idx += 5;

    // 3. Accel SVM (5 fitur) & 4. Gyro SVM (4 fitur)
    float acc_sum = 0.0f, acc_sq_sum = 0.0f;
    float acc_min = 1e9f, acc_max = -1e9f;
    float gyro_sum = 0.0f, gyro_sq_sum = 0.0f;
    float gyro_max = -1e9f;

    float acc_svm_buf[SOS_WINDOW_SIZE];
    float gyro_svm_buf[SOS_WINDOW_SIZE];

    for (size_t i = 0; i < n; ++i) {
        float a_mag = sqrtf(ax[i] * ax[i] + ay[i] * ay[i] + az[i] * az[i]);
        float g_mag = sqrtf(gx[i] * gx[i] + gy[i] * gy[i] + gz[i] * gz[i]);
        acc_svm_buf[i] = a_mag;
        gyro_svm_buf[i] = g_mag;

        acc_sum += a_mag;
        acc_sq_sum += a_mag * a_mag;
        if (a_mag < acc_min) acc_min = a_mag;
        if (a_mag > acc_max) acc_max = a_mag;

        gyro_sum += g_mag;
        gyro_sq_sum += g_mag * g_mag;
        if (g_mag > gyro_max) gyro_max = g_mag;
    }

    float acc_mean = acc_sum / (float)n;
    float gyro_mean = gyro_sum / (float)n;
    float acc_var_sum = 0.0f, gyro_var_sum = 0.0f;
    for (size_t i = 0; i < n; ++i) {
        float da = acc_svm_buf[i] - acc_mean;
        float dg = gyro_svm_buf[i] - gyro_mean;
        acc_var_sum += da * da;
        gyro_var_sum += dg * dg;
    }
    float acc_std = sqrtf(acc_var_sum / (float)n);
    float acc_rms = sqrtf(acc_sq_sum / (float)n);
    float gyro_std = sqrtf(gyro_var_sum / (float)n);
    float gyro_rms = sqrtf(gyro_sq_sum / (float)n);

    out_features[idx++] = acc_mean;
    out_features[idx++] = acc_std;
    out_features[idx++] = acc_max;
    out_features[idx++] = acc_min;
    out_features[idx++] = acc_rms;

    out_features[idx++] = gyro_mean;
    out_features[idx++] = gyro_std;
    out_features[idx++] = gyro_max;
    out_features[idx++] = gyro_rms;

    // 5. Energy ratio (1 fitur)
    out_features[idx++] = gyro_rms / (acc_std + 0.05f);

    // 6. Orientation Roll & Pitch dalam derajat dari GY-87 Accel (4 fitur)
    float roll_buf[SOS_WINDOW_SIZE];
    float pitch_buf[SOS_WINDOW_SIZE];
    const float rad2deg = 57.2957795f;
    for (size_t i = 0; i < n; ++i) {
        roll_buf[i] = atan2f(ay[i], az[i]) * rad2deg;
        pitch_buf[i] = atan2f(-ax[i], sqrtf(ay[i] * ay[i] + az[i] * az[i])) * rad2deg;
    }
    float dummy_mean = 0.0f;
    _sos_axis_basic_stats(roll_buf, n, &dummy_mean, &out_features[idx], &out_features[idx + 1]);
    idx += 2;
    _sos_axis_basic_stats(pitch_buf, n, &dummy_mean, &out_features[idx], &out_features[idx + 1]);
    idx += 2;
}

/*
 * Rule-based secondary verification berbasis Heartbeat (BPM).
 * Mengembalikan "NORMAL", "HIGH", atau "CRITICAL".
 */
static inline const char* sos_compute_urgency(bool sos_detected, int bpm, bool bpm_valid) {
    if (!sos_detected) {
        return "NORMAL";
    }
    if (bpm_valid && (bpm > SOS_BPM_HIGH_THRESHOLD || bpm < SOS_BPM_LOW_THRESHOLD)) {
        return "CRITICAL";
    }
    return "HIGH";
}

/* Konversi Heading (0-360 deg) dari Magnetometer GY-87 ke arah mata angin Indonesia. */
static inline const char* sos_heading_to_compass(float heading_deg) {
    static const char* DIRS[8] = {
        "Utara", "Timur Laut", "Timur", "Tenggara",
        "Selatan", "Barat Daya", "Barat", "Barat Laut"
    };
    float h = fmodf(heading_deg, 360.0f);
    if (h < 0.0f) h += 360.0f;
    int idx = ((int)((h + 22.5f) / 45.0f)) % 8;
    return DIRS[idx];
}


// ============================================================================
// 4. MODEL TINYML RANDOM FOREST ITERASI 2 (10 POHON, 330 NODE, THR=0.523)
// ============================================================================
/*
 * Smart SOS Gesture Wristband — Auto-Generated TinyML Model (Random Forest)
 * Generated at : 2026-12-06 01:23:22
 * Model Version: rf_v1.0
 * Trees        : 10 | Total Nodes: 330
 * Features     : 38 (harus cocok dengan sos_features.h)
 * Target       : ESP32-S3 SuperMini (Zero-Dependency Pure C++)
 */


#define SOS_MODEL_VERSION  "rf_v1.0"
#define SOS_NUM_TREES      10
#define SOS_PROB_THRESHOLD 0.5230f

static inline float _sos_tree_0(const float* f) {
    if (f[22] <= 55.04617f) {
        if (f[21] <= 195.82f) {
            if (f[31] <= 480.0251f) {
                if (f[37] <= 21.32882f) {
                    if (f[30] <= 29.22019f) {
                        return 0.0f;
                    } else {
                        if (f[16] <= 97.555f) {
                            return 0.0f;
                        } else {
                            return 0.8333333f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                if (f[17] <= 34.01505f) {
                    return 0.9375f;
                } else {
                    return 0.5714286f;
                }
            }
        } else {
            if (f[30] <= 152.1429f) {
                return 0.0f;
            } else {
                return 1.0f;
            }
        }
    } else {
        if (f[7] <= 0.4501308f) {
            if (f[32] <= 239.8651f) {
                if (f[28] <= 0.9729393f) {
                    if (f[12] <= 66.02306f) {
                        return 0.0f;
                    } else {
                        return 0.8f;
                    }
                } else {
                    if (f[35] <= 347.5331f) {
                        return 0.0f;
                    } else {
                        if (f[12] <= 106.2558f) {
                            return 0.0f;
                        } else {
                            return 0.6f;
                        }
                    }
                }
            } else {
                if (f[13] <= 0.1060606f) {
                    if (f[26] <= 1.546585f) {
                        return 0.0f;
                    } else {
                        if (f[31] <= 557.9142f) {
                            return 0.6904762f;
                        } else {
                            return 1.0f;
                        }
                    }
                } else {
                    if (f[0] <= -0.74023f) {
                        return 0.7142857f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[11] <= 744.035f) {
                return 0.0f;
            } else {
                if (f[13] <= 0.04545454f) {
                    return 0.9310345f;
                } else {
                    if (f[32] <= 260.7245f) {
                        return 0.9285714f;
                    } else {
                        if (f[7] <= 0.4799298f) {
                            return 0.9210526f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            }
        }
    }
}

static inline float _sos_tree_1(const float* f) {
    if (f[30] <= 152.527f) {
        if (f[26] <= 0.9774336f) {
            if (f[25] <= 0.009286737f) {
                return 0.0f;
            } else {
                return 0.8f;
            }
        } else {
            if (f[3] <= 0.631215f) {
                if (f[19] <= -50.45025f) {
                    return 0.5714286f;
                } else {
                    if (f[36] <= 2.219323f) {
                        if (f[36] <= 2.116706f) {
                            return 0.0f;
                        } else {
                            return 0.8333333f;
                        }
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[34] <= 36.78882f) {
                    if (f[33] <= 746.5354f) {
                        return 0.0f;
                    } else {
                        return 0.6363636f;
                    }
                } else {
                    return 0.9333333f;
                }
            }
        }
    } else {
        if (f[10] <= 207.5071f) {
            if (f[32] <= 236.047f) {
                return 0.9333333f;
            } else {
                return 0.0f;
            }
        } else {
            if (f[12] <= 369.79f) {
                if (f[34] <= 34.59174f) {
                    return 0.8181818f;
                } else {
                    if (f[23] <= 0.1565657f) {
                        if (f[30] <= 159.3657f) {
                            return 0.9333333f;
                        } else {
                            return 1.0f;
                        }
                    } else {
                        if (f[0] <= -0.459595f) {
                            return 0.9f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            } else {
                return 0.9230769f;
            }
        }
    }
}

static inline float _sos_tree_2(const float* f) {
    if (f[12] <= 187.3215f) {
        if (f[16] <= 542.405f) {
            if (f[28] <= 0.9440411f) {
                if (f[30] <= 26.23214f) {
                    return 0.0f;
                } else {
                    if (f[2] <= 0.477f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[10] <= 89.17729f) {
                    return 0.0f;
                } else {
                    if (f[20] <= 19.75023f) {
                        return 0.7777778f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[29] <= 146.2884f) {
                return 0.75f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[25] <= 0.1380996f) {
            return 0.0f;
        } else {
            if (f[13] <= 0.2222222f) {
                if (f[0] <= 0.839705f) {
                    if (f[12] <= 204.0963f) {
                        if (f[18] <= 0.07575757f) {
                            return 0.9130435f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        if (f[20] <= 66.97948f) {
                            return 0.9534884f;
                        } else {
                            return 0.9939289f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.0f;
            }
        }
    }
}

static inline float _sos_tree_3(const float* f) {
    if (f[12] <= 200.7635f) {
        if (f[33] <= 1073.668f) {
            if (f[7] <= 0.03215006f) {
                if (f[5] <= 0.42f) {
                    return 0.0f;
                } else {
                    return 0.8888889f;
                }
            } else {
                if (f[19] <= 50.47685f) {
                    if (f[31] <= 521.294f) {
                        return 0.0f;
                    } else {
                        if (f[20] <= 34.71885f) {
                            return 0.6f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 0.4285714f;
                }
            }
        } else {
            if (f[17] <= 44.63585f) {
                return 0.0f;
            } else {
                return 0.8125f;
            }
        }
    } else {
        if (f[10] <= 234.6575f) {
            if (f[0] <= 0.5695901f) {
                if (f[13] <= 0.1212121f) {
                    if (f[30] <= 153.9632f) {
                        return 0.7272727f;
                    } else {
                        return 1.0f;
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[23] <= 0.2373737f) {
                if (f[0] <= 0.8598599f) {
                    if (f[8] <= 1.285f) {
                        if (f[15] <= 40.64524f) {
                            return 1.0f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        if (f[30] <= 156.4297f) {
                            return 0.0f;
                        } else {
                            return 0.9992395f;
                        }
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.6666667f;
            }
        }
    }
}

static inline float _sos_tree_4(const float* f) {
    if (f[32] <= 217.731f) {
        if (f[30] <= 129.3797f) {
            if (f[28] <= 0.9440622f) {
                if (f[31] <= 151.4277f) {
                    return 0.0f;
                } else {
                    if (f[21] <= 141.455f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[10] <= 89.17729f) {
                    return 0.0f;
                } else {
                    if (f[34] <= 16.7259f) {
                        return 0.625f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[26] <= 1.584323f) {
                return 0.9565217f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[31] <= 480.3799f) {
            if (f[8] <= 1.686f) {
                return 0.0f;
            } else {
                return 0.6f;
            }
        } else {
            if (f[0] <= 0.8494699f) {
                if (f[10] <= 194.7265f) {
                    return 0.0f;
                } else {
                    if (f[8] <= 1.34f) {
                        if (f[23] <= 0.0959596f) {
                            return 0.9090909f;
                        } else {
                            return 0.2857143f;
                        }
                    } else {
                        if (f[13] <= 0.04545454f) {
                            return 0.9375f;
                        } else {
                            return 0.9938128f;
                        }
                    }
                }
            } else {
                return 0.0f;
            }
        }
    }
}

static inline float _sos_tree_5(const float* f) {
    if (f[11] <= 784.075f) {
        if (f[31] <= 508.5496f) {
            if (f[0] <= -0.274185f) {
                if (f[33] <= 865.1121f) {
                    if (f[36] <= 2.22076f) {
                        if (f[23] <= 0.04545454f) {
                            return 0.75f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    return 0.8333333f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[12] <= 114.0677f) {
                return 1.0f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[12] <= 187.8383f) {
            return 0.0f;
        } else {
            if (f[10] <= 266.8889f) {
                if (f[36] <= 16.39053f) {
                    if (f[34] <= 68.12381f) {
                        if (f[31] <= 460.463f) {
                            return 0.0f;
                        } else {
                            return 0.9760766f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[8] <= 2.081f) {
                        return 0.0f;
                    } else {
                        return 0.6666667f;
                    }
                }
            } else {
                if (f[7] <= 0.2939765f) {
                    return 0.0f;
                } else {
                    if (f[30] <= 166.5465f) {
                        return 0.6153846f;
                    } else {
                        if (f[7] <= 0.46478f) {
                            return 0.9818182f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            }
        }
    }
}

static inline float _sos_tree_6(const float* f) {
    if (f[11] <= 850.53f) {
        if (f[7] <= 0.4191958f) {
            if (f[37] <= 28.0869f) {
                if (f[9] <= 38.8842f) {
                    if (f[19] <= -6.0071f) {
                        if (f[19] <= -6.4224f) {
                            return 0.0f;
                        } else {
                            return 0.9230769f;
                        }
                    } else {
                        if (f[27] <= 0.6106005f) {
                            return 0.2142857f;
                        } else {
                            return 0.0f;
                        }
                    }
                } else {
                    return 0.6666667f;
                }
            } else {
                return 0.0f;
            }
        } else {
            if (f[32] <= 178.4944f) {
                return 0.0f;
            } else {
                if (f[27] <= 0.5090754f) {
                    return 0.0f;
                } else {
                    if (f[17] <= 116.8891f) {
                        return 1.0f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        }
    } else {
        if (f[0] <= 0.839705f) {
            if (f[13] <= 0.2222222f) {
                if (f[10] <= 201.1048f) {
                    if (f[25] <= 0.1958862f) {
                        return 0.6666667f;
                    } else {
                        return 0.0f;
                    }
                } else {
                    if (f[11] <= 940.41f) {
                        if (f[33] <= 856.4521f) {
                            return 0.0f;
                        } else {
                            return 0.96875f;
                        }
                    } else {
                        if (f[30] <= 151.3401f) {
                            return 0.0f;
                        } else {
                            return 1.0f;
                        }
                    }
                }
            } else {
                return 0.0f;
            }
        } else {
            return 0.0f;
        }
    }
}

static inline float _sos_tree_7(const float* f) {
    if (f[11] <= 858.205f) {
        if (f[10] <= 197.7736f) {
            if (f[31] <= 501.8389f) {
                if (f[24] <= 0.9348378f) {
                    if (f[27] <= 0.7201089f) {
                        return 0.0f;
                    } else {
                        return 0.7777778f;
                    }
                } else {
                    if (f[19] <= -6.23545f) {
                        if (f[8] <= 0.229f) {
                            return 0.6f;
                        } else {
                            return 0.0f;
                        }
                    } else {
                        return 0.0f;
                    }
                }
            } else {
                if (f[29] <= 86.23543f) {
                    return 0.9230769f;
                } else {
                    if (f[4] <= 0.2723446f) {
                        return 0.6666667f;
                    } else {
                        return 0.0f;
                    }
                }
            }
        } else {
            if (f[18] <= 0.07575757f) {
                return 0.9375f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[0] <= 0.839705f) {
            if (f[12] <= 186.7238f) {
                return 0.0f;
            } else {
                if (f[30] <= 151.3401f) {
                    return 0.0f;
                } else {
                    if (f[12] <= 374.4571f) {
                        if (f[0] <= -0.84197f) {
                            return 0.9428571f;
                        } else {
                            return 0.9977612f;
                        }
                    } else {
                        return 0.75f;
                    }
                }
            }
        } else {
            return 0.0f;
        }
    }
}

static inline float _sos_tree_8(const float* f) {
    if (f[30] <= 151.8988f) {
        if (f[33] <= 1095.123f) {
            if (f[36] <= 25.08077f) {
                if (f[29] <= 14.39537f) {
                    if (f[17] <= 10.75186f) {
                        return 0.0f;
                    } else {
                        if (f[31] <= 49.15178f) {
                            return 0.0f;
                        } else {
                            return 0.9090909f;
                        }
                    }
                } else {
                    if (f[10] <= 89.16633f) {
                        return 0.0f;
                    } else {
                        if (f[26] <= 1.260338f) {
                            return 0.3333333f;
                        } else {
                            return 0.0f;
                        }
                    }
                }
            } else {
                if (f[19] <= 35.1018f) {
                    return 0.0f;
                } else {
                    return 0.8f;
                }
            }
        } else {
            if (f[20] <= 35.87353f) {
                return 0.952381f;
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[18] <= 0.04545454f) {
            return 0.7f;
        } else {
            if (f[25] <= 0.1685707f) {
                return 0.7857143f;
            } else {
                if (f[7] <= 0.4799298f) {
                    if (f[25] <= 0.3587827f) {
                        if (f[3] <= -0.07082999f) {
                            return 1.0f;
                        } else {
                            return 0.9382716f;
                        }
                    } else {
                        return 0.0f;
                    }
                } else {
                    return 1.0f;
                }
            }
        }
    }
}

static inline float _sos_tree_9(const float* f) {
    if (f[11] <= 852.245f) {
        if (f[31] <= 461.0143f) {
            if (f[9] <= 53.71f) {
                if (f[7] <= 0.03215006f) {
                    if (f[31] <= 70.63969f) {
                        return 0.0f;
                    } else {
                        return 0.8181818f;
                    }
                } else {
                    return 0.0f;
                }
            } else {
                return 0.7142857f;
            }
        } else {
            if (f[26] <= 1.565043f) {
                if (f[9] <= -12.13685f) {
                    return 0.0f;
                } else {
                    if (f[5] <= 1.173f) {
                        return 1.0f;
                    } else {
                        return 0.5555556f;
                    }
                }
            } else {
                return 0.0f;
            }
        }
    } else {
        if (f[30] <= 152.527f) {
            return 0.0f;
        } else {
            if (f[34] <= 27.94488f) {
                return 0.0f;
            } else {
                if (f[10] <= 200.6119f) {
                    return 0.4f;
                } else {
                    if (f[23] <= 0.2171717f) {
                        if (f[26] <= 1.451756f) {
                            return 0.9166667f;
                        } else {
                            return 0.9985075f;
                        }
                    } else {
                        return 0.7333333f;
                    }
                }
            }
        }
    }
}

/* Mengembalikan probabilitas kelas SOS dalam rentang [0.0, 1.0]. */
static inline float sos_predict_proba(const float* f) {
    float sum = 0.0f;
    sum += _sos_tree_0(f);
    sum += _sos_tree_1(f);
    sum += _sos_tree_2(f);
    sum += _sos_tree_3(f);
    sum += _sos_tree_4(f);
    sum += _sos_tree_5(f);
    sum += _sos_tree_6(f);
    sum += _sos_tree_7(f);
    sum += _sos_tree_8(f);
    sum += _sos_tree_9(f);
    return sum / 10.0f;
}

/* Mengembalikan 1 jika SOS terdeteksi (proba >= SOS_PROB_THRESHOLD), else 0. */
static inline int sos_predict(const float* f) {
    return (sos_predict_proba(f) >= SOS_PROB_THRESHOLD) ? 1 : 0;
}


// ==================== KONFIGURASI WI-FI, OTA, & FIREBASE ====================
// true  = Mode Testing: ESP32-S3 memancarkan Wi-Fi sendiri (AP, IP 192.168.4.1) untuk OTA & testing
// false = Mode Produksi: ESP32-S3 konek ke router/hotspot (STA) untuk kirim data ke Firebase + OTA
constexpr bool        WIFI_TEST_AP_MODE = true;
constexpr const char* WIFI_SSID         = "gelang-mas-alip-euy";   // Nama Wi-Fi AP / target STA
constexpr const char* WIFI_PASS         = "12345678";              // Min. 8 karakter untuk AP
constexpr const char* OTA_HOSTNAME      = "helpband-wristband-01";
constexpr const char* OTA_PASS          = "helpband-ota";          // Kosongkan "" jika tanpa password
constexpr const char* RTDB_BASE    = "https://smart-sos-wistband-default-rtdb.asia-southeast1.firebasedatabase.app";
constexpr const char* DEVICE_ID    = "wristband-01";
constexpr const char* OWNER_NAME   = "Pengguna Gelang 1";

// ==================== KONFIGURASI HEMAT DAYA & STABILITAS WI-FI ====================
// 80 MHz jauh lebih hemat daya & mencegah LDO 3.3V overheat, tetap sangat cepat untuk TinyML
constexpr uint32_t CPU_FREQ_MHZ          = 80;
// Turunkan TX Power agar LDO & RF ESP32-S3 SuperMini tidak drop/overheat (naikkan ke 11dBm/15dBm jika jauh)
constexpr wifi_power_t WIFI_TX_POWER     = WIFI_POWER_8_5dBm;

// ==================== KONFIGURASI PIN ESP32-S3 SUPERMINI ====================
constexpr int PIN_I2C_SDA       = 12;  // Bus I2C GY-87 & MAX30102
constexpr int PIN_I2C_SCL       = 7;   // Bus I2C GY-87 & MAX30102
constexpr int PIN_BUZZER        = 1;   // Buzzer (HIGH=putus-putus, CRITICAL=beep panjang)
constexpr int PIN_VIBRATION     = 2;   // Motor getar fisik gelang (HIGH=nyala, LOW=mati)
constexpr int PIN_TOUCH         = 4;   // Touch sensor TTP223 standar (HIGH saat disentuh)
constexpr int PIN_LED_SOS       = -1;  // Set >= 0 jika ada LED indikator terpisah
// Set ke nomor GPIO ADC jika memakai PulseSensor analog; biarkan -1 jika pakai MAX30102 I2C
constexpr int PIN_PULSE_ANALOG  = -1;
// Set ke nomor GPIO ADC pembagi tegangan baterai LiPo 1S (100k/100k); biarkan -1 jika belum dipasang
constexpr int PIN_BATTERY_ADC   = -1;
constexpr float BAT_DIVIDER_RATIO = 2.0f;  // Rasio pembagi resistor 100k : 100k

// ==================== PARAMETER TIMING ====================
constexpr uint32_t SAMPLE_INTERVAL_US    = 20000;  // 50 Hz
constexpr uint32_t SOS_PRE_ALARM_MS      = 5000;   // Masa tenggang 5 detik sebelum kirim Firebase
constexpr uint32_t SOS_COOLDOWN_MS       = 10000;  // 10 detik anti-spam SOS
constexpr uint32_t TELEMETRY_INTERVAL_MS = 15000;  // Update status ONLINE tiap 15 detik (hemat daya TLS/RF)
constexpr uint32_t WIFI_RETRY_MS         = 15000;  // Coba reconnect Wi-Fi tiap 15 detik jika putus
constexpr uint32_t TOUCH_DEBOUNCE_MS     = 40;     // Debounce TTP223
constexpr uint32_t TOUCH_MULTI_GAP_MS    = 450;    // Jeda maks antar-tap untuk double/triple tap
constexpr uint32_t TOUCH_LONG_PRESS_MS   = 3000;   // Tahan 3 detik = Manual SOS darurat

GY87Driver gy87;
HeartbeatDriver heartbeat;
bool gy87_ready = false;

// Ring buffer 100 sampel (2.0 detik @ 50 Hz)
float buf_ax[SOS_WINDOW_SIZE], buf_ay[SOS_WINDOW_SIZE], buf_az[SOS_WINDOW_SIZE];
float buf_gx[SOS_WINDOW_SIZE], buf_gy[SOS_WINDOW_SIZE], buf_gz[SOS_WINDOW_SIZE];

// Linear buffer berurutan (oldest -> newest) untuk ekstraksi 38 fitur
float win_ax[SOS_WINDOW_SIZE], win_ay[SOS_WINDOW_SIZE], win_az[SOS_WINDOW_SIZE];
float win_gx[SOS_WINDOW_SIZE], win_gy[SOS_WINDOW_SIZE], win_gz[SOS_WINDOW_SIZE];

size_t write_idx = 0;
size_t total_samples = 0;
uint32_t last_sample_us = 0;
uint32_t last_sos_ms = 0;
uint32_t last_telemetry_ms = 0;
uint32_t last_wifi_check_ms = 0;

// ==================== STATE ALARM & TOUCH SENSOR ====================
constexpr uint8_t ALARM_IDLE            = 0;
constexpr uint8_t ALARM_PRE_5S          = 1;  // Masa tenggang 5 dtk (bisa dibatalkan dengan tap 2x)
constexpr uint8_t ALARM_ACTIVE_HIGH     = 2;  // SOS aktif urgency HIGH: beep putus-putus + getar berdenyut
constexpr uint8_t ALARM_ACTIVE_CRITICAL = 3;  // SOS aktif urgency CRITICAL: beep panjang + getar tegas

constexpr uint8_t TOUCH_NONE        = 0;
constexpr uint8_t TOUCH_DOUBLE_TAP  = 1;
constexpr uint8_t TOUCH_TRIPLE_TAP  = 2;
constexpr uint8_t TOUCH_LONG_PRESS  = 3;

uint8_t alarm_state = ALARM_IDLE;
uint32_t alarm_state_ms = 0;
bool ai_paused = false;

// Snapshot konteks SOS saat masuk masa tenggang 5 detik
float pending_prob_sos = 0.0f;
float pending_inference_ms = 0.0f;
int pending_bpm = 0;
bool pending_bpm_valid = false;
GY87Sample last_sample = {};

// State mesin pembacaan Touch Sensor TTP223 (non-blocking)
bool touch_raw_prev = false;
bool touch_stable = false;
uint32_t touch_debounce_ms = 0;
uint32_t touch_press_start_ms = 0;
uint32_t touch_last_release_ms = 0;
uint8_t touch_tap_count = 0;
bool touch_long_fired = false;

// Track status output buzzer/getar agar tidak memanggil tone() berulang di tiap tick
bool buzzer_active = false;
uint16_t buzzer_freq_cur = 0;

void setLedSos(bool on) {
  if (PIN_LED_SOS >= 0) {
    digitalWrite(PIN_LED_SOS, on ? HIGH : LOW);
  }
}

void setBuzzer(bool on, uint16_t freq = 2500) {
  if (on) {
    if (!buzzer_active || buzzer_freq_cur != freq) {
      tone(PIN_BUZZER, freq);
      buzzer_active = true;
      buzzer_freq_cur = freq;
    }
  } else {
    if (buzzer_active) {
      noTone(PIN_BUZZER);
      buzzer_active = false;
      buzzer_freq_cur = 0;
    }
  }
}

void stopAllOutputs() {
  digitalWrite(PIN_VIBRATION, LOW);
  setLedSos(false);
  setBuzzer(false);
}

// Feedback singkat non-alarm (konfirmasi batal, cek Wi-Fi, toggle pause AI)
void playFeedbackPattern(uint8_t pulses, uint16_t on_ms, uint16_t off_ms, bool with_beep, uint16_t freq = 2200) {
  stopAllOutputs();
  for (uint8_t i = 0; i < pulses; ++i) {
    digitalWrite(PIN_VIBRATION, HIGH);
    if (with_beep) tone(PIN_BUZZER, freq);
    delay(on_ms);
    digitalWrite(PIN_VIBRATION, LOW);
    if (with_beep) noTone(PIN_BUZZER);
    if (i + 1 < pulses) delay(off_ms);
  }
  buzzer_active = false;
  buzzer_freq_cur = 0;
}

uint8_t pollTouchSensor(uint32_t now_ms) {
  bool raw = (digitalRead(PIN_TOUCH) == HIGH);
  if (raw != touch_raw_prev) {
    touch_raw_prev = raw;
    touch_debounce_ms = now_ms;
  }

  if ((now_ms - touch_debounce_ms) >= TOUCH_DEBOUNCE_MS && raw != touch_stable) {
    touch_stable = raw;
    if (touch_stable) {
      // Mulai disentuh
      touch_press_start_ms = now_ms;
      touch_long_fired = false;
    } else {
      // Dilepas
      if (!touch_long_fired) {
        touch_tap_count++;
        touch_last_release_ms = now_ms;
        // Saat alarm / pre-alarm aktif, tap ke-2 langsung responsif tanpa tunggu window 450 ms
        if (alarm_state != ALARM_IDLE && touch_tap_count >= 2) {
          touch_tap_count = 0;
          return TOUCH_DOUBLE_TAP;
        }
      }
    }
  }

  // Deteksi tahan 3 detik (Long Press) -> Manual SOS darurat
  if (touch_stable && !touch_long_fired && (now_ms - touch_press_start_ms) >= TOUCH_LONG_PRESS_MS) {
    touch_long_fired = true;
    touch_tap_count = 0;
    return TOUCH_LONG_PRESS;
  }

  // Evaluasi jumlah tap setelah jeda multi-tap selesai
  if (!touch_stable && touch_tap_count > 0 && (now_ms - touch_last_release_ms) >= TOUCH_MULTI_GAP_MS) {
    uint8_t count = touch_tap_count;
    touch_tap_count = 0;
    if (count == 2) return TOUCH_DOUBLE_TAP;
    if (count >= 3) return TOUCH_TRIPLE_TAP;
  }

  return TOUCH_NONE;
}

// Pembacaan tegangan baterai LiPo 1S rill (3.30V = 0% .. 4.20V = 100%)
int readBatteryPct() {
  if (PIN_BATTERY_ADC < 0) {
    return 100;  // Sedang ditenagai USB / pin ADC baterai belum dipasang
  }
  uint32_t mv = analogReadMilliVolts(PIN_BATTERY_ADC);
  float vbat = (mv / 1000.0f) * BAT_DIVIDER_RATIO;
  float pct = (vbat - 3.30f) / (4.20f - 3.30f) * 100.0f;
  if (pct < 0.0f) pct = 0.0f;
  if (pct > 100.0f) pct = 100.0f;
  return (int)roundf(pct);
}

// Ambil Unix Epoch Timestamp dalam milidetik (sinkron NTP); fallback ke millis() jika offline
uint64_t getEpochMs() {
  struct timeval tv;
  if (gettimeofday(&tv, nullptr) == 0 && tv.tv_sec > 1700000000L) {
    return (uint64_t)tv.tv_sec * 1000ULL + (uint64_t)(tv.tv_usec / 1000ULL);
  }
  return (uint64_t)millis();
}

bool ota_initialized = false;

void setupOTA() {
  if (ota_initialized) return;
  if (!WIFI_TEST_AP_MODE && WiFi.status() != WL_CONNECTED) return;
  ArduinoOTA.setHostname(OTA_HOSTNAME);
  if (strlen(OTA_PASS) > 0) {
    ArduinoOTA.setPassword(OTA_PASS);
  }
  ArduinoOTA.onStart([]() {
    alarm_state = ALARM_IDLE;
    stopAllOutputs();
    Serial.println("[OTA] Memulai pembaruan firmware...");
  });
  ArduinoOTA.onEnd([]() {
    Serial.println("\n[OTA] Selesai! Restart ESP32-S3...");
  });
  ArduinoOTA.onProgress([](unsigned int progress, unsigned int total) {
    if (total > 0) {
      Serial.printf("[OTA] Progres: %u%%\r", (progress * 100) / total);
    }
  });
  ArduinoOTA.onError([](ota_error_t error) {
    Serial.printf("\n[OTA] Error[%u]\n", error);
  });
  ArduinoOTA.begin();
  ota_initialized = true;
  IPAddress ip = WIFI_TEST_AP_MODE ? WiFi.softAPIP() : WiFi.localIP();
  Serial.printf("[OTA] Siap! Hostname=%s.local | IP=%s\n", OTA_HOSTNAME, ip.toString().c_str());
}

void connectWiFiAndSyncNTP() {
  WiFi.setSleep(false);          // Matikan modem sleep agar radio tidak tidur & putus

  if (WIFI_TEST_AP_MODE) {
    WiFi.mode(WIFI_AP);
    WiFi.setTxPower(WIFI_TX_POWER);  // Turunkan TX Power agar LDO 3.3V & RF tidak overheat
    bool ok = WiFi.softAP(WIFI_SSID, WIFI_PASS, 1, 0, 4);
    Serial.printf("[WIFI-AP] %s | SSID=%s | PASS=%s | IP=%s\n",
                  ok ? "AKTIF" : "GAGAL", WIFI_SSID, WIFI_PASS, WiFi.softAPIP().toString().c_str());
    setupOTA();
    return;
  }

  WiFi.mode(WIFI_STA);           // Kunci ke mode Station (matikan AP bawaan)
  WiFi.setAutoReconnect(true);   // Otomatis sambung ulang jika terputus
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  WiFi.setTxPower(WIFI_TX_POWER);  // Turunkan TX Power agar LDO 3.3V & RF tidak overheat

  Serial.print("[WIFI] Menghubungkan");
  uint32_t start = millis();
  while (WiFi.status() != WL_CONNECTED && (millis() - start) < 10000) {
    delay(300);
    Serial.print(".");
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[WIFI] Terhubung! IP=%s | RSSI=%d dBm\n", WiFi.localIP().toString().c_str(), WiFi.RSSI());
    // Sinkronisasi NTP (WIB UTC+7) agar timestamp_ms di Firebase akurat
    configTime(7 * 3600, 0, "pool.ntp.org", "time.google.com");
    Serial.println("[NTP] Sinkronisasi waktu dimulai...");
    setupOTA();
  } else {
    Serial.println("\n[WIFI] Offline (TinyML & Touch tetap berjalan lokal 100% di ESP32-S3).");
  }
}

bool sendHttpJson(const String& url, const char* method, const char* jsonBody) {
  if (WiFi.status() != WL_CONNECTED) return false;
  WiFiClientSecure client;
  client.setInsecure();

  HTTPClient http;
  if (!http.begin(client, url)) return false;
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(3500);

  int code = -1;
  if (strcmp(method, "PATCH") == 0) {
    code = http.PATCH((uint8_t*)jsonBody, strlen(jsonBody));
  } else {
    code = http.POST((uint8_t*)jsonBody, strlen(jsonBody));
  }
  http.end();
  return (code >= 200 && code < 300);
}

bool sendToFirebase(
    bool sos_detected, float confidence, float inference_ms,
    int bpm, bool bpm_valid, const GY87Sample& latest,
    const char* gesture_override = nullptr,
    const char* status_note = "normal"
) {
  const char* urgency = sos_compute_urgency(sos_detected, bpm, bpm_valid);
  const char* gesture = gesture_override ? gesture_override : (sos_detected ? "triple_wrist_twist" : "none");
  const char* compass = sos_heading_to_compass(latest.heading);
  uint64_t ts_ms = getEpochMs();

  // 1. Update status perangkat live: PATCH /devices/<device_id>.json
  char devPayload[512];
  snprintf(
      devPayload, sizeof(devPayload),
      "{\"status\":\"ONLINE\",\"owner_name\":\"%s\",\"last_seen_ms\":%llu,"
      "\"battery_pct\":%d,\"bpm\":%d,\"bpm_valid\":%s,\"sos_active\":%s,"
      "\"ai_paused\":%s,\"status_note\":\"%s\","
      "\"urgency\":\"%s\",\"roll_deg\":%.2f,\"pitch_deg\":%.2f,"
      "\"heading_deg\":%.2f,\"compass_dir\":\"%s\",\"model_version\":\"%s\"}",
      OWNER_NAME, (unsigned long long)ts_ms, readBatteryPct(), bpm,
      bpm_valid ? "true" : "false",
      sos_detected ? "true" : "false",
      ai_paused ? "true" : "false",
      status_note,
      urgency, latest.roll, latest.pitch, latest.heading, compass, SOS_MODEL_VERSION
  );

  Serial.println(devPayload);
  String devUrl = String(RTDB_BASE) + "/devices/" + DEVICE_ID + ".json";
  bool ok = sendHttpJson(devUrl, "PATCH", devPayload);

  // 2. Jika SOS terdeteksi, catat riwayat ke: POST /sos_events/<device_id>.json
  if (sos_detected) {
    char evPayload[480];
    snprintf(
        evPayload, sizeof(evPayload),
        "{\"timestamp_ms\":%llu,\"sos_detected\":true,\"gesture\":\"%s\","
        "\"confidence\":%.3f,\"urgency\":\"%s\",\"bpm\":%d,\"bpm_valid\":%s,"
        "\"heading_deg\":%.2f,\"compass_dir\":\"%s\",\"inference_ms\":%.2f,"
        "\"model_version\":\"%s\",\"acknowledged\":false}",
        (unsigned long long)ts_ms, gesture, confidence, urgency, bpm,
        bpm_valid ? "true" : "false",
        latest.heading, compass, inference_ms, SOS_MODEL_VERSION
    );
    String evUrl = String(RTDB_BASE) + "/sos_events/" + DEVICE_ID + ".json";
    sendHttpJson(evUrl, "POST", evPayload);
  }
  return ok;
}

void activateSosAlarm(
    uint32_t now_ms, float prob_sos, float inference_ms,
    int bpm, bool bpm_valid, const GY87Sample& latest,
    const char* gesture_name
) {
  const char* urgency = sos_compute_urgency(true, bpm, bpm_valid);
  alarm_state = (strcmp(urgency, "CRITICAL") == 0) ? ALARM_ACTIVE_CRITICAL : ALARM_ACTIVE_HIGH;
  alarm_state_ms = now_ms;
  last_sos_ms = now_ms;
  last_telemetry_ms = now_ms;
  setLedSos(true);
  Serial.printf("[SOS] ALARM AKTIF! Gesture=%s | Urgency=%s | BPM=%d\n", gesture_name, urgency, bpm);
  sendToFirebase(true, prob_sos, inference_ms, bpm, bpm_valid, latest, gesture_name, "sos_active");
}

void updateAlarmOutput(uint32_t now_ms) {
  if (alarm_state == ALARM_IDLE) {
    return;
  }

  uint32_t elapsed = now_ms - alarm_state_ms;

  if (alarm_state == ALARM_PRE_5S) {
    // Jika masa tenggang 5 detik habis dan tidak dibatalkan -> eskalasi ke ALARM AKTIF + kirim Firebase
    if (elapsed >= SOS_PRE_ALARM_MS) {
      activateSosAlarm(
          now_ms, pending_prob_sos, pending_inference_ms,
          pending_bpm, pending_bpm_valid, last_sample, "triple_wrist_twist"
      );
      return;
    }
    // Pola pre-alarm: peringatan denyut singkat tiap 500 ms (120 ms ON, 380 ms OFF)
    bool on = (elapsed % 500) < 120;
    digitalWrite(PIN_VIBRATION, on ? HIGH : LOW);
    setBuzzer(on, 1800);
    setLedSos(on);
    return;
  }

  if (alarm_state == ALARM_ACTIVE_HIGH) {
    // Urgency HIGH: beep putus-putus ritmis + getar berdenyut (220 ms ON, 330 ms OFF)
    bool on = (elapsed % 550) < 220;
    digitalWrite(PIN_VIBRATION, on ? HIGH : LOW);
    setBuzzer(on, 2500);
    setLedSos(true);
    return;
  }

  if (alarm_state == ALARM_ACTIVE_CRITICAL) {
    // Urgency CRITICAL: beeeeepppppp panjang (1200 ms ON, 150 ms jeda napas) + getar tegas
    bool on = (elapsed % 1350) < 1200;
    digitalWrite(PIN_VIBRATION, on ? HIGH : LOW);
    setBuzzer(on, 3000);
    setLedSos(true);
    return;
  }
}

void copyOrderedWindow() {
  for (size_t i = 0; i < SOS_WINDOW_SIZE; ++i) {
    size_t idx = (write_idx + i) % SOS_WINDOW_SIZE;
    win_ax[i] = buf_ax[idx];
    win_ay[i] = buf_ay[idx];
    win_az[i] = buf_az[idx];
    win_gx[i] = buf_gx[idx];
    win_gy[i] = buf_gy[idx];
    win_gz[i] = buf_gz[idx];
  }
}

void setup() {
  // Matikan motor getar & buzzer paling awal agar tidak sempat floating saat boot
  pinMode(PIN_VIBRATION, OUTPUT);
  digitalWrite(PIN_VIBRATION, LOW);
  pinMode(PIN_BUZZER, OUTPUT);
  noTone(PIN_BUZZER);
  pinMode(PIN_TOUCH, INPUT);
  if (PIN_LED_SOS >= 0) {
    pinMode(PIN_LED_SOS, OUTPUT);
    digitalWrite(PIN_LED_SOS, LOW);
  }

  setCpuFrequencyMhz(CPU_FREQ_MHZ);  // Turunkan CPU ke 80 MHz untuk hemat baterai & redam panas LDO
  Serial.begin(115200);
  delay(800);
  Serial.printf("[SYS] ESP32-S3 CPU=%lu MHz | Model=%s\n", (unsigned long)getCpuFrequencyMhz(), SOS_MODEL_VERSION);
  Serial.printf("[PIN] SDA=%d SCL=%d BUZZ=%d VIB=%d TOUCH=%d\n",
                PIN_I2C_SDA, PIN_I2C_SCL, PIN_BUZZER, PIN_VIBRATION, PIN_TOUCH);

  if (PIN_BATTERY_ADC >= 0) {
    analogReadResolution(12);
    analogSetPinAttenuation(PIN_BATTERY_ADC, ADC_11db);
  }

  gy87_ready = gy87.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  if (gy87_ready) {
    Serial.printf("[GY-87] Ready | Magnetometer: %s\n", gy87.magnetometerName());
  } else {
    Serial.println("[WARN] GY-87 (MPU6050) tidak terdeteksi di SDA=12/SCL=7! Wi-Fi, OTA & Touch tetap aktif.");
  }

  heartbeat.begin(PIN_PULSE_ANALOG);
  Serial.printf("[HEARTBEAT] Sensor: %s\n", heartbeat.sensorName());

  connectWiFiAndSyncNTP();
  last_sample_us = micros();
}

void loop() {
  uint32_t now_ms = millis();

  // 1. Layani OTA jika Wi-Fi aktif (baik mode AP testing maupun STA)
  if (WIFI_TEST_AP_MODE || WiFi.status() == WL_CONNECTED) {
    if (!ota_initialized) {
      setupOTA();
    }
    ArduinoOTA.handle();
  }

  // 2. Update pola buzzer & getar alarm secara non-blocking
  updateAlarmOutput(now_ms);

  // 3. Baca gestur Touch Sensor (TTP223 di GPIO 4) secara real-time
  uint8_t gesture = pollTouchSensor(now_ms);
  if (gesture != TOUCH_NONE) {
    int bpm = heartbeat.bpm();
    bool bpm_valid = heartbeat.isValid();

    if (gesture == TOUCH_DOUBLE_TAP) {
      if (alarm_state == ALARM_PRE_5S) {
        // Batalkan sebelum terkirim ke Firebase
        alarm_state = ALARM_IDLE;
        last_sos_ms = now_ms;  // Beri jeda cooldown agar tidak langsung re-trigger
        stopAllOutputs();
        Serial.println("[TOUCH] Double-Tap: Pre-Alarm 5 dtk DIBATALKAN (tidak dikirim ke Firebase).");
        playFeedbackPattern(1, 100, 0, true, 1600);
      } else if (alarm_state == ALARM_ACTIVE_HIGH || alarm_state == ALARM_ACTIVE_CRITICAL) {
        // Matikan alarm aktif + kirim status aman ke Firebase
        alarm_state = ALARM_IDLE;
        last_sos_ms = now_ms;
        last_telemetry_ms = now_ms;
        stopAllOutputs();
        Serial.println("[TOUCH] Double-Tap: Alarm SOS DIMATIKAN oleh pengguna.");
        playFeedbackPattern(1, 100, 0, true, 1600);
        sendToFirebase(false, 0.0f, 0.0f, bpm, bpm_valid, last_sample, "none", "cancelled_by_user");
      } else {
        // Mode normal: matikan getar + cek status Wi-Fi + kirim Check-in "Saya Aman"
        stopAllOutputs();
        if (WiFi.status() == WL_CONNECTED) {
          last_telemetry_ms = now_ms;
          bool ok = sendToFirebase(false, 0.0f, 0.0f, bpm, bpm_valid, last_sample, "none", "checkin_safe");
          Serial.printf("[TOUCH] Double-Tap: Check-in Saya Aman (%s)\n", ok ? "TERKIRIM" : "GAGAL HTTP");
          playFeedbackPattern(ok ? 1 : 2, 120, 100, true, 2200);
        } else {
          Serial.println("[TOUCH] Double-Tap: Wi-Fi OFFLINE!");
          playFeedbackPattern(3, 90, 90, true, 1400);
        }
      }
    } else if (gesture == TOUCH_TRIPLE_TAP && alarm_state == ALARM_IDLE) {
      // Toggle Mode Pause/Tidur Deteksi AI
      ai_paused = !ai_paused;
      Serial.printf("[TOUCH] Triple-Tap: Mode AI %s\n", ai_paused ? "PAUSE (TIDUR)" : "AKTIF");
      if (ai_paused) {
        playFeedbackPattern(1, 500, 0, false);  // 1x getar panjang = Pause
      } else {
        playFeedbackPattern(2, 120, 100, false);  // 2x getar pendek = Aktif lagi
      }
      if (WiFi.status() == WL_CONNECTED) {
        last_telemetry_ms = now_ms;
        sendToFirebase(false, 0.0f, 0.0f, bpm, bpm_valid, last_sample, "none", ai_paused ? "ai_paused" : "ai_resumed");
      }
    } else if (gesture == TOUCH_LONG_PRESS) {
      // Tahan 3 detik: Manual SOS Darurat (langsung kirim Firebase tanpa tunggu 5 detik)
      Serial.println("[TOUCH] Long-Press 3 dtk: MANUAL SOS DARURAT!");
      activateSosAlarm(now_ms, 1.0f, 0.0f, bpm, bpm_valid, last_sample, "manual_touch_sos");
    }
  }

  // 4. Reconnect Wi-Fi non-blocking bila sempat terputus (khusus mode STA)
  if (!WIFI_TEST_AP_MODE && WiFi.status() != WL_CONNECTED && (now_ms - last_wifi_check_ms) >= WIFI_RETRY_MS) {
    last_wifi_check_ms = now_ms;
    WiFi.reconnect();
  }

  // 5. Sampling GY-87 & Heartbeat @ 50 Hz
  uint32_t now_us = micros();
  if ((uint32_t)(now_us - last_sample_us) < SAMPLE_INTERVAL_US) {
    delay(1);  // Beri napas ke Core 0 (stack Wi-Fi & OTA) + hemat daya CPU
    return;
  }
  if ((uint32_t)(now_us - last_sample_us) > (SAMPLE_INTERVAL_US * 3)) {
    last_sample_us = now_us;
  } else {
    last_sample_us += SAMPLE_INTERVAL_US;
  }

  GY87Sample s = {};
  if (gy87_ready && gy87.read(s)) {
    last_sample = s;
    heartbeat.update(s.acc_mag, now_ms);

    if (!ai_paused) {
      buf_ax[write_idx] = s.ax;
      buf_ay[write_idx] = s.ay;
      buf_az[write_idx] = s.az;
      buf_gx[write_idx] = s.gx;
      buf_gy[write_idx] = s.gy;
      buf_gz[write_idx] = s.gz;
      write_idx = (write_idx + 1) % SOS_WINDOW_SIZE;
      total_samples++;

      // Jalankan inferensi TinyML setiap 50 sampel (1.0 detik) setelah buffer penuh (100 sampel)
      if (total_samples >= SOS_WINDOW_SIZE && (total_samples % SOS_STEP_SIZE == 0)) {
        copyOrderedWindow();

        uint32_t t0 = micros();
        float features[SOS_NUM_FEATURES];
        sos_extract_features(win_ax, win_ay, win_az, win_gx, win_gy, win_gz, SOS_WINDOW_SIZE, features);
        float prob_sos = sos_predict_proba(features);
        bool is_sos = (prob_sos >= SOS_PROB_THRESHOLD);
        float inference_ms = (float)(micros() - t0) / 1000.0f;

        int bpm = heartbeat.bpm();
        bool bpm_valid = heartbeat.isValid();

        if (is_sos && alarm_state == ALARM_IDLE && (now_ms - last_sos_ms >= SOS_COOLDOWN_MS || last_sos_ms == 0)) {
          // Masuk masa tenggang 5 detik dulu (bisa batal lewat tap 2x)
          alarm_state = ALARM_PRE_5S;
          alarm_state_ms = now_ms;
          pending_prob_sos = prob_sos;
          pending_inference_ms = inference_ms;
          pending_bpm = bpm;
          pending_bpm_valid = bpm_valid;
          Serial.printf("[AI] SOS terdeteksi (p=%.3f, %.2f ms) -> Pre-Alarm 5 dtk! Tap 2x untuk batal.\n",
                        prob_sos, inference_ms);
        }
      }
    }
  }

  // 6. Telemetri rutin tiap 15 detik saat standby agar status perangkat tetap ONLINE di Firebase
  if (alarm_state == ALARM_IDLE && (now_ms - last_telemetry_ms) >= TELEMETRY_INTERVAL_MS) {
    last_telemetry_ms = now_ms;
    sendToFirebase(false, 0.0f, 0.0f, heartbeat.bpm(), heartbeat.isValid(), last_sample, "none",
                   ai_paused ? "ai_paused" : "normal");
  }
}
