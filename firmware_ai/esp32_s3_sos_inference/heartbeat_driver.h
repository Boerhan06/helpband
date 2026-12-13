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

#ifndef HEARTBEAT_DRIVER_H
#define HEARTBEAT_DRIVER_H

#include <Arduino.h>
#include <Wire.h>
#include <math.h>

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

#endif  // HEARTBEAT_DRIVER_H
