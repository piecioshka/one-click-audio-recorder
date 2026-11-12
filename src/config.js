const path = require("path");
const { app } = require("electron");

const root = app.isPackaged ? process.resourcesPath : app.getAppPath();
const iconsDir = path.join(root, "icons");

module.exports = {
  appName: "OneClick Audio Recorder",
  debugLogs: process.env.RECORDER_DEBUG === "1",
  // Electron has no headless flag. The end-to-end tests set this, so no
  // window, tray icon or Dock icon ever shows up on the screen.
  headless: process.env.ONE_CLICK_RECORDER_HEADLESS === "1",
  // Tests and screenshots keep their data here instead of the real userData.
  isolatedUserData: process.env.ONE_CLICK_RECORDER_USER_DATA || null,
  trayIconPath: path.join(iconsDir, "tray-icon.png"),
  trayRecordingIconPath: path.join(iconsDir, "tray-icon-recording.png"),
};
