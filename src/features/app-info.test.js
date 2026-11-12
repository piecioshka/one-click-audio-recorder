const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  appLocations,
  bundlePath,
  displayPath,
  formatBuild,
  trashFolderName,
  trashLayout,
  uninstallTargets,
} = require("./app-info");

const home = "/Users/sample";
const bundle = "/Applications/Recorder.app";
const dataDir = `${home}/Library/Application Support/recorder`;

describe("bundlePath", () => {
  it("finds the bundle around the executable", () => {
    assert.equal(bundlePath(`${bundle}/Contents/MacOS/Recorder`), bundle);
  });

  it("returns null outside a bundle", () => {
    assert.equal(bundlePath("/usr/bin/recorder"), null);
  });
});

describe("formatBuild", () => {
  it("shows the commit with its date in local time", () => {
    const date = new Date(2026, 10, 9, 16, 45).toISOString();
    assert.equal(formatBuild({ commit: "b8c2f2c", date }), "b8c2f2c (2026-11-09 16:45)");
  });

  it("falls back to the commit alone", () => {
    assert.equal(formatBuild({ commit: "b8c2f2c", date: null }), "b8c2f2c");
    assert.equal(formatBuild({ commit: "b8c2f2c", date: "nonsense" }), "b8c2f2c");
  });

  it("returns null without build info", () => {
    assert.equal(formatBuild(null), null);
  });
});

describe("uninstallTargets", () => {
  it("lists the bundle, the data folder and the system locations", () => {
    const targets = uninstallTargets({ home, bundle, dataDir, isolated: false });

    assert.deepEqual(targets.slice(0, 2), [bundle, dataDir]);
    assert.ok(
      targets.includes(`${home}/Library/Preferences/pl.piecioshka.one-click-audio-recorder.plist`)
    );
    assert.equal(targets.length, 6);
  });

  it("leaves the system locations of the real install alone when isolated", () => {
    const isolatedDir = "/work/tmp/user-data";
    assert.deepEqual(uninstallTargets({ home, bundle, dataDir: isolatedDir, isolated: true }), [
      bundle,
      isolatedDir,
    ]);
  });
});

describe("appLocations", () => {
  it("hides places that do not exist and shortens the home folder", () => {
    const locations = appLocations({
      home,
      bundle: null,
      dataDir,
      isolated: false,
      exists: (target) => target === dataDir,
    });

    assert.deepEqual(locations, [
      { path: dataDir, display: "~/Library/Application Support/recorder" },
    ]);
  });
});

describe("displayPath", () => {
  it("keeps paths outside the home folder", () => {
    assert.equal(displayPath(bundle, home), bundle);
    assert.equal(displayPath(home, home), "~");
    assert.equal(displayPath("/Users/sample2/file", home), "/Users/sample2/file");
  });
});

describe("trash layout", () => {
  it("names the folder after the app and the day", () => {
    assert.equal(trashFolderName("Recorder", new Date(2026, 10, 12)), "Recorder 2026-11-12");
  });

  it("keeps every target at its place relative to the home folder or the disk root", () => {
    assert.deepEqual(trashLayout([bundle, dataDir], home, "/stage/Recorder 2026-11-12"), [
      { source: bundle, destination: "/stage/Recorder 2026-11-12/Applications/Recorder.app" },
      {
        source: dataDir,
        destination: "/stage/Recorder 2026-11-12/Library/Application Support/recorder",
      },
    ]);
  });
});
