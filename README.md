# Guru Notch v2.0 (Desktop Windows)

Aplikasi kapsul **Dynamic Island** bergaya *Dark Modern* yang ringan, penuh warna, ringkas, dan selalu berada di posisi tengah atas layar (*Always On Top*).

## Fitur Utama
- **Kapsul Ringkas & Click-Through:** Area transparan di sekitar kapsul tembus klik, sehingga tidak mengganggu tab browser maupun kendali game. Tersedia ukuran **Ultra Mini (30px)**, **Ringkas (36px)**, dan **Nyaman (42px)**.
- **Always On Top Mode Game:** Menggunakan level topmost tertinggi Windows (`screen-saver`) + pengawasan berkala tanpa mencuri fokus (*non-focusable* saat mode kapsul).
- **Jadwal Sholat Offline (Kemenag RI):** Ambil jadwal 1 bulan penuh sekali klik, lalu otomatis tersimpan di komputer (`%APPDATA%\guru-notch\GuruNotchData\guru-notch-data.json`) agar tetap tampil meski tanpa koneksi internet.
- **Jadwal Mengajar & To-Do Berkedip:** Dilengkapi efek kedip gradasi warna-warni elegan dan bunyi notifikasi *chime* lembut (100% offline via Web Audio API).
- **Shortcut Cepat:**
  - `Ctrl + Shift + G` — Sembunyikan / Tampilkan Notch
  - `Ctrl + Shift + N` — Buka / Tutup Panel Detail
  - `Esc` — Tutup Panel Detail ke kapsul mini

## Cara Menjalankan atau Membuat File `.exe`

### Opsi 1: Langsung di Laptop Windows (Butuh Node.js LTS)
1. Ekstrak folder `GuruNotch-Desktop`.
2. Klik dua kali **`jalankan-langsung.bat`** untuk langsung memakai aplikasinya, **atau**
3. Klik dua kali **`build-installer.bat`** untuk menghasilkan **`dist\GuruNotch-Setup.exe`** dan **`dist\GuruNotch-Portable.exe`**.

### Opsi 2: Build Otomatis lewat GitHub Actions (Tanpa Install Node.js)
1. Unggah isi folder `GuruNotch-Desktop` ke repositori GitHub Anda.
2. Buka tab **Actions** → pilih **Build Guru Notch Windows EXE** → klik **Run workflow**.
3. Unduh `GuruNotch-Setup.exe` dan `GuruNotch-Portable.exe` di bagian **Artifacts**.

## Catatan Penting untuk Game Fullscreen
- **Borderless Windowed / Windowed Fullscreen:** Guru Notch akan tampil mulus di atas layar game tanpa pernah membuat game *minimize*.
- **Exclusive Fullscreen (DirectX klasik):** Windows secara sistem memblokir semua jendela desktop di atas mode *Exclusive Fullscreen* (kecuali *overlay* yang menyuntikkan DLL ke DirectX). Agar Guru Notch tetap terlihat saat bermain game lawas, ubah pengaturan tampilan game ke **Windowed / Borderless Fullscreen** (atau gunakan kombinasi `Alt + Enter` / aplikasi *Borderless Gaming*).
