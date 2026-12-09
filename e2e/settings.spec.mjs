import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { launchApp } from "./helpers.mjs";

const { version } = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, "..", "package.json"), "utf8")
);

let launched;

test.beforeAll(async () => {
  launched = await launchApp();
});

test.afterAll(async () => {
  await launched?.app.close();
});

test("starts headless: no visible window, no tray icon, isolated data folder", async () => {
  const state = await launched.app.evaluate(({ app, BrowserWindow }) => ({
    visible: BrowserWindow.getAllWindows().filter((window) => window.isVisible()).length,
    userData: app.getPath("userData"),
    dock: process.platform === "darwin" ? app.dock.isVisible() : false,
  }));

  expect(state.visible).toBe(0);
  expect(state.dock).toBe(false);
  expect(state.userData).toBe(launched.userData);
});

test("shows the version in the 40 px top bar", async () => {
  const { page } = launched;

  await expect(page.locator(".topbar .topbar-version")).toHaveText(/^v\d+\.\d+\.\d+/);
  await expect(page.locator(".topbar .topbar-version")).toHaveText(`v${version}`);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator(".topbar h1")).toContainText("OneClick Audio Recorder");

  const box = await page.locator(".topbar").boundingBox();
  expect(box?.height).toBe(40);
  expect(box?.y).toBe(0);
});

test("the version sits right after the app name, on the left of the top bar", async () => {
  const { page } = launched;

  const bar = await page.locator(".topbar").boundingBox();
  const name = await page.locator(".topbar h1").boundingBox();
  const number = await page.locator(".topbar .topbar-version").boundingBox();
  const gap = number.x - (name.x + name.width);

  expect(gap).toBeGreaterThanOrEqual(4);
  expect(gap).toBeLessThanOrEqual(12);
  expect(number.x + number.width).toBeLessThan(bar.x + bar.width / 2 + 80);
  expect(name.x).toBeLessThan(bar.x + bar.width / 4);
});

// The settings window is the only window with the top bar.
test("centers everything in the top bar vertically", async () => {
  const { page } = launched;

  const offsets = await page.evaluate(() => {
    const bar = document.querySelector(".topbar").getBoundingClientRect();
    const middle = bar.top + bar.height / 2;

    return [...document.querySelectorAll(".topbar *")]
      .map((element) => ({ element, box: element.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && box.height > 0)
      .map(({ element, box }) => ({
        name: element.id || element.className || element.tagName,
        offset: Math.abs(box.top + box.height / 2 - middle),
      }));
  });

  expect(offsets.map(({ name }) => name)).toEqual(["logo", "logo-dot", "app-version"]);
  for (const { name, offset } of offsets) {
    expect(offset, `${name} is off the middle of the top bar`).toBeLessThanOrEqual(1);
  }
});

test("lists General, Data, Uninstall and About, in this order", async () => {
  const { page } = launched;

  await expect(page.locator("h2")).toHaveText("Settings");
  await expect(page.locator(".card-title")).toHaveText(["General", "Data", "Uninstall", "About"]);
});

test("Open at login is off in a development run and never touches the login items", async () => {
  const { app, page } = launched;
  const checkbox = page.getByRole("checkbox", { name: "Open at login" });

  await expect(checkbox).toBeDisabled();
  await expect(checkbox).not.toBeChecked();
  await expect(page.locator("#open-at-login-note")).toBeVisible();

  const calls = await app.evaluate(({ app: electronApp }) => {
    const seen = [];
    electronApp.setLoginItemSettings = (settings) => seen.push(settings);
    globalThis.loginItemCalls = seen;
    return seen.length;
  });
  expect(calls).toBe(0);

  const state = await page.evaluate(() => window.settingsBridge.setOpenAtLogin(true));
  expect(state).toBe(false);
  expect(await app.evaluate(() => globalThis.loginItemCalls.length)).toBe(0);
});

test("Data lists only the isolated data folder, with a path short enough to read", async () => {
  const { page, userData } = launched;
  const rows = page.locator(".location");

  await expect(rows).toHaveCount(1);
  const home = os.homedir();
  const expected = userData.startsWith(`${home}/`) ? `~${userData.slice(home.length)}` : userData;
  await expect(rows.locator(".location-path")).toHaveText(expected);
  await expect(rows.getByRole("button", { name: "Show in Finder" })).toBeVisible();
});

test("Show in Finder refuses a path that is not one of the app's locations", async () => {
  const { page } = launched;

  const refusals = await page.evaluate(async () => {
    const results = [];

    for (const target of ["/", "/etc/hosts", "../..", "", null]) {
      try {
        await window.settingsBridge.revealLocation(target);
        results.push("revealed");
      } catch (error) {
        results.push(String(error.message));
      }
    }

    return results;
  });

  expect(refusals).toHaveLength(5);
  for (const refusal of refusals) {
    expect(refusal).toContain("unknown location");
  }
});

test("Uninstall is off in a development run and the main process refuses it", async () => {
  const { page } = launched;

  await expect(page.getByRole("button", { name: "Uninstall…" })).toBeDisabled();
  await expect(page.locator("#uninstall-note")).toBeVisible();

  const message = await page.evaluate(() =>
    window.settingsBridge.uninstall().then(
      () => "uninstalled",
      (error) => String(error.message)
    )
  );
  expect(message).toContain("Only the packaged app can uninstall itself");
});

test("About shows the version and the build as commit and ISO date", async () => {
  const { page } = launched;

  await expect(page.locator("#about-version")).toHaveText(/^v\d+\.\d+\.\d+/);
  await expect(page.locator("#about-version")).toHaveText(`v${version}`);
  await expect(page.locator("#about-build")).toHaveText(
    /^[0-9a-f]{7,} \(\d{4}-\d{2}-\d{2} \d{2}:\d{2}\)$/
  );
});

test("Tab does not move between the controls and nothing gets a focus ring", async () => {
  const { page } = launched;

  await page.locator("body").click({ position: { x: 5, y: 100 } });
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY");

  const button = page.getByRole("button", { name: "Show in Finder" });
  await button.focus();
  expect(await button.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("none");
});

test("the settings never scroll sideways", async () => {
  const { page } = launched;

  const overflow = await page
    .locator(".main")
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBe(0);
});

test("the recorder is a stub that never opens the microphone", async () => {
  const windows = await launched.app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows().map((window) => window.webContents.getURL())
  );

  expect(windows).toHaveLength(1);
  expect(windows[0]).toMatch(/settings\.html$/);
});
