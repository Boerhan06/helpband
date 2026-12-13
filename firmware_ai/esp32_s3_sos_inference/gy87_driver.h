/*
 * Smart SOS Gesture Wristband — Driver GY-87 Zero External Library (Pure Wire.h)
 * Modul GY-87 berisi:
 *   - MPU6050 (0x68): 3-axis Accelerometer (±8g) + 3-axis Gyroscope (±500 deg/s)
 *   - Magnetometer via I2C Bypass: otomatis deteksi HMC5883L (0x1E) atau QMC5883L (0x0D)
 *
 * Kompatibel penuh dengan ESP32-S3 SuperMini (Arduino IDE & PlatformIO).
 * Catatan Arduino IDE: aktifkan `Tools -> USB CDC On Boot: Enabled` untuk Serial USB.
 */

#ifndef GY87_DRIVER_H
#define GY87_DRIVER_H

#include <Arduino.h>
#include <Wire.h>
#include <math.h>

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

#endif  // GY87_DRIVER_H
