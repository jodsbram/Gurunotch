const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('guruNotchAPI', {
  setIgnoreMouse: (ignore) => ipcRenderer.send('set-ignore-mouse', ignore),
  setExpanded: (expanded) => ipcRenderer.send('set-expanded', expanded),
  setTopmostAggressive: (enabled) => ipcRenderer.send('set-topmost-aggressive', enabled),
  loadData: () => ipcRenderer.invoke('load-data'),
  saveData: (data) => ipcRenderer.invoke('save-data', data),
  fetchPrayerMonth: (city, year, month) => ipcRenderer.invoke('fetch-prayer-month', { city, year, month }),
  getAutoStart: () => ipcRenderer.invoke('get-autostart'),
  setAutoStart: (enabled) => ipcRenderer.invoke('set-autostart', enabled),
  hideApp: () => ipcRenderer.send('hide-app'),
  quitApp: () => ipcRenderer.send('quit-app'),
  onToggleExpand: (cb) => ipcRenderer.on('toggle-expand', () => cb()),
  onForceCollapse: (cb) => ipcRenderer.on('force-collapse', () => cb()),
  onTopmostChanged: (cb) => ipcRenderer.on('topmost-changed', (_e, val) => cb(val))
});
