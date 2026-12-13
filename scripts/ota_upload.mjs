import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SKETCH_DIR = path.join(ROOT, 'firmware_ai', 'esp32_s3_sos_all_in_one');
const BUILD_DIR = path.join(SKETCH_DIR, 'build');
const BIN_PATH = path.join(BUILD_DIR, 'esp32_s3_sos_all_in_one.ino.bin');

const FQBN = 'esp32:esp32:esp32s3:CDCOnBoot=cdc';
const OTA_HOST_DEFAULT = 'helpband-wristband-01.local';
const OTA_PORT = '3232';
const OTA_AUTH = 'helpband-ota';
const ESP32_MAC = '90-da-72-46-f6-58';
const TARGET_SSID = 'gelang-mas-alip-euy';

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

function findPython() {
  const venvPy = path.join(ROOT, '.venv', 'Scripts', 'python.exe');
  if (fs.existsSync(venvPy)) return venvPy;
  return 'python';
}

function findEspotaPy() {
  const roots = [
    path.join(ARDUINO_PACKAGES_DIR, 'esp32', 'hardware', 'esp32'),
    path.join(LOCAL_APPDATA, 'Arduino15', 'packages', 'esp32', 'hardware', 'esp32'),
  ];
  for (const base of roots) {
    if (!fs.existsSync(base)) continue;
    const versions = fs.readdirSync(base).sort().reverse();
    for (const ver of versions) {
      const candidate = path.join(base, ver, 'tools', 'espota.py');
      if (fs.existsSync(candidate)) return candidate;
    }
  }
  return null;
}

function getCurrentWifiSsid() {
  try {
    const out = execFileSync('netsh', ['wlan', 'show', 'interfaces'], { encoding: 'utf8' });
    const match = out.match(/^\s*SSID\s*:\s*(.+)$/m);
    return match ? match[1].trim() : null;
  } catch {
    return null;
  }
}

function findIpByMac(mac) {
  try {
    const out = execFileSync('arp', ['-a'], { encoding: 'utf8' });
    const re = new RegExp(`(\\d+\\.\\d+\\.\\d+\\.\\d+)\\s+${mac}`, 'i');
    const m = out.match(re);
    return m ? m[1] : null;
  } catch {
    return null;
  }
}

function canPing(host) {
  const res = spawnSync('ping', ['-n', '1', '-w', '1200', host], { stdio: 'ignore' });
  return res.status === 0;
}

function compileFirmware() {
  if (!fs.existsSync(ARDUINO_CLI)) {
    console.error(`[ERROR] arduino-cli tidak ditemukan di: ${ARDUINO_CLI}`);
    process.exit(1);
  }

  console.log('\n[1/2] Meng-compile firmware ESP32-S3...');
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
    const res = spawnSync(
      ARDUINO_CLI,
      ['compile', '--fqbn', FQBN, '--output-dir', BUILD_DIR, SKETCH_DIR],
      { stdio: 'inherit', env }
    );
    if (res.status !== 0) {
      console.error('\n[ERROR] Compile gagal! Periksa error di atas.');
      process.exit(res.status || 1);
    }
  } finally {
    if (needsRename && fs.existsSync(TEMP_PACKAGES_DIR)) {
      fs.renameSync(TEMP_PACKAGES_DIR, ARDUINO_PACKAGES_DIR);
    }
  }
  console.log('[OK] Compile selesai!');
}

function main() {
  const args = process.argv.slice(2);
  const noBuild = args.includes('--no-build') || args.includes('-n');
  const customHost = args.find((a) => !a.startsWith('-')) || null;

  const ssid = getCurrentWifiSsid();
  console.log(`=== HelpBand OTA Uploader (Wi-Fi) ===`);
  console.log(`Wi-Fi laptop saat ini : ${ssid || '(tidak terdeteksi)'}`);
  if (ssid && ssid.toLowerCase() !== TARGET_SSID.toLowerCase()) {
    console.log(`[WARN] ESP32-S3 disetel ke Wi-Fi "${TARGET_SSID}". Pastikan laptop satu jaringan dengan ESP32-S3!`);
  }

  if (!noBuild) {
    compileFirmware();
  } else {
    console.log('[1/2] Melewati compile (--no-build), memakai binary terakhir.');
  }

  if (!fs.existsSync(BIN_PATH)) {
    console.error(`[ERROR] File binary tidak ditemukan: ${BIN_PATH}`);
    console.error('Jalankan "npm run uw" tanpa --no-build untuk compile terlebih dahulu.');
    process.exit(1);
  }

  const espota = findEspotaPy();
  if (!espota) {
    console.error('[ERROR] espota.py tidak ditemukan di instalasi core ESP32.');
    process.exit(1);
  }

  let target = customHost || OTA_HOST_DEFAULT;
  if (!customHost && !canPing(target)) {
    if (canPing('192.168.4.1')) {
      console.log(`[INFO] Mode AP ESP32-S3 terdeteksi, memakai IP: 192.168.4.1`);
      target = '192.168.4.1';
    } else {
      const arpIp = findIpByMac(ESP32_MAC);
      if (arpIp) {
        console.log(`[INFO] ${target} tidak merespons mDNS, memakai IP dari ARP: ${arpIp}`);
        target = arpIp;
      } else {
        console.error(`\n[ERROR] ESP32-S3 (${OTA_HOST_DEFAULT} / 192.168.4.1) tidak ditemukan di jaringan "${ssid || '-'}".`);
        console.error('Pastikan:');
        console.error(`  1. Gelang ESP32-S3 menyala dan memancarkan / terhubung ke Wi-Fi "${TARGET_SSID}".`);
        console.error(`  2. Laptop sudah terhubung ke Wi-Fi "${TARGET_SSID}".`);
        console.error('  3. Atau langsung sebutkan IP-nya: npm run uw -- 192.168.4.1 --no-build');
        process.exit(1);
      }
    }
  }

  console.log(`\n[2/2] Meng-upload OTA ke ${target}:${OTA_PORT} ...`);
  const py = findPython();
  const otaArgs = [
    espota,
    '-i', target,
    '-p', OTA_PORT,
    '-a', OTA_AUTH,
    '-f', BIN_PATH,
    '--progress',
  ];

  const upload = spawnSync(py, otaArgs, { stdio: 'inherit' });
  if (upload.status !== 0) {
    console.error('\n[ERROR] Upload OTA gagal! Pastikan firewall Windows mengizinkan Python / jaringan lokal, dan gelang tidak sedang sleep/offline.');
    process.exit(upload.status || 1);
  }

  console.log('\n[SUKSES] Firmware berhasil di-upload via OTA! ESP32-S3 sedang restart...');
}

main();
