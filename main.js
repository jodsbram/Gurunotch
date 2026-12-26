const { app, BrowserWindow, ipcMain, screen, Tray, Menu, globalShortcut, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');

const WIN_WIDTH = 460;
const WIN_HEIGHT = 600;

let mainWindow = null;
let tray = null;
let isExpanded = false;
let aggressiveTopmost = true;
let topmostTimer = null;
let selectedDisplayIndex = 0;

// Mencegah aplikasi terbuka ganda
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (!mainWindow.isVisible()) mainWindow.showInactive();
      enforceTopmost();
    }
  });
}

function getDataFilePath() {
  const dir = path.join(app.getPath('userData'), 'GuruNotchData');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, 'guru-notch-data.json');
}

function loadUserData() {
  try {
    const file = getDataFilePath();
    if (fs.existsSync(file)) {
      const raw = fs.readFileSync(file, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Gagal membaca data:', err);
  }
  return null;
}

function saveUserData(data) {
  try {
    const file = getDataFilePath();
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf-8');
    return { ok: true };
  } catch (err) {
    console.error('Gagal menyimpan data:', err);
    return { ok: false, error: err.message };
  }
}

function getTargetDisplay() {
  const displays = screen.getAllDisplays();
  if (!displays || displays.length === 0) return screen.getPrimaryDisplay();
  if (selectedDisplayIndex >= displays.length) selectedDisplayIndex = 0;
  return displays[selectedDisplayIndex];
}

function positionWindowTopCenter() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const display = getTargetDisplay();
  // Pakai display.bounds (bukan workArea) agar tetap menempel tepat di tepi atas saat game fullscreen
  const { x, y, width } = display.bounds;
  const targetX = Math.round(x + (width - WIN_WIDTH) / 2);
  const targetY = Math.round(y);
  mainWindow.setBounds({
    x: targetX,
    y: targetY,
    width: WIN_WIDTH,
    height: WIN_HEIGHT
  });
}

function enforceTopmost() {
  if (!mainWindow || mainWindow.isDestroyed() || !mainWindow.isVisible()) return;
  try {
    // Level 'screen-saver' + relativeLevel 1 adalah tingkat topmost tertinggi di Windows
    mainWindow.setAlwaysOnTop(true, 'screen-saver', 1);
    mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    if (!isExpanded) {
      mainWindow.moveTop();
    }
  } catch (e) {
    // Abaikan error transisi layar
  }
}

function startTopmostWatcher() {
  if (topmostTimer) clearInterval(topmostTimer);
  topmostTimer = setInterval(() => {
    if (aggressiveTopmost) {
      enforceTopmost();
    }
  }, 1500);
}

function createWindow() {
  const saved = loadUserData();
  if (saved && saved.settings && typeof saved.settings.aggressiveTopmost === 'boolean') {
    aggressiveTopmost = saved.settings.aggressiveTopmost;
  }

  mainWindow = new BrowserWindow({
    width: WIN_WIDTH,
    height: WIN_HEIGHT,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    focusable: false,
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  });

  positionWindowTopCenter();
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    // Tampilkan tanpa mencuri fokus jendela aktif / game
    mainWindow.showInactive();
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    enforceTopmost();
    startTopmostWatcher();
  });

  // Jika panel detail sedang terbuka lalu user klik di luar (ke game/aplikasi lain), otomatis lipat ke kapsul mini
  mainWindow.on('blur', () => {
    if (isExpanded && mainWindow && !mainWindow.isDestroyed()) {
      isExpanded = false;
      mainWindow.setFocusable(false);
      mainWindow.setIgnoreMouseEvents(true, { forward: true });
      mainWindow.webContents.send('force-collapse');
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Sesuaikan posisi otomatis saat resolusi monitor berubah (misal saat buka/tutup game)
  screen.on('display-metrics-changed', () => {
    positionWindowTopCenter();
    enforceTopmost();
  });
  screen.on('display-added', () => {
    positionWindowTopCenter();
    rebuildTrayMenu();
  });
  screen.on('display-removed', () => {
    positionWindowTopCenter();
    rebuildTrayMenu();
  });
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  const trayIcon = nativeImage.createFromPath(iconPath);
  tray = new Tray(trayIcon);
  tray.setToolTip('Guru Notch — Always On Top');
  rebuildTrayMenu();

  tray.on('click', () => {
    if (!mainWindow) return;
    if (!mainWindow.isVisible()) {
      mainWindow.showInactive();
      enforceTopmost();
    } else {
      mainWindow.webContents.send('toggle-expand');
    }
  });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const displays = screen.getAllDisplays();
  const displaySubmenu = displays.map((d, idx) => ({
    label: `Monitor ${idx + 1} (${d.bounds.width}×${d.bounds.height})${d.id === screen.getPrimaryDisplay().id ? ' — Utama' : ''}`,
    type: 'radio',
    checked: idx === selectedDisplayIndex,
    click: () => {
      selectedDisplayIndex = idx;
      positionWindowTopCenter();
      enforceTopmost();
    }
  }));

  const loginSettings = app.getLoginItemSettings();

  const menu = Menu.buildFromTemplate([
    {
      label: 'Guru Notch v2.0',
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Buka / Tutup Panel Detail (Ctrl+Shift+N)',
      click: () => {
        if (!mainWindow) return;
        if (!mainWindow.isVisible()) mainWindow.showInactive();
        mainWindow.webContents.send('toggle-expand');
      }
    },
    {
      label: 'Tampilkan / Sembunyikan Notch (Ctrl+Shift+G)',
      click: () => toggleVisibility()
    },
    {
      label: 'Reset Posisi Tengah Atas',
      click: () => {
        positionWindowTopCenter();
        enforceTopmost();
      }
    },
    { type: 'separator' },
    {
      label: 'Mode Game Fullscreen (Topmost Agresif)',
      type: 'checkbox',
      checked: aggressiveTopmost,
      click: (item) => {
        aggressiveTopmost = item.checked;
        if (aggressiveTopmost) enforceTopmost();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('topmost-changed', aggressiveTopmost);
        }
      }
    },
    {
      label: 'Pilih Monitor',
      submenu: displaySubmenu
    },
    {
      label: 'Jalankan Otomatis Saat Windows Menyala',
      type: 'checkbox',
      checked: !!loginSettings.openAtLogin,
      click: (item) => {
        app.setLoginItemSettings({ openAtLogin: item.checked });
      }
    },
    { type: 'separator' },
    {
      label: 'Keluar Guru Notch',
      click: () => {
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(menu);
}

function toggleVisibility() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isVisible()) {
    isExpanded = false;
    mainWindow.setFocusable(false);
    mainWindow.webContents.send('force-collapse');
    mainWindow.hide();
  } else {
    mainWindow.showInactive();
    positionWindowTopCenter();
    enforceTopmost();
  }
}

// Fetch jadwal sholat 1 bulan penuh dari Aladhan API (Metode 20 = Kemenag RI)
function fetchPrayerMonth(city, year, month) {
  return new Promise((resolve, reject) => {
    const cleanCity = encodeURIComponent((city || 'Tangerang Selatan').trim());
    const url = `https://api.aladhan.com/v1/calendarByCity/${year}/${month}?city=${cleanCity}&country=Indonesia&method=20`;

    const req = https.get(url, { timeout: 12000 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          if (res.statusCode !== 200) {
            return reject(new Error(`Server merespons status ${res.statusCode}`));
          }
          const json = JSON.parse(body);
          if (!json || json.code !== 200 || !Array.isArray(json.data)) {
            return reject(new Error('Format data jadwal sholat tidak valid'));
          }

          const daysMap = {};
          const cleanTime = (str) => (str || '00:00').split(' ')[0].trim();

          for (const item of json.data) {
            const gDate = item.date && item.date.gregorian;
            const hDate = item.date && item.date.hijri;
            if (!gDate || !item.timings) continue;

            // Format YYYY-MM-DD
            const parts = gDate.date.split('-'); // DD-MM-YYYY
            if (parts.length !== 3) continue;
            const key = `${parts[2]}-${parts[1]}-${parts[0]}`;

            daysMap[key] = {
              Subuh: cleanTime(item.timings.Fajr),
              Dzuhur: cleanTime(item.timings.Dhuhr),
              Ashar: cleanTime(item.timings.Asr),
              Maghrib: cleanTime(item.timings.Maghrib),
              Isya: cleanTime(item.timings.Isha),
              hijri: hDate ? `${hDate.day} ${hDate.month.en} ${hDate.year} H` : ''
            };
          }

          resolve({
            ok: true,
            city: (city || 'Tangerang Selatan').trim(),
            monthKey: `${year}-${String(month).padStart(2, '0')}`,
            fetchedAt: new Date().toISOString(),
            days: daysMap
          });
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Koneksi timeout (cek internet Anda)'));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

// IPC Handlers
ipcMain.on('set-ignore-mouse', (_event, ignore) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (ignore && !isExpanded) {
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
  } else {
    mainWindow.setIgnoreMouseEvents(false);
  }
});

ipcMain.on('set-expanded', (_event, expanded) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  isExpanded = !!expanded;
  if (isExpanded) {
    mainWindow.setIgnoreMouseEvents(false);
    mainWindow.setFocusable(true);
    mainWindow.show();
    mainWindow.focus();
    enforceTopmost();
  } else {
    mainWindow.blur();
    mainWindow.setFocusable(false);
    mainWindow.setIgnoreMouseEvents(true, { forward: true });
    enforceTopmost();
  }
});

ipcMain.on('set-topmost-aggressive', (_event, enabled) => {
  aggressiveTopmost = !!enabled;
  if (aggressiveTopmost) enforceTopmost();
  rebuildTrayMenu();
});

ipcMain.handle('load-data', () => {
  return loadUserData();
});

ipcMain.handle('save-data', (_event, data) => {
  return saveUserData(data);
});

ipcMain.handle('fetch-prayer-month', async (_event, { city, year, month }) => {
  try {
    return await fetchPrayerMonth(city, year, month);
  } catch (err) {
    return { ok: false, error: err.message || 'Gagal mengambil jadwal sholat' };
  }
});

ipcMain.handle('get-autostart', () => {
  return !!app.getLoginItemSettings().openAtLogin;
});

ipcMain.handle('set-autostart', (_event, enabled) => {
  app.setLoginItemSettings({ openAtLogin: !!enabled });
  rebuildTrayMenu();
  return !!app.getLoginItemSettings().openAtLogin;
});

ipcMain.on('hide-app', () => {
  toggleVisibility();
});

ipcMain.on('quit-app', () => {
  app.quit();
});

app.whenReady().then(() => {
  createWindow();
  createTray();

  globalShortcut.register('CommandOrControl+Shift+G', () => {
    toggleVisibility();
  });

  globalShortcut.register('CommandOrControl+Shift+N', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (!mainWindow.isVisible()) mainWindow.showInactive();
    mainWindow.webContents.send('toggle-expand');
  });
});

app.on('will-quit', () => {
  if (topmostTimer) clearInterval(topmostTimer);
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  // Tetap jalan di tray kecuali keluar eksplisit
});
