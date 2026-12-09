// Regenerates the README screenshots of the settings window without showing
// it. Everything in them is made up: the locations and the build are stubbed,
// the app's data lives in a scratch folder under tmp/.
//
// Run with: npm run screenshots
import { mkdirSync } from "node:fs";
import path from "node:path";
import { launchApp } from "../e2e/helpers.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT, "docs", "screenshots");
const WIDTH = 560;

const LOCATIONS = [
  "/Applications/OneClick Audio Recorder.app",
  "~/Library/Application Support/OneClick Audio Recorder",
  "~/Library/Preferences/pl.piecioshka.one-click-audio-recorder.plist",
].map((display) => ({ path: display, display }));

// Replaces the handlers that would list real paths on this computer.
function stubHandlers(app) {
  return app.evaluate(({ app: electronApp, ipcMain }, locations) => {
    ipcMain.removeHandler("settings:locations");
    ipcMain.handle("settings:locations", () => locations);
    ipcMain.removeHandler("settings:app-info");
    ipcMain.handle("settings:app-info", () => ({
      version: electronApp.getVersion(),
      build: "3f9c2a1 (2026-12-01 10:24)",
      canUninstall: true,
      canOpenAtLogin: true,
    }));
    ipcMain.removeHandler("settings:open-at-login");
    ipcMain.handle("settings:open-at-login", () => true);
  }, LOCATIONS);
}

function resize(app, height) {
  return app.evaluate(
    ({ BrowserWindow }, [width, contentHeight]) => {
      BrowserWindow.getAllWindows()[0].setContentSize(width, contentHeight);
    },
    [WIDTH, height]
  );
}

// Grows the window until the page fits without a scrollbar.
async function fitContent(app, page) {
  // Runs in the page, where `globalThis` is the browser window.
  const height = await page.evaluate(() => {
    const { document, innerHeight } = globalThis;
    const scrollers = [document.documentElement, ...document.querySelectorAll("main, body")];
    const overflow = Math.max(...scrollers.map((el) => el.scrollHeight - el.clientHeight));
    return innerHeight + Math.max(overflow, 0);
  });
  await resize(app, Math.ceil(height));
}

async function shoot(page, theme) {
  await page.emulateMedia({ colorScheme: theme });
  await page.waitForTimeout(300);
  const name = `settings-${theme}.png`;
  await page.screenshot({ path: path.join(OUTPUT_DIR, name) });
  console.log(`Saved docs/screenshots/${name}`);
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const { app, page } = await launchApp();
  try {
    await stubHandlers(app);
    await resize(app, 600);
    await page.reload();
    await page.locator(".location").first().waitFor();
    await fitContent(app, page);
    await shoot(page, "light");
    await shoot(page, "dark");
  } finally {
    await app.close();
  }
}

await main();
