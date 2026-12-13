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
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoOTA.h>
#include <time.h>

#include "gy87_driver.h"
#include "heartbeat_driver.h"
#include "sos_features.h"
#include "sos_model.h"

// ==================== KONFIGURASI WI-FI, OTA, & FIREBASE ====================
constexpr const char* WIFI_SSID    = "ISI_NAMA_WIFI_KAMU";       // Wajib Wi-Fi 2.4 GHz
constexpr const char* WIFI_PASS    = "ISI_PASSWORD_WIFI_KAMU";
constexpr const char* OTA_HOSTNAME = "helpband-wristband-01";
constexpr const char* OTA_PASS     = "helpband-ota";             // Kosongkan "" jika tanpa password
constexpr const char* RTDB_BASE    = "https://smart-sos-wistband-default-rtdb.asia-southeast1.firebasedatabase.app";
constexpr const char* DEVICE_ID    = "wristband-01";
constexpr const char* OWNER_NAME   = "Pengguna Gelang 1";

// ==================== KONFIGURASI HEMAT DAYA & STABILITAS WI-FI ====================
// 80 MHz jauh lebih hemat daya & mencegah LDO 3.3V overheat, tetap sangat cepat untuk TinyML
constexpr uint32_t CPU_FREQ_MHZ          = 80;
// Turunkan TX Power agar LDO & RF ESP32-S3 SuperMini tidak drop/overheat (naikkan ke 11dBm/15dBm jika jauh)
constexpr wifi_power_t WIFI_TX_POWER     = WIFI_POWER_8_5dBm;

// ==================== KONFIGURASI PIN ESP32-S3 SUPERMINI ====================
constexpr int PIN_I2C_SDA       = 8;
constexpr int PIN_I2C_SCL       = 9;
constexpr int PIN_LED_SOS       = 2;
constexpr int PIN_BUZZER        = 3;
constexpr int PIN_VIBRATION     = 4;  // Motor getar fisik gelang (HIGH=nyala, LOW=mati)
// Set ke nomor GPIO ADC (mis. 4) jika memakai PulseSensor analog; biarkan -1 jika pakai MAX30102 I2C
constexpr int PIN_PULSE_ANALOG  = -1;
// Set ke nomor GPIO ADC pembagi tegangan baterai LiPo 1S (100k/100k); biarkan -1 jika belum dipasang
constexpr int PIN_BATTERY_ADC   = -1;
constexpr float BAT_DIVIDER_RATIO = 2.0f;  // Rasio pembagi resistor 100k : 100k

// ==================== PARAMETER TIMING ====================
constexpr uint32_t SAMPLE_INTERVAL_US    = 20000;  // 50 Hz
constexpr uint32_t SOS_COOLDOWN_MS       = 10000;  // 10 detik anti-spam SOS
constexpr uint32_t TELEMETRY_INTERVAL_MS = 15000;  // Update status ONLINE tiap 15 detik (hemat daya TLS/RF)
constexpr uint32_t WIFI_RETRY_MS         = 15000;  // Coba reconnect Wi-Fi tiap 15 detik jika putus

GY87Driver gy87;
HeartbeatDriver heartbeat;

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

void triggerLocalAlert() {
  digitalWrite(PIN_LED_SOS, HIGH);
  tone(PIN_BUZZER, 2500, 800);
  for (int i = 0; i < 2; ++i) {
    digitalWrite(PIN_VIBRATION, HIGH);
    delay(200);
    digitalWrite(PIN_VIBRATION, LOW);
    delay(120);
  }
}

bool ota_initialized = false;

