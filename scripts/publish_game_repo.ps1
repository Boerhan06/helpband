param(
    [string]$RepoName = "helpband-signal-match",
    [string]$TargetDir = "d:\Projek\2026\helpband-signal-match",
    [switch]$Private
)

$ErrorActionPreference = "Stop"
$SourceDir = Join-Path $PSScriptRoot "..\src\booth_game" | Resolve-Path

Write-Host "=== 1. Menyiapkan folder repo terpisah: $TargetDir ===" -ForegroundColor Cyan
New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null

$files = @(
    "server.py",
    "index.html",
    "phone.html",
    "reference_waveforms.json",
    "bg_world.jpg",
    "logo_title.png",
    "btn_sand.png",
    "btn_crimson.png",
    "btn_moss.png",
    "card_tablet.png",
    "arena_hud.png",
    "arena_board.png",
    "bgm.mp3"
)

foreach ($f in $files) {
    $srcFile = Join-Path $SourceDir $f
    if (Test-Path $srcFile) {
        Copy-Item $srcFile -Destination (Join-Path $TargetDir $f) -Force
    } else {
        Write-Warning "File tidak ditemukan: $srcFile"
    }
}

# Buat requirements.txt
@"
pyserial>=3.5
"@ | Set-Content -Path (Join-Path $TargetDir "requirements.txt") -Encoding UTF8

# Buat .gitignore (jangan upload private key SSL & skor lokal)
@"
__pycache__/
*.pyc
.venv/
cert.pem
key.pem
leaderboard.json
"@ | Set-Content -Path (Join-Path $TargetDir ".gitignore") -Encoding UTF8

# Buat README.md
@"
# HelpBand Signal Match

Game interaktif pameran untuk proyek **HelpBand (Smart SOS Gesture Wristband)**. Peserta meniru 8 pola sinyal IMU asli (Gyroscope ``|ω|`` & Accelerometer ``|a|``) secara *real-time* menggunakan gelang **ESP32-S3** (USB/Wi-Fi), **Gyro HP** (via HTTPS), atau **Mode Simulasi**.

## Cara Menjalankan

```powershell
# 1. Install dependency (untuk mode Gelang USB)
pip install -r requirements.txt

# 2. Jalankan server game
python server.py
```

- Layar Booth (Laptop): ``http://localhost:8765/``
- Controller Gyro HP (opsional, buat sertifikat SSL lokal dulu jika perlu): ``https://<IP-Laptop>:8443/phone``

## Fitur Utama
- **Dual Live Telemetry Charts:** Grafik Target (rujukan 5 detik) & Grafik Real-Time (20 Hz).
- **8 Variasi Gerakan:** *Triple Wrist Twist (SOS)*, *Tepuk Tangan*, *Melambai*, *Berjalan*, *Makan*, *Menulis*, *Mengetik*, dan *Diam*.
- **Mode Arcade (3 Ronde) & Mode Latihan:** Penilaian kemiripan pola (*cross-correlation* + energi), Grade ``S/A/B/C``, efek suara, konfeti, dan Leaderboard JSON persisten.
"@ | Set-Content -Path (Join-Path $TargetDir "README.md") -Encoding UTF8

Write-Host "=== 2. Inisialisasi Git & Commit ===" -ForegroundColor Cyan
Push-Location $TargetDir
try {
    if (-not (Test-Path ".git")) {
        git init
    }
    git branch -M main
    git add .
    git commit -m "Initial commit: HelpBand Signal Match Booth Game"

    Write-Host "=== 3. Cek login GitHub CLI (gh) ===" -ForegroundColor Cyan
    gh auth status 2>$null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Belum login GitHub CLI, menjalankan gh auth login..." -ForegroundColor Yellow
        gh auth login
    }

    $vis = if ($Private) { "--private" } else { "--public" }
    Write-Host "=== 4. Membuat & push repo '$RepoName' ($vis) ke GitHub ===" -ForegroundColor Cyan
    gh repo create $RepoName $vis --source=. --remote=origin --push

    Write-Host "`nSELESAI! Repo berhasil dibuat dan di-upload ke GitHub." -ForegroundColor Green
} finally {
    Pop-Location
}
