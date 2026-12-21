#!/usr/bin/env bash
set -euo pipefail
GODOT="${GODOT:-godot}"
ROOT="$(cd "$(dirname "$0")" && pwd)"
TUJUAN="$ROOT/../web/public/game/greenway-3d"
cd "$ROOT"
rm -rf export/web && mkdir -p export/web
"$GODOT" --headless --import --path . >/dev/null 2>&1 || true
"$GODOT" --headless --path . --export-release Web export/web/index.html >/dev/null 2>&1
rm -rf "$TUJUAN" && mkdir -p "$TUJUAN"
cd export/web
PCK=$(stat -c %s index.pck)
WASM=$(stat -c %s index.wasm)
gzip -9 -c index.wasm > "$TUJUAN/index.wasm.gz"
cp index.js index.pck index.audio.worklet.js index.icon.png "$TUJUAN/"
cp "$ROOT"/web-shell/index.html "$ROOT"/web-shell/mulai.css "$TUJUAN/"
sed "s/__PCK__/$PCK/;s/__WASM__/$WASM/" "$ROOT/web-shell/mulai.js" > "$TUJUAN/mulai.js"
ls -la "$TUJUAN"
