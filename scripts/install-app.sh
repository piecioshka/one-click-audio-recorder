#!/usr/bin/env bash
# Builds the app and installs it into /Applications, replacing an older copy.
set -euo pipefail
cd "$(dirname "$0")/.."

name="OneClick Audio Recorder"
target="/Applications/$name.app"

npm run build-info
npm run icons:generate

# macOS keeps privacy permissions (Microphone) per code signature. An ad hoc
# signature changes with every build, so each install would ask again. A real
# signing identity keeps them; any local "Apple Development" certificate
# (free Apple account) is enough.
identity=$(security find-identity -v -p codesigning | sed -n 's/.*"\(Apple Development: .*\)"$/\1/p' | head -n 1)
if [[ -n "$identity" ]]; then
  npx electron-builder --mac dir -c.mac.identity="$identity"
else
  echo "No Apple Development certificate, using an ad hoc signature: permissions reset on every install." >&2
  npx electron-builder --mac dir
fi

app=$(find dist -maxdepth 2 -name "$name.app" -type d | head -n 1)
if [[ -z "$app" ]]; then
  echo "Built app not found in dist/" >&2
  exit 1
fi

# A running copy would keep the old files open, so quit it first.
if pgrep -xq "$name"; then
  osascript -e "quit app \"$name\""
  for _ in {1..20}; do
    pgrep -xq "$name" || break
    sleep 0.5
  done
fi

rm -rf "$target"
ditto "$app" "$target"
echo "Installed: $target"
# A terminal inside VS Code passes ELECTRON_RUN_AS_NODE, which makes the app exit at once.
env -u ELECTRON_RUN_AS_NODE open "$target"
