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
ganti_mesin() {
  grep -qF "$1" index.js || { echo "index.js berubah, tambalan tidak cocok: $1" >&2; exit 1; }
  LAMA="$1" BARU="$2" perl -0pi -e 's/\Q$ENV{LAMA}\E/$ENV{BARU}/' index.js
}
ganti_mesin 'GodotDisplayScreen.hidpi?window.devicePixelRatio||1:1' 'GodotDisplayScreen.hidpi?(window.gw.rasio?window.gw.rasio():window.devicePixelRatio||1):1'
ganti_mesin 'width=window.innerWidth*scale;height=window.innerHeight*scale' 'width=Math.floor(window.innerWidth*scale);height=Math.floor(window.innerHeight*scale)'
ganti_mesin 'const csw=`${width/scale}px`;const csh=`${height/scale}px`' 'const layar=isFullscreen||wantsFullWindow;const csw=`${layar?window.innerWidth:width/scale}px`;const csh=`${layar?window.innerHeight:height/scale}px`'
cp index.js index.pck index.audio.worklet.js index.icon.png "$TUJUAN/"
cp "$ROOT"/web-shell/index.html "$ROOT"/web-shell/mulai.css "$ROOT"/web-shell/ruang.js "$TUJUAN/"
sed "s/__PCK__/$PCK/;s/__WASM__/$WASM/" "$ROOT/web-shell/mulai.js" > "$TUJUAN/mulai.js"
ls -la "$TUJUAN"
