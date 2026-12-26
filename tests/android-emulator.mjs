import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const APK = process.argv[2], FOTO = process.env.FOTO || 'foto-emulator', PKG = 'com.rutusdev.edu.hadir';
fs.mkdirSync(FOTO, { recursive: true });
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; return c; };
const jeda = (ms) => new Promise((r) => setTimeout(r, ms));
const adb = (...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120000 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || ''); } };
const sh = (s) => adb('shell', s);
const API = Number(sh('getprop ro.build.version.sdk').trim());
const tunggu = async (f, s = 30) => { for (let i = 0; i < s * 2; i++) { const v = await f(); if (v) return v; await jeda(500); } return null; };
const layar = () => {
  sh('rm -f /sdcard/u.xml; uiautomator dump /sdcard/u.xml');
  return [...sh('cat /sdcard/u.xml').matchAll(/<node [^>]*>/g)].map(([n]) => {
    const at = (k) => (n.match(new RegExp(` ${k}="([^"]*)"`)) || [])[1] || '';
    const [x1, y1, x2, y2] = (at('bounds').match(/\d+/g) || [0, 0, 0, 0]).map(Number);
    return { teks: at('text'), id: at('resource-id').split('/').pop(), x: (x1 + x2) / 2, y: (y1 + y2) / 2 };
  });
};
const cari = (id, teks, s = 30) => tunggu(() => layar().find((n) => (!id || n.id === id) && (!teks || n.teks.includes(teks))), s);
const ketuk = async (id, teks) => { const n = await cari(id, teks); if (n) sh(`input tap ${Math.round(n.x)} ${Math.round(n.y)}`); return ok(!!n, `ketuk ${id || teks}`); };
const foto = (n) => { sh('screencap -p /sdcard/f.png'); adb('pull', '/sdcard/f.png', `${FOTO}/api${API}-${n}.png`); };
const sandi = (j) => Buffer.from(JSON.stringify({ v: 1, j })).toString('base64url');
const JADWAL = [[1, '07:00', 'X A', 'Fisika', 'R.1'], [5, '13:30', 'X B', 'Bahasa Jepang 日本語', '']];
const buka = (q) => sh(`am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'hadirguru://reminder?${q}'`);
const alarm = () => new Set([...sh('dumpsys alarm').matchAll(/Alarm\{(\w+) [^}]*com\.rutusdev\.edu\.hadir\}/g)].map((m) => m[1])).size;
const jumlahAlarm = async (n, s = 20) => (await tunggu(() => alarm() === n, s)) !== null;
const pesan = () => sh('dumpsys notification --noredact');
const waktu = (ms) => { const d = new Date(ms).toISOString(); sh(`date -u ${d.slice(5, 7)}${d.slice(8, 10)}${d.slice(11, 13)}${d.slice(14, 16)}${d.slice(0, 4)}.${d.slice(17, 19)}`); console.log('jam HP:', sh("date '+%F %T %z'").trim()); };
const zona = (z) => { if (API >= 31) sh(`cmd alarm set-timezone ${z}`); else sh(`service call alarm 3 s16 ${z}`); ok(sh('getprop persist.sys.timezone').trim() === z, `zona waktu HP: ${z}`); };
const siap = async () => { adb('wait-for-device'); await tunggu(() => sh('getprop sys.boot_completed').trim() === '1', 240); await jeda(8000); adb('root'); await jeda(3000); adb('wait-for-device'); sh('wm dismiss-keyguard; input keyevent 82; settings put system screen_off_timeout 1800000'); };
const mati = () => !sh(`ps ${API >= 26 ? '-A ' : ''}| grep ${PKG}`).trim();
const tutup = async () => {
  sh('input keyevent 3');
  await jeda(1500);
  if (await tunggu(() => { sh(`am kill ${PKG}`); return mati(); }, 20)) return true;
  console.log('am kill belum menutup proses:', sh(`ps ${API >= 26 ? '-A ' : ''}| grep ${PKG}`).trim());
  return !!(await tunggu(() => { for (const b of sh(`ps ${API >= 26 ? '-A ' : ''}| grep ${PKG}`).trim().split('\n')) { const pid = b.trim().split(/\s+/)[1]; if (/^\d+$/.test(pid)) sh(`kill -9 ${pid}`); } return mati(); }, 10));
};
const rincian = () => console.log([...sh('dumpsys alarm').matchAll(/[^\n]*com\.rutusdev\.edu\.hadir[^\n]*/g)].slice(0, 20).map((m) => m[0].trim().slice(0, 200)).join('\n'), '\n---\n', pesan().split('\n').filter((b) => /rutusdev|Mengajar pukul/.test(b)).slice(0, 20).map((b) => b.trim().slice(0, 200)).join('\n'));
const wib = (...t) => Date.UTC(...t) - 7 * 3600000;

