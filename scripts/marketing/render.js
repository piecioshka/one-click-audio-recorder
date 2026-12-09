// Renders the README demo (GIF + static poster) and the 2560x1280 banner
// from the HTML scenes next to this file. Run with `npm run marketing:render`.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const { app, BrowserWindow } = require("electron");
const ffmpegPath = require("ffmpeg-static");

const rootDir = path.resolve(__dirname, "..", "..");
const docsDir = path.join(rootDir, "docs");
const framesDir = path.join(rootDir, "tmp", "marketing-frames");

const FPS = 12;
const DEMO_SECONDS = 13.5;
const POSTER_SECONDS = 9.0;
const GIF_WIDTH = 800;

// `zoom` renders the scene at a higher pixel density: a 1280x640 scene with
// zoom 2 gives a 2560x1280 image.
async function openScene(file, width, height, zoom = 1) {
  const window = new BrowserWindow({
    width: width * zoom,
    height: height * zoom,
    show: false,
    useContentSize: true,
    webPreferences: { offscreen: true, partition: "marketing-render" },
  });
  await window.loadFile(path.join(__dirname, file));
  window.webContents.setZoomFactor(zoom);
  await window.webContents.executeJavaScript("document.fonts.ready.then(() => true)");
  return window;
}

// Windows stay open until the app quits: destroying one while the next
// file:// page loads kills their shared renderer and fails the load.

// Two animation frames make sure the offscreen renderer painted the change.
function nextPaint(window) {
  return window.webContents.executeJavaScript(
    "new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true))))"
  );
}

async function capture(window, filePath) {
  await nextPaint(window);
  const image = await window.webContents.capturePage();
  fs.writeFileSync(filePath, image.toPNG());
}

async function renderDemo() {
  const window = await openScene("demo.html", 1600, 900);
  fs.rmSync(framesDir, { recursive: true, force: true });
  fs.mkdirSync(framesDir, { recursive: true });

  const frameCount = FPS * DEMO_SECONDS;

  for (let i = 0; i < frameCount; i++) {
    await window.webContents.executeJavaScript(`renderFrame(${i / FPS})`);
    await capture(window, path.join(framesDir, `frame-${String(i).padStart(4, "0")}.png`));
  }

  await window.webContents.executeJavaScript(`renderFrame(${POSTER_SECONDS})`);
  const posterSource = path.join(framesDir, "poster.png");
  await capture(window, posterSource);

  const scale = `scale=${GIF_WIDTH}:-1:flags=lanczos`;
  const palette = path.join(framesDir, "palette.png");
  const frames = path.join(framesDir, "frame-%04d.png");

  execFileSync(ffmpegPath, [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(FPS),
    "-i",
    frames,
    "-vf",
    `${scale},palettegen=stats_mode=diff`,
    palette,
  ]);
  execFileSync(ffmpegPath, [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    String(FPS),
    "-i",
    frames,
    "-i",
    palette,
    "-lavfi",
    `${scale}[x];[x][1:v]paletteuse=dither=sierra2_4a`,
    path.join(docsDir, "demo.gif"),
  ]);
  execFileSync(ffmpegPath, [
    "-y",
    "-loglevel",
    "error",
    "-i",
    posterSource,
    "-vf",
    scale,
    path.join(docsDir, "demo-poster.png"),
  ]);
}

async function renderSocialPreview() {
  const window = await openScene("social-preview.html", 1280, 640, 2);
  await capture(window, path.join(docsDir, "banner.png"));
}

app.whenReady().then(async () => {
  try {
    fs.mkdirSync(docsDir, { recursive: true });
    await renderSocialPreview();
    await renderDemo();
    console.log(`Rendered demo.gif, demo-poster.png and banner.png in ${docsDir}`);
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  }

  app.quit();
});
