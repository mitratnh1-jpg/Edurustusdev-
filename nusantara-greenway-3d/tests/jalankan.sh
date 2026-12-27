#!/usr/bin/env bash
set -uo pipefail
GODOT="${GODOT:-godot}"
AKAR="$(cd "$(dirname "$0")/.." && pwd)"
LOG="$AKAR/export/uji"
cd "$AKAR" && mkdir -p "$LOG" && touch "$AKAR/export/.gdignore"
"$GODOT" --headless --path . --import > "$LOG/impor.log" 2>&1
if [ $# -eq 0 ]; then
  for f in tests/smoke_*.gd; do n="${f#tests/smoke_}"; set -- "$@" "${n%.gd}"; done
fi
gagal=0
for t in "$@"; do
  laju=""
  case "$t" in menapak|kontrol|gua|perut|jantung|pulang|joystick|juara|tanjakan|gua_bertahap|tubuh|misi|kamera|kamera_laju|kart_dinding|mendarat|sesi|sisa|alur|jalur|finis) laju="--fixed-fps 60" ;; esac
  timeout 2400 "$GODOT" --headless $laju --path . -s "tests/smoke_$t.gd" > "$LOG/$t.log" 2>&1
  kode=$?
  if [ $kode -eq 0 ] && ! grep -q "GAGAL\|SCRIPT ERROR" "$LOG/$t.log"; then echo "LULUS $t"; else echo "TIDAK LULUS $t (kode $kode)"; gagal=$((gagal + 1)); fi
done
echo "SELESAI gagal=$gagal"
exit $((gagal > 0))
