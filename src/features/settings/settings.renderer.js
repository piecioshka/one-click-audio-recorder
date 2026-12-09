// Runs in the settings window; talks to the main process only through
// window.settingsBridge from settings.preload.js.
const bridge = window.settingsBridge;

function byId(id) {
  return document.getElementById(id);
}

function locationRow(location) {
  const row = document.createElement("li");
  row.className = "location";

  const label = document.createElement("span");
  label.className = "location-path";
  label.textContent = location.display;
  label.title = location.display;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "button";
  button.textContent = "Show in Finder";
  button.addEventListener("click", () => {
    bridge.revealLocation(location.path).catch((error) => console.error(error));
  });

  row.append(label, button);
  return row;
}

async function renderLocations() {
  const locations = await bridge.locations();
  byId("locations").replaceChildren(...locations.map(locationRow));
}

async function renderAppInfo() {
  const info = await bridge.appInfo();

  // The version always carries the "v" prefix.
  const version = `v${info.version}`;
  byId("app-version").textContent = version;
  byId("about-version").textContent = version;
  byId("about-build").textContent = info.build || "unknown";
  byId("uninstall").disabled = !info.canUninstall;
  byId("uninstall-note").hidden = info.canUninstall;
  await renderOpenAtLogin(info.canOpenAtLogin);
}

async function renderOpenAtLogin(available) {
  const checkbox = byId("open-at-login");
  checkbox.disabled = !available;
  byId("open-at-login-note").hidden = available;
  checkbox.checked = available ? await bridge.openAtLogin() : false;
}

// A desktop app does not walk its controls with Tab like a web page.
function disableTabNavigation() {
  document.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
    }
  });
}

function init() {
  document.documentElement.classList.add(`platform-${bridge.platform}`);
  disableTabNavigation();

  byId("uninstall").addEventListener("click", () => {
    bridge.uninstall().catch((error) => console.error(error));
  });

  byId("open-at-login").addEventListener("change", async (event) => {
    // Shows what the system accepted, not what was clicked.
    event.target.checked = await bridge.setOpenAtLogin(event.target.checked);
  });

  // The list can change while the window is hidden (e.g. a cache appears).
  // "Open at login" can also be turned off in System Settings.
  window.addEventListener("focus", () => {
    void renderLocations();
    void renderAppInfo();
  });

  void renderAppInfo();
  void renderLocations();
}

init();
