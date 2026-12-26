@echo off
title Guru Notch - Build Installer EXE
echo ============================================
echo   GURU NOTCH v2.0 - Build Windows Installer
echo ============================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js belum terpasang di Windows Anda.
  echo Unduh Node.js LTS di https://nodejs.org lalu coba lagi.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo [1/2] Mengunduh dependensi Electron & Builder...
  call npm install
)
echo [2/2] Membuat GuruNotch-Setup.exe dan GuruNotch-Portable.exe...
call npm run build:all
echo.
if exist "dist\GuruNotch-Setup.exe" (
  echo [BERHASIL] File siap dipakai di folder "dist":
  echo   - dist\GuruNotch-Setup.exe (Installer)
  echo   - dist\GuruNotch-Portable.exe (Langsung jalan tanpa install)
  explorer dist
) else (
  echo [GAGAL] Terjadi kendala saat build. Cek pesan error di atas.
)
pause