void setupOTA() {
  if (ota_initialized || WiFi.status() != WL_CONNECTED) return;
  ArduinoOTA.setHostname(OTA_HOSTNAME);
  if (strlen(OTA_PASS) > 0) {
    ArduinoOTA.setPassword(OTA_PASS);
  }
  ArduinoOTA.onStart([]() {
    digitalWrite(PIN_LED_SOS, LOW);
    digitalWrite(PIN_VIBRATION, LOW);
    noTone(PIN_BUZZER);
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
  Serial.printf("[OTA] Siap! Hostname=%s.local | IP=%s\n", OTA_HOSTNAME, WiFi.localIP().toString().c_str());
}

void connectWiFiAndSyncNTP() {
  WiFi.mode(WIFI_STA);           // Kunci ke mode Station (matikan AP bawaan)
  WiFi.setSleep(false);          // Matikan modem sleep agar radio tidak tidur & putus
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
    Serial.println("\n[WIFI] Offline (TinyML tetap berjalan lokal 100% di ESP32-S3).");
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

void sendToFirebase(
    bool sos_detected, float confidence, float inference_ms,
    int bpm, bool bpm_valid, const GY87Sample& latest
) {
  const char* urgency = sos_compute_urgency(sos_detected, bpm, bpm_valid);
  const char* gesture = sos_detected ? "triple_wrist_twist" : "none";
  const char* compass = sos_heading_to_compass(latest.heading);
  uint64_t ts_ms = getEpochMs();

  // 1. Update status perangkat live: PATCH /devices/<device_id>.json
  char devPayload[450];
  snprintf(
      devPayload, sizeof(devPayload),
      "{\"status\":\"ONLINE\",\"owner_name\":\"%s\",\"last_seen_ms\":%llu,"
      "\"battery_pct\":%d,\"bpm\":%d,\"bpm_valid\":%s,\"sos_active\":%s,"
      "\"urgency\":\"%s\",\"roll_deg\":%.2f,\"pitch_deg\":%.2f,"
      "\"heading_deg\":%.2f,\"compass_dir\":\"%s\",\"model_version\":\"%s\"}",
      OWNER_NAME, (unsigned long long)ts_ms, readBatteryPct(), bpm,
      bpm_valid ? "true" : "false",
      sos_detected ? "true" : "false",
      urgency, latest.roll, latest.pitch, latest.heading, compass, SOS_MODEL_VERSION
  );

  Serial.println(devPayload);
  String devUrl = String(RTDB_BASE) + "/devices/" + DEVICE_ID + ".json";
  sendHttpJson(devUrl, "PATCH", devPayload);

  // 2. Jika SOS terdeteksi, catat riwayat ke: POST /sos_events/<device_id>.json
  if (sos_detected) {
    char evPayload[450];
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
  pinMode(PIN_VIBRATION, OUTPUT);
  digitalWrite(PIN_VIBRATION, LOW);
  pinMode(PIN_LED_SOS, OUTPUT);
  digitalWrite(PIN_LED_SOS, LOW);
  pinMode(PIN_BUZZER, OUTPUT);

  setCpuFrequencyMhz(CPU_FREQ_MHZ);  // Turunkan CPU ke 80 MHz untuk hemat baterai & redam panas LDO
  Serial.begin(115200);
  delay(800);
  Serial.printf("[SYS] ESP32-S3 CPU=%lu MHz | Model=%s\n", (unsigned long)getCpuFrequencyMhz(), SOS_MODEL_VERSION);

  if (PIN_BATTERY_ADC >= 0) {
    analogReadResolution(12);
    analogSetPinAttenuation(PIN_BATTERY_ADC, ADC_11db);
  }

  if (!gy87.begin(PIN_I2C_SDA, PIN_I2C_SCL)) {
    Serial.println("[ERROR] GY-87 (MPU6050) tidak terdeteksi! Cek kabel SDA/SCL & 3.3V.");
    while (true) {
      digitalWrite(PIN_LED_SOS, !digitalRead(PIN_LED_SOS));
      delay(300);
    }
  }
  Serial.printf("[GY-87] Ready | Magnetometer: %s\n", gy87.magnetometerName());

  heartbeat.begin(PIN_PULSE_ANALOG);
  Serial.printf("[HEARTBEAT] Sensor: %s\n", heartbeat.sensorName());

  connectWiFiAndSyncNTP();
  last_sample_us = micros();
}

void loop() {
  // Layani OTA jika Wi-Fi aktif
  if (WiFi.status() == WL_CONNECTED) {
    if (!ota_initialized) {
      setupOTA();
    }
    ArduinoOTA.handle();
  }

  uint32_t now_us = micros();
  if ((uint32_t)(now_us - last_sample_us) < SAMPLE_INTERVAL_US) {
    delay(1);  // Beri napas ke Core 0 (stack Wi-Fi & OTA) + hemat daya CPU
    return;
  }
  // Hindari catch-up burst jika pengiriman HTTP/OTA sempat memakan > 20 ms
  if ((uint32_t)(now_us - last_sample_us) > (SAMPLE_INTERVAL_US * 3)) {
    last_sample_us = now_us;
  } else {
    last_sample_us += SAMPLE_INTERVAL_US;
  }
  uint32_t now_ms = millis();

  // Reconnect Wi-Fi non-blocking bila sempat terputus
  if (WiFi.status() != WL_CONNECTED && (now_ms - last_wifi_check_ms) >= WIFI_RETRY_MS) {
    last_wifi_check_ms = now_ms;
    WiFi.reconnect();
  }

  GY87Sample s;
  if (!gy87.read(s)) {
    return;
  }

  // Update sensor Heartbeat setiap 20 ms dengan Inertial Gating dari GY-87
  heartbeat.update(s.acc_mag, now_ms);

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

    if (is_sos && (now_ms - last_sos_ms >= SOS_COOLDOWN_MS || last_sos_ms == 0)) {
      last_sos_ms = now_ms;
      last_telemetry_ms = now_ms;
      triggerLocalAlert();
      sendToFirebase(true, prob_sos, inference_ms, bpm, bpm_valid, s);
    } else {
      if (!is_sos) {
        digitalWrite(PIN_LED_SOS, LOW);
        digitalWrite(PIN_VIBRATION, LOW);
      }
      // Telemetri rutin tiap 5 detik agar status perangkat tetap ONLINE di Firebase
      if (now_ms - last_telemetry_ms >= TELEMETRY_INTERVAL_MS) {
        last_telemetry_ms = now_ms;
        sendToFirebase(false, prob_sos, inference_ms, bpm, bpm_valid, s);
      }
    }
  }
}
