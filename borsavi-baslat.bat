@echo off
chcp 65001 >nul
title Borsavi
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadı. https://nodejs.org adresinden Node.js 26 LTS kur, sonra yeniden dene.
  goto son
)
if not exist ".env" (
  echo .env dosyası yok. .env.example dosyasını .env adıyla kopyalayıp API anahtarlarını gir.
  goto son
)

rem 3000 portu: 0 = Borsavi zaten açık, 1 = boş, 2 = başka bir program kullanıyor
powershell -NoProfile -Command "if (-not (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)) { exit 1 }; try { $r = Invoke-WebRequest http://localhost:3000 -UseBasicParsing -TimeoutSec 20; if ($r.Content -match 'Borsavi') { exit 0 } } catch {}; exit 2"
if errorlevel 2 (
  echo 3000 portunu başka bir program kullanıyor. Onu kapatıp yeniden dene.
  goto son
)
if not errorlevel 1 (
  echo Borsavi zaten açık, tarayıcıda açılıyor.
  start "" http://localhost:3000
  exit /b 0
)

if not exist "node_modules" (
  echo İlk açılış: gerekli paketler kuruluyor, birkaç dakika sürebilir.
  call npm install
  if errorlevel 1 goto son
)

echo Borsavi başlatılıyor, hazır olunca tarayıcıda açılacak.
echo Bu pencere açık kaldıkça çalışır. Kapatmak için pencereyi kapat.
echo.
start "" /b powershell -NoProfile -Command "for ($i = 0; $i -lt 120; $i++) { Start-Sleep -Milliseconds 500; try { $null = Invoke-WebRequest http://localhost:3000 -UseBasicParsing -TimeoutSec 20; Start-Process http://localhost:3000; exit } catch {} }"
call npm run dev -- --port 3000

:son
echo.
pause
