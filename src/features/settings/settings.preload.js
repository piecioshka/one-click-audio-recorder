const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("settingsBridge", {
  platform: process.platform,
  appInfo: () => ipcRenderer.invoke("settings:app-info"),
  locations: () => ipcRenderer.invoke("settings:locations"),
  revealLocation: (target) => ipcRenderer.invoke("settings:reveal-location", target),
  openAtLogin: () => ipcRenderer.invoke("settings:open-at-login"),
  setOpenAtLogin: (enabled) => ipcRenderer.invoke("settings:set-open-at-login", enabled),
  uninstall: () => ipcRenderer.invoke("settings:uninstall"),
});
