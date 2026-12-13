/*
 * Smart SOS Gesture Wristband — TinyML Feature Extraction (C++ Zero-Dependency)
 * Target: ESP32-S3 SuperMini + GY-87 (MPU6050 6-axis IMU + HMC5883L Magnetometer)
 *
 * 1:1 identik dengan `src/features.py` (38 fitur statistik ringan: 6-axis IMU + Roll/Pitch).
 * Tidak memerlukan library eksternal selain <math.h> dan <stddef.h>.
 */

#ifndef SOS_FEATURES_H
#define SOS_FEATURES_H

#include <math.h>
#include <stddef.h>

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

#endif  // SOS_FEATURES_H
