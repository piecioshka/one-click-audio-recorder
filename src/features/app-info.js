// What the settings window knows about the app itself: its build, the places
// it leaves on disk and how the Uninstall action lays them out in the Trash.
// Nothing here touches Electron.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const BUNDLE_ID = "pl.piecioshka.one-click-audio-recorder";
const BUILD_INFO_FILE = "build-info.json";

// The `.app` bundle that contains the executable, or null when the app does
// not run from a bundle (development run, Windows, Linux).
function bundlePath(executable) {
  const marker = ".app/Contents/MacOS/";
  const index = executable.indexOf(marker);
  return index === -1 ? null : executable.slice(0, index + ".app".length);
}

function readBuildFile(srcDir) {
  try {
    const info = JSON.parse(fs.readFileSync(path.join(srcDir, BUILD_INFO_FILE), "utf8"));

    if (info && typeof info.commit === "string") {
      return { commit: info.commit, date: typeof info.date === "string" ? info.date : null };
    }
  } catch (_error) {
    // No build file, so this is a development run.
  }

  return null;
}

// Commit and commit date of the build. The packaged app reads the file
// written by scripts/build-info.mjs, a development run asks git.
function readBuildInfo(srcDir) {
  const fromFile = readBuildFile(srcDir);

  if (fromFile) {
    return fromFile;
  }

  try {
    const [commit, date] = execFileSync("git", ["log", "-1", "--format=%h%n%cI"], {
      cwd: srcDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
      .trim()
      .split("\n");
    return { commit, date: date ?? null };
  } catch (_error) {
    return null;
  }
}

const pad = (n) => String(n).padStart(2, "0");

function isoDay(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// `b8c2f2c (2026-11-09 16:45)`, in local time; null without build info.
function formatBuild(info) {
  if (!info) {
    return null;
  }

  const date = info.date ? new Date(info.date) : null;

  if (!date || Number.isNaN(date.getTime())) {
    return info.commit;
  }

  return `${info.commit} (${isoDay(date)} ${pad(date.getHours())}:${pad(date.getMinutes())})`;
}

// Everything the app leaves on disk, for the Uninstall action. Recordings are
// the user's files and are not on the list. With a data folder moved
// elsewhere (tests) the system locations belong to the real install and stay.
function uninstallTargets({ home, bundle, dataDir, isolated }) {
  const targets = [bundle, dataDir];

  if (isolated) {
    return targets;
  }

  const library = path.join(home, "Library");
  return [
    ...targets,
    path.join(library, "Preferences", `${BUNDLE_ID}.plist`),
    path.join(library, "Caches", BUNDLE_ID),
    path.join(library, "HTTPStorages", BUNDLE_ID),
    path.join(library, "Saved Application State", `${BUNDLE_ID}.savedState`),
  ];
}

// A path for people to read: inside the home folder it starts with `~`.
function displayPath(target, home) {
  if (target === home) {
    return "~";
  }

  return target.startsWith(`${home}/`) ? `~${target.slice(home.length)}` : target;
}

// The places on disk that hold files of the app right now: the same list the
// Uninstall action moves to the Trash, without the ones that do not exist.
function appLocations({ home, bundle, dataDir, isolated, exists }) {
  return uninstallTargets({ home, bundle, dataDir, isolated })
    .filter((target) => target !== null && exists(target))
    .map((target) => ({ path: target, display: displayPath(target, home) }));
}

// The single dated folder the Uninstall action leaves in the Trash, e.g.
// `OneClick Audio Recorder 2026-11-12`.
function trashFolderName(appName, date) {
  return `${appName} ${isoDay(date)}`;
}

// Where each target goes inside the trash folder. Paths keep their place
// relative to the home folder (or to the disk root outside it), so
// `Application Support/<app>` and `Caches/<app>` do not collide.
function trashLayout(targets, home, folder) {
  return targets.map((source) => {
    const fromHome = path.relative(home, source);
    const outsideHome = fromHome.startsWith("..") || path.isAbsolute(fromHome);
    const relative = outsideHome ? path.relative("/", source) : fromHome;
    return { source, destination: path.join(folder, relative) };
  });
}

module.exports = {
  BUNDLE_ID,
  BUILD_INFO_FILE,
  appLocations,
  bundlePath,
  displayPath,
  formatBuild,
  readBuildInfo,
  trashFolderName,
  trashLayout,
  uninstallTargets,
};
