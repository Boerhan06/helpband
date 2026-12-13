import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SKETCH_DIR = path.join(ROOT, 'firmware_ai', 'esp32_s3_sos_all_in_one');
const BUILD_DIR = path.join(SKETCH_DIR, 'build');
const FQBN = 'esp32:esp32:esp32s3:CDCOnBoot=cdc';

const LOCAL_APPDATA = process.env.LOCALAPPDATA || '';
const ARDUINO_CLI = path.join(
  LOCAL_APPDATA,
  'Programs',
  'Arduino IDE',
  'resources',
  'app',
  'lib',
  'backend',
  'resources',
  'arduino-cli.exe'
);
const DEV_CACHE = 'D:\\RapihMoved\\DevCache';
const ARDUINO_PACKAGES_DIR = path.join(DEV_CACHE, 'ArduinoPackages');
const TEMP_PACKAGES_DIR = path.join(DEV_CACHE, 'packages');

function detectComPort() {
  try {
    const out = execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        "Get-CimInstance Win32_PnPEntity | Where-Object { $_.Name -match 'COM\\d+' } | Select-Object -ExpandProperty Name",
      ],
      { encoding: 'utf8' }
    );
    const lines = out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // Prioritaskan USB Serial Device / ESP32 / CH340 / CP210x
    const preferred = lines.find((l) => /USB Serial|JTAG|CP210|CH340|ESP32/i.test(l)) || lines[0];
    if (preferred) {
      const m = preferred.match(/(COM\d+)/i);
      if (m) return { port: m[1].toUpperCase(), label: preferred };
    }
  } catch {
    // Fallback ke COM3
  }
  return null;
}

function main() {
  const args = process.argv.slice(2);
  const noBuild = args.includes('--no-build') || args.includes('-n');
  const customPort = args.find((a) => /^COM\d+$/i.test(a))?.toUpperCase() || null;

  console.log('=== HelpBand USB Uploader (ESP32-S3) ===');

  if (!fs.existsSync(ARDUINO_CLI)) {
    console.error(`[ERROR] arduino-cli tidak ditemukan di: ${ARDUINO_CLI}`);
    process.exit(1);
  }

  let port = customPort;
  if (!port) {
    const detected = detectComPort();
    if (!detected) {
      console.error('[ERROR] Tidak ada port COM yang terdeteksi!');
      console.error('Pastikan kabel USB-C data sudah tercolok ke ESP32-S3, atau sebutkan manual: npm run uu -- COM3');
      process.exit(1);
    }
    port = detected.port;
    console.log(`Port terdeteksi : ${detected.label}`);
  } else {
    console.log(`Port dipilih    : ${port}`);
  }

  const hasMovedPackages = fs.existsSync(ARDUINO_PACKAGES_DIR);
  const alreadyRenamed = fs.existsSync(TEMP_PACKAGES_DIR);
  const needsRename = hasMovedPackages && !alreadyRenamed;
  const env = { ...process.env };
  if (needsRename) {
    fs.renameSync(ARDUINO_PACKAGES_DIR, TEMP_PACKAGES_DIR);
    env.ARDUINO_DIRECTORIES_DATA = DEV_CACHE;
  } else if (alreadyRenamed) {
    env.ARDUINO_DIRECTORIES_DATA = DEV_CACHE;
  }

  try {
    if (!noBuild) {
      console.log('\n[1/2] Meng-compile firmware ESP32-S3...');
      const comp = spawnSync(
        ARDUINO_CLI,
        ['compile', '--fqbn', FQBN, '--output-dir', BUILD_DIR, SKETCH_DIR],
        { stdio: 'inherit', env }
      );
      if (comp.status !== 0) {
        console.error('\n[ERROR] Compile gagal!');
        process.exit(comp.status || 1);
      }
      console.log('[OK] Compile selesai!');
    } else {
      console.log('[1/2] Melewati compile (--no-build), memakai binary terakhir di folder build.');
    }

    console.log(`\n[2/2] Meng-upload ke ESP32-S3 via USB (${port})...`);
    const uploadArgs = ['upload', '-p', port, '--fqbn', FQBN, '--input-dir', BUILD_DIR];

    const up = spawnSync(ARDUINO_CLI, uploadArgs, { stdio: 'inherit', env });
    if (up.status !== 0) {
      console.error(`\n[ERROR] Upload USB ke ${port} gagal! Tutup Serial Monitor/Arduino IDE jika sedang terbuka, lalu coba lagi.`);
      process.exit(up.status || 1);
    }
  } finally {
    if (needsRename && fs.existsSync(TEMP_PACKAGES_DIR)) {
      fs.renameSync(TEMP_PACKAGES_DIR, ARDUINO_PACKAGES_DIR);
    }
  }

  console.log(`\n[SUKSES] Firmware berhasil di-upload ke ESP32-S3 (${port})!`);
}

main();
