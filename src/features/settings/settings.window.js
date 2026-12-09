// The settings window, opened from the tray menu: whether the app starts with
// the system (General), where it keeps its files (Data), how to remove it
// (Uninstall) and which build runs (About).
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const { appName, headless, isolatedUserData } = require("../../config");
const {
  appLocations,
  bundlePath,
  formatBuild,
  readBuildInfo,
  trashFolderName,
  trashLayout,
  uninstallTargets,
} = require("../app-info");
const { initLoginItem, isAvailable, isOpenAtLogin, setOpenAtLogin } = require("./login-item");

// The build does not change while the app runs.
const build = formatBuild(readBuildInfo(path.join(__dirname, "..", "..")));

let window = null;
let opening = null;
let beforeUninstall = () => {};

// The bundle of the installed app; a development run uses Electron's own
// bundle, which is not the app's.
function installedBundle() {
  return app.isPackaged ? bundlePath(app.getPath("exe")) : null;
}

function appInfo() {
  return {
    version: app.getVersion(),
    build,
    canUninstall: installedBundle() !== null,
    canOpenAtLogin: isAvailable(),
  };
}

// Folders and files of the app that exist on this computer.
function locations() {
  return appLocations({
    home: os.homedir(),
    bundle: installedBundle(),
    dataDir: app.getPath("userData"),
    // Only macOS has the Library locations.
    isolated: Boolean(isolatedUserData) || process.platform !== "darwin",
    exists: fs.existsSync,
  });
}

// Shows one of the app's locations in Finder; any other path is refused.
function revealLocation(target) {
  if (!locations().some((location) => location.path === target)) {
    throw new TypeError("unknown location");
  }

  shell.showItemInFolder(target);
  return true;
}

// Gathers the targets in one dated folder and moves that folder to the
// Trash, so the Trash shows a single item. A target on another volume cannot
// be renamed into the folder and goes to the Trash on its own.
async function trashTogether(targets) {
  const staging = await fs.promises.mkdtemp(path.join(app.getPath("temp"), "recorder-uninstall-"));
  const folder = path.join(staging, trashFolderName(appName, new Date()));

  for (const { source, destination } of trashLayout(targets, os.homedir(), folder)) {
    try {
      await fs.promises.mkdir(path.dirname(destination), { recursive: true });
      await fs.promises.rename(source, destination);
    } catch (_error) {
      await shell.trashItem(source);
    }
  }

  if (fs.existsSync(folder)) {
    await shell.trashItem(folder);
  }

  await fs.promises.rm(staging, { recursive: true, force: true });
}

async function confirmUninstall() {
  const { response } = await dialog.showMessageBox(window, {
    type: "warning",
    message: `Uninstall ${appName}?`,
    detail:
      "The app, its settings and caches go to the Trash, in one dated folder, and the app quits. Your recordings stay where they are.",
    buttons: ["Uninstall", "Cancel"],
    defaultId: 1,
    cancelId: 1,
  });

  return response === 0;
}

// Moves the app and everything it keeps on disk to the Trash, then quits.
// Chromium writes into the data folder once more while quitting, so a
// detached shell removes what reappears there after the app exits.
async function uninstall() {
  const bundle = installedBundle();

  if (!bundle) {
    throw new Error("Only the packaged app can uninstall itself");
  }

  if (!(await confirmUninstall())) {
    return false;
  }

  await beforeUninstall();
  // The login item would otherwise point at an app that is gone.
  setOpenAtLogin(false);

  const dataDir = app.getPath("userData");
  const targets = uninstallTargets({
    home: os.homedir(),
    bundle,
    dataDir,
    isolated: Boolean(isolatedUserData),
  });
  await trashTogether(targets.filter((target) => fs.existsSync(target)));

  const cleanup = spawn(
    "/bin/sh",
    [
      "-c",
      'while kill -0 "$1" 2>/dev/null; do sleep 0.2; done; rm -rf "$2"',
      "sh",
      String(process.pid),
      dataDir,
    ],
    { detached: true, stdio: "ignore" }
  );
  cleanup.unref();
  app.quit();
  return true;
}

function registerIpc() {
  const operations = {
    "settings:app-info": appInfo,
    "settings:locations": locations,
    "settings:reveal-location": revealLocation,
    "settings:uninstall": uninstall,
    "settings:open-at-login": isOpenAtLogin,
    "settings:set-open-at-login": setOpenAtLogin,
  };

  for (const [channel, operation] of Object.entries(operations)) {
    ipcMain.handle(channel, (_event, argument) => operation(argument));
  }
}

async function createWindow() {
  const created = new BrowserWindow({
    title: appName,
    width: 560,
    height: 600,
    minWidth: 480,
    minHeight: 400,
    show: false,
    fullscreenable: false,
    titleBarStyle: "hidden",
    // Centers the traffic lights in the 40 px top bar.
    trafficLightPosition: { x: 14, y: 13 },
    // Windows and Linux draw their window controls over the top bar.
    titleBarOverlay: process.platform === "darwin" ? false : { height: 40 },
    webPreferences: {
      preload: path.join(__dirname, "settings.preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // A hidden window is throttled like a background tab, which would
      // stall the tests.
      backgroundThrottling: !headless,
    },
  });

  created.setMenuBarVisibility(false);
  created.on("closed", () => {
    window = null;

    // The app has no Dock icon; hand the focus back to the previous app.
    if (process.platform === "darwin") {
      app.hide();
    }
  });

  window = created;
  await created.loadFile(path.join(__dirname, "settings.html"));
  return created;
}

// Opens the settings window, or brings the open one to the front. A headless
// run loads it without ever showing it.
async function openSettingsWindow() {
  // Two quick clicks must not create two windows.
  opening ??= createWindow().finally(() => {
    opening = null;
  });
  const target = window ?? (await opening);

  if (headless) {
    return;
  }

  if (process.platform === "darwin") {
    app.focus({ steal: true });
  }

  target.show();
  target.focus();
}

// `onBeforeUninstall` lets the tray stop its work before the files go away.
function initSettingsFeature({ onBeforeUninstall } = {}) {
  beforeUninstall = onBeforeUninstall || beforeUninstall;
  initLoginItem();
  registerIpc();
}

module.exports = {
  initSettingsFeature,
  openSettingsWindow,
};