await siap();
console.log('API', API, sh('dumpsys package com.android.chrome | grep versionName').trim().split('\n')[0]);
ok(/Success/.test(adb('install', '-r', '-g', APK)), 'APK terpasang');
const cariLayanan = sh(API >= 26 ? 'cmd package query-services --components -a android.support.customtabs.trusted.TRUSTED_WEB_ACTIVITY_SERVICE' : `dumpsys package ${PKG}`);
ok(cariLayanan.includes(`${PKG}/.DelegationService`), 'layanan Play Billing bisa ditemukan Chrome');
if (API >= 33) sh(`pm revoke ${PKG} android.permission.POST_NOTIFICATIONS`);

if (API >= 34) {
  sh("echo 'chrome --disable-fre --no-first-run --no-default-browser-check --remote-allow-origins=* --disable-digital-asset-link-verification-for-url=https://app.edu.rutusdev.com' > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome");
  sh(`am start -W -n ${PKG}/.LauncherActivity`);
  adb('forward', 'tcp:9333', 'localabstract:chrome_devtools_remote');
  const laman = await tunggu(async () => { try { return (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page' && /app\.edu\.rutusdev\.com/.test(t.url)); } catch { return null; } }, 60);
  foto('twa');
  if (ok(!!laman, 'TWA membuka app.edu.rutusdev.com di Chrome')) {
    await jeda(6000);
    const ws = new WebSocket(laman.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    let no = 0;
    const jalan = (expression) => new Promise((r) => { const id = ++no; const f = (e) => { const d = JSON.parse(e.data); if (d.id === id) { ws.removeEventListener('message', f); r(d.result?.result?.value); } }; ws.addEventListener('message', f); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, userGesture: true, awaitPromise: true, returnByValue: true } })); setTimeout(() => r(undefined), 15000); });
    const rujukan = await jalan('document.referrer');
    console.log('document.referrer:', rujukan, '| agen:', await jalan('navigator.userAgent'));
    ok(String(rujukan).startsWith(`android-app://${PKG}`), 'TWA: rujukan aplikasi terbaca web');
    const HAL = "JSON.stringify({url:location.href,payment:document.featurePolicy&&document.featurePolicy.allowsFeature('payment'),usb:document.featurePolicy.allowsFeature('usb'),lewatWorker:!!document.querySelector('link[rel=manifest][href=\"/manifest.webmanifest\"]'),sw:!!(navigator.serviceWorker&&navigator.serviceWorker.controller),nav:performance.getEntriesByType('navigation').map(n=>[n.type,n.transferSize,n.responseStatus,n.nextHopProtocol,n.deliveryType,n.workerStart])})";
    console.log('Halaman pertama:', await jalan(HAL));
    for (const mode of ['navigate', 'cors']) for (let i = 0; i < 4; i++) { const r = await fetch('https://app.edu.rutusdev.com/akun/', { headers: { 'Sec-Fetch-Mode': mode, 'Sec-Fetch-Dest': mode === 'navigate' ? 'document' : 'empty', Accept: 'text/html' } }); console.log('server', mode, r.status, r.headers.get('permissions-policy'), r.headers.get('cf-cache-status'), r.headers.get('cf-ray')); }
    const dok = [];
    ws.addEventListener('message', (e) => { const d = JSON.parse(e.data); if (d.method === 'Network.responseReceived' && d.params.type === 'Document') dok.push(d.params.response); });
    for (const method of ['Network.enable', 'Page.enable', 'Page.reload']) ws.send(JSON.stringify({ id: ++no, method, params: {} }));
    await jeda(8000);
    for (const r of dok) console.log('dokumen:', r.url, r.status, r.protocol, 'cache', r.fromDiskCache, 'sw', r.fromServiceWorker, JSON.stringify(Object.fromEntries(Object.entries(r.headers).filter(([k]) => /permissions|cache|etag|age/i.test(k)))));
    console.log('Setelah muat ulang:', await jalan(HAL));
    adb('logcat', '-c');
    const TOKO = "(async()=>{if(!('getDigitalGoodsService' in window))return 'tidak ada';try{const s=await getDigitalGoodsService('https://play.google.com/billing');try{return 'daftar: '+(await s.getDetails(['hadir_pro_guru'])).length}catch(e){return 'getDetails: '+e.message}}catch(e){return 'layanan: '+e.message}})()";
    const toko = await jalan(TOKO);
    console.log('Digital Goods:', toko);
    await jeda(2000);
    console.log(adb('logcat', '-d').split('\n').filter((x) => /TWAClient|TWAConnection|TrustedWeb|DigitalGoods|PermissionUpdater|OriginVerif|AndroidRuntime|DelegationService|rutusdev|PlayBilling|BillingClient/i.test(x)).slice(-60).map((x) => x.slice(0, 260)).join('\n'));
    console.log(sh(`dumpsys activity services ${PKG}`).split('\n').slice(0, 25).join('\n'));
    console.log(sh(`dumpsys package ${PKG} | grep -iE "verif|domain|app.edu" | head -20`));
    const tautan = `intent://reminder?d=${sandi(JADWAL)}#Intent;scheme=hadirguru;package=${PKG};end`;
    await jalan(`(()=>{const a=document.createElement('a');a.href=${JSON.stringify(tautan)};a.target='_top';a.textContent='x';document.body.append(a);a.click();return 1})()`);
    ok(!!(await cari('reminderHead', 'Pasang pengingat', 20)), 'TWA: ketukan tautan intent di Chrome membuka layar pengingat');
    foto('dari-chrome');
    ws.close();
    await ketuk('reminderClose');
  }
  sh('am clear-debug-app');
}

sh('settings put global auto_time 0; settings put global auto_time_zone 0');
zona('Asia/Jakarta');
waktu(wib(2026, 11, 21, 6, 0, 0));
adb('logcat', '-b', 'crash', '-c');

buka('d=rusak');
ok(!!(await cari('reminderHead', 'Jadwal tidak bisa dibaca')), 'data rusak ditolak tanpa galat');
ok(alarm() === 0, 'data rusak tidak memasang alarm');
await ketuk('reminderClose');

buka(`d=${sandi(JADWAL)}`);
ok(!!(await cari('reminderHead', 'Pasang pengingat mengajar?')), 'layar konfirmasi tampil');
ok(!!(await cari('reminderList', 'Senin 07.00')), 'daftar jadwal tampil');
ok(alarm() === 0, 'belum ada alarm sebelum disetujui');
foto('konfirmasi');
await ketuk('reminderConfirm');
if (API >= 33) { ok(!!(await cari('permission_allow_button')), 'izin notifikasi diminta'); foto('izin'); await ketuk('permission_allow_button'); }
ok(!!(await cari('reminderBody', '2 jadwal, 10 menit')), 'layar terpasang tampil');
foto('terpasang');
ok(await jumlahAlarm(2), `dua alarm terpasang (${alarm()})`);
if (API >= 34) {
  ok(!!(await cari('', 'bisa telat')), 'penjelasan alarm tepat waktu tampil saat izinnya belum ada');
  await ketuk('reminderExactButton');
  await jeda(3000);
  foto('pengaturan-alarm');
  ok(!layar().some((n) => n.id === 'reminderHead'), 'tombol membuka Pengaturan alarm');
  sh('input keyevent 4');
  await jeda(1000);
}
await ketuk('reminderClose');

buka(`d=${sandi(JADWAL)}`);
ok(!!(await cari('reminderBody', 'Pengingat lama (2 jadwal) akan diganti')), 'pemasangan kedua memberi tahu pengingat lama diganti');
await ketuk('reminderConfirm');
await cari('reminderHead', 'Pengingat terpasang');
await jeda(1500);
ok(alarm() === 2, `pemasangan dua kali tidak menggandakan alarm (${alarm()})`);
await ketuk('reminderClose');

ok(await tutup(), 'aplikasi tertutup');
waktu(wib(2026, 11, 21, 6, 49, 45));
ok(!!(await tunggu(() => pesan().includes('Mengajar pukul 07.00: X A'), 60)), 'notifikasi muncul saat aplikasi tertutup, tanpa izin alarm tepat');
ok((pesan().match(/NotificationRecord\([^\n]*com\.rutusdev\.edu\.hadir/g) || []).length === 1, 'notifikasi tidak dobel');
ok(await jumlahAlarm(2), 'alarm minggu depan langsung terpasang');
sh('cmd statusbar expand-notifications');
await jeda(2000);
foto('notifikasi');
adb('logcat', '-c');
await ketuk('', 'Mengajar pukul 07.00');
ok(!!(await tunggu(() => /START u0[^\n]*com\.rutusdev\.edu\.hadir\/\.LauncherActivity/.test(adb('logcat', '-d', '-b', 'all')), 15)), 'ketuk notifikasi membuka aplikasi');
sh('cmd statusbar collapse');

if (API >= 34) {
  sh(`appops set ${PKG} SCHEDULE_EXACT_ALARM allow`);
  await jeda(4000);
  const tepat = sh('dumpsys alarm').split(/(?=Alarm\{)/).filter((b) => /^Alarm\{[^}]*com\.rutusdev\.edu\.hadir\}/.test(b) && /window=0\b/.test(b)).length;
  ok(tepat >= 2, `izin alarm tepat diberikan: alarm dipasang ulang menjadi tepat (${tepat})`);
}

ok(/Success/.test(adb('install', '-r', APK)) && await jumlahAlarm(2), 'alarm terpasang lagi setelah aplikasi diperbarui');
zona('Asia/Makassar');
await jeda(3000);
ok(await jumlahAlarm(2), 'alarm tetap dua setelah zona waktu berubah');

adb('reboot');
await jeda(15000);
await siap();
ok(await jumlahAlarm(2, 120), `alarm terpasang lagi setelah HP dinyalakan ulang (${alarm()})`);
sh('settings put global auto_time 0; settings put global auto_time_zone 0');
zona('Asia/Makassar');
await jeda(3000);
await tutup();
waktu(Date.UTC(2026, 11, 25, 13, 19, 45) - 8 * 3600000);
ok(!!(await tunggu(() => pesan().includes('Mengajar pukul 13.30: X B'), 60)), 'setelah restart dan pindah zona, notifikasi muncul pada jam setempat');

sh(`am force-stop ${PKG}`);
waktu(Date.UTC(2027, 0, 1, 13, 24, 0) - 8 * 3600000);
await jeda(2000);
ok(alarm() === 0 && !pesan().includes('Mengajar pukul 13.30: X B'), 'aplikasi dihentikan paksa: alarm hilang');
sh(`am start -W -n ${PKG}/.LauncherActivity`);
ok(!!(await tunggu(() => pesan().includes('Mengajar pukul 13.30: X B'), 60)), 'aplikasi dibuka setelah waktu pengingat lewat, sebelum jam mengajar: notifikasi menyusul');
ok(await jumlahAlarm(2), 'alarm terpasang lagi setelah aplikasi dibuka');
sh(`am force-stop ${PKG}`);
if (!ok(!!(await tunggu(() => alarm() === 0 && !pesan().includes('Mengajar pukul 13.30: X B'), 30)), 'dihentikan paksa lagi: alarm dan notifikasi bersih')) rincian();
sh('am force-stop com.android.chrome');
await jeda(3000);
console.log(sh(`am start -W -n ${PKG}/.LauncherActivity`).trim());
await jeda(15000);
if (!ok(!pesan().includes('Mengajar pukul 13.30: X B'), 'aplikasi dibuka lagi: pengingat yang sama tidak diulang')) rincian();
if (!ok(await jumlahAlarm(2), `alarm minggu depan terpasang setelah dibuka lagi (${alarm()})`)) rincian();

buka('a=mati');
ok(!!(await cari('reminderHead', 'Matikan pengingat mengajar?')), 'konfirmasi matikan tampil');
ok(alarm() === 2, 'alarm belum hilang sebelum disetujui');
foto('matikan');
await ketuk('reminderConfirm');
ok(!!(await cari('reminderHead', 'Pengingat dimatikan')) && await jumlahAlarm(0), 'semua alarm terhapus setelah dimatikan');
await ketuk('reminderClose');

if (API >= 33) {
  sh(`pm clear ${PKG}`);
  sh(`pm revoke ${PKG} android.permission.POST_NOTIFICATIONS; pm clear-permission-flags ${PKG} android.permission.POST_NOTIFICATIONS user-set user-fixed`);
  await jeda(3000);
  ok(await tutup(), 'data aplikasi dihapus dan prosesnya selesai ditutup');
  waktu(Date.UTC(2027, 0, 4, 6, 0, 0) - 8 * 3600000);
  await jeda(2000);
  for (let i = 1; i <= 3; i++) {
    console.log(`buka pengingat, percobaan ${i}:`, buka(`d=${sandi(JADWAL)}`).trim().replace(/\s*\n\s*/g, ' | '));
    if (await cari('reminderConfirm', '', 20)) break;
    console.log('layar aktif:', sh('dumpsys activity activities | grep -E "ResumedActivity|mCurrentFocus"').trim(), '|', layar().map((n) => n.teks).filter(Boolean).slice(0, 12).join(' ; '));
    foto(`belum-terbuka-${i}`);
  }
  await ketuk('reminderConfirm');
  await ketuk('permission_deny_button');
  ok(!!(await cari('', 'Notifikasi aplikasi ini mati')), 'izin notifikasi ditolak: penjelasan tampil');
  foto('izin-ditolak');
  await ketuk('reminderClose');
  waktu(Date.UTC(2027, 0, 4, 6, 49, 45) - 8 * 3600000);
  await jeda(35000);
  ok(!pesan().includes('Mengajar pukul 07.00') && await jumlahAlarm(2), 'izin ditolak: alarm berbunyi tanpa notifikasi dan tanpa galat');
}
const galat = adb('logcat', '-d', '-b', 'crash');
ok(!galat.includes(PKG), 'tanpa galat aplikasi selama pengujian');
if (galat.includes(PKG)) console.log(galat.slice(0, 4000));
console.log(gagal ? `EMULATOR GAGAL (${gagal})` : 'EMULATOR LULUS');
process.exit(gagal ? 1 : 0);
