#!/usr/bin/env bash
set -uo pipefail
cd "$(dirname "$0")/.."
export WRANGLER_SEND_METRICS=false APP_NO_BUILD=1
[ -f web/dist/tools/hadir/index.html ] || npx vite build web > /dev/null || exit 1
node tests/build-smoke.mjs > /dev/null || { echo "Worker gagal dibangun."; exit 1; }
export SMOKE_BUILD="$(node -e "console.log(require('os').tmpdir()+'/rutusdev-edu-smoke')")"
UJI="smoke edu suntikan retensi game-studio library admin-notif kesehatan keamanan keaktifan ketahanan token d1-nyata cadangan-d1 play sadira-pulse app-host android-wrapper sadira
quiz-studio worksheet-studio lesson-planner standar-proses suntingan-rpp learning-media-studio template-isi jalur-prompt listening interaksi-kelas live-room ekspedisi-room gaya-slide gaya-tulis
hadir-nilai hadir-alur hadir-aturan hadir-logo jadwal kirim-nilai belajar laju-gambar pulau-fisika aset-lisensi game-studio-characters editor-pro template-editor
kart-racing kart-rivals kart-learning kart-lintasan racing-physics racing-road racing-feel racing-rival racing-challenge
nusantara-greenway nusantara-dynamic-world nusantara-interactive-hazards nusantara-dynamic-events nusantara-track-interactions nusantara-track-events nusantara-race-progression"
gagal=()
for u in ${@:-$UJI}; do
  mulai=$SECONDS
  if keluar="$(timeout 300 node --experimental-sqlite "tests/$u.mjs" 2>&1)"; then echo "LULUS $u ($((SECONDS - mulai)) dtk)"; else echo "GAGAL $u"; tail -25 <<< "$keluar"; gagal+=("$u"); fi
done
[ ${#gagal[@]} -eq 0 ] && { echo "Semua uji cepat lulus."; exit 0; }
echo "Gagal: ${gagal[*]}"; exit 1
