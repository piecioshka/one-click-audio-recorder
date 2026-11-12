import { mkdirSync, mkdtempSync } from "node:fs";
import path from "node:path";
import { _electron as electron } from "@playwright/test";

const ROOT = path.resolve(import.meta.dirname, "..");
const TMP_ROOT = path.join(ROOT, "tmp", "e2e");

// The environment for the app: headless (no window, tray or Dock icon on
// the screen), a recorder that never opens the microphone and its own data
// folder in tmp/.
function appEnv(userData) {
  const env = {};

  for (const [key, value] of Object.entries(process.env)) {
    // A terminal inside an Electron-based editor passes this on and the app
    // would exit at once.
    if (value !== undefined && key !== "ELECTRON_RUN_AS_NODE") {
      env[key] = value;
    }
  }

  return {
    ...env,
    ONE_CLICK_RECORDER_HEADLESS: "1",
    ONE_CLICK_RECORDER_USER_DATA: userData,
    RECORDER_BACKEND: "stub",
  };
}

// Launches the app from source and returns its (never shown) settings page.
export async function launchApp() {
  mkdirSync(TMP_ROOT, { recursive: true });
  const dir = mkdtempSync(path.join(TMP_ROOT, "run-"));
  const userData = path.join(dir, "user-data");
  const app = await electron.launch({ args: [ROOT], cwd: ROOT, env: appEnv(userData) });
  const page = await app.firstWindow();
  await page.waitForLoadState("domcontentloaded");
  return { app, page, userData };
}
