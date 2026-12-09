<div align="center">

<img src="./icons/app-icon.png" alt="OneClick Audio Recorder icon" width="160" height="160">

# OneClick Audio Recorder 🎙️

**Capture every thought in one click.**

A tiny dot lives in your menu bar. Click it and you are recording. Click it again and the file is already in your Downloads folder. No window to open, no "new recording" dialog, no account, no cloud.

<!-- prettier-ignore-start -->
[![github-ci](https://github.com/piecioshka/one-click-audio-recorder/actions/workflows/ci.yml/badge.svg)](https://github.com/piecioshka/one-click-audio-recorder/actions/workflows/ci.yml)
[![release](https://github.com/piecioshka/one-click-audio-recorder/actions/workflows/release.yml/badge.svg)](https://github.com/piecioshka/one-click-audio-recorder/actions/workflows/release.yml)
[![Release](https://img.shields.io/github/v/release/piecioshka/one-click-audio-recorder)](https://github.com/piecioshka/one-click-audio-recorder/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey)](#requirements-)
[![Electron](https://img.shields.io/badge/Electron-44-47848F?logo=electron&logoColor=white)](https://www.electronjs.org/)
[![ffmpeg](https://img.shields.io/badge/ffmpeg-static-007808?logo=ffmpeg&logoColor=white)](https://www.npmjs.com/package/ffmpeg-static)
[![Output](https://img.shields.io/badge/output-WAV%20%7C%20MP3-blue)](#features-)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](https://piecioshka.mit-license.org)
<!-- prettier-ignore-end -->

</div>

![OneClick Audio Recorder: capture every thought in one click](docs/banner.png)

<p align="center">
  <a href="docs/demo.gif"><img src="docs/demo-poster.png" alt="Demo: clicking the menu bar dot starts and stops a recording, right click opens the settings menu" width="800"></a>
</p>

<p align="center"><em>Click the picture to watch the animated demo.</em></p>

## Why OneClick Audio Recorder? 💡

Ideas show up at bad moments: in the middle of a call, while reading, right before you fall asleep. Most recorders make you open an app, find the button and name a file first, and by then half of the thought is gone. OneClick Audio Recorder cuts that down to one click on an icon that is always visible.

## Features ✨

- 🔴 One click to record _(left click the menu bar dot to start, click again to stop; the dot turns red while recording)_
- 💾 Saved right away _(every recording lands in your output folder, Downloads by default, with a timestamped name, e.g. `audio-recording-2026-09-29T16-42-07-512Z.wav`)_
- 🛟 Nothing gets lost _(quitting mid-recording saves the file first, and a recording cut off by a crash is recovered on the next start)_
- 🎚️ The sound as it is _(the raw microphone signal with no echo cancellation, noise suppression or automatic gain, so music and room sound survive)_
- 🎧 WAV or MP3 _(lossless WAV by default, MP3 when you need small files)_
- 🎤 Any microphone _(follows the system default or sticks to the microphone you pick, e.g. a USB mic or headset)_
- 🔒 Private by design _(works offline and never sends audio anywhere; recordings stay on your disk)_
- 🪶 Out of the way _(no main window and no Dock icon on macOS, just the menu bar dot)_
- 💻 Cross-platform _(macOS, Windows and Linux)_

## Screenshots 📸

![Settings window in the light theme: Open at login, data locations, Uninstall and About](./docs/screenshots/settings-light.png)

![Settings window in the dark theme](./docs/screenshots/settings-dark.png)

## Requirements 💻

- macOS (Apple Silicon), Windows or Linux
- Microphone access for the app

## Installation 📦

Download the file for your system from the [latest release](https://github.com/piecioshka/one-click-audio-recorder/releases/latest):

| System  | File                                                        |
| ------- | ----------------------------------------------------------- |
| macOS   | `*-arm64.dmg` or `*-arm64-mac.zip`                          |
| Windows | `*.Setup.*.exe` (installer) or the other `*.exe` (portable) |
| Linux   | `*.AppImage`, `*.deb` or `*.tar.gz`                         |

### Opening on macOS

The app is not notarized by Apple, so macOS blocks the first launch:

1. Open **OneClick Audio Recorder** from Applications, then close the warning.
2. Open **System Settings** > **Privacy & Security**, scroll down and click **Open Anyway** next to OneClick Audio Recorder.
3. Confirm with **Open**.

Or, from the Terminal:

```bash
xattr -dr com.apple.quarantine "/Applications/OneClick Audio Recorder.app"
```

macOS remembers the choice, so later launches start normally.

## Usage 🖱️

1. Launch the app. A dot appears in the menu bar (macOS) or the system tray (Windows, Linux).
2. **Left click** the dot to start recording. It turns red.
3. **Left click** again to stop. The recording is saved to the output folder.
4. **Right click** the dot to:
   - start or stop recording,
   - pick the microphone,
   - switch between WAV and MP3,
   - choose the output folder,
   - open the recordings folder,
   - open the settings (opening at login, where the app keeps its files, uninstalling, version and build) or quit the app.

## Default settings ⚙️

| Setting       | Default                       |
| ------------- | ----------------------------- |
| Output folder | Downloads                     |
| Output format | WAV                           |
| Microphone    | the system default microphone |
| Open at login | on (turn it off in Settings)  |

If the chosen output folder is not writable, recordings go to Downloads.

## Permissions 🔐

On the first recording your system asks for microphone access. Recording does not work without it. On macOS you can change it later in System Settings > Privacy & Security > Microphone.

## Contributing 🛠️

Building from source, tests and releases are described in [CONTRIBUTING.md](CONTRIBUTING.md).

## License 📄

[The MIT License](https://piecioshka.mit-license.org) @ 2026
