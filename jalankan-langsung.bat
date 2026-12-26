@echo off
title Guru Notch - Jalankan Langsung
echo ============================================
echo   GURU NOTCH v2.0 - Mode Desktop Langsung
echo ============================================
where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js belum terpasang di Windows Anda.
  echo Unduh Node.js LTS di https://nodejs.org lalu coba lagi.
  pause
  exit /b 1
)
if not exist "node_modules" (
  echo Mengunduh dependensi Electron pertama kali...
  call npm install
)
echo Menjalankan Guru Notch...
call npm start
