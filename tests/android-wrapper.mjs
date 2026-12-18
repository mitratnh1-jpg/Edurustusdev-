import fs from 'node:fs';
const R = new URL('..', import.meta.url), rd = p => fs.readFileSync(new URL(p, R), 'utf8');
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const twa = JSON.parse(rd('android/twa-manifest.json')), al = JSON.parse(rd('web/public/.well-known/assetlinks.json'));
const g = rd('android/app/build.gradle'), man = rd('android/app/src/main/AndroidManifest.xml'), dl = rd('android/app/src/main/java/com/rutusdev/edu/hadir/DelegationService.java');
const num = re => Number((g.match(re) || [])[1] || 0);
const ver = v => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0);
ok(twa.packageId === 'com.rutusdev.edu.hadir' && al[0].target.package_name === twa.packageId, 'wrapper: nama paket sama dengan assetlinks.json');
ok(twa.host === 'app.edu.rutusdev.com' && twa.startUrl === '/akun/' && /hostName: 'app\.edu\.rutusdev\.com'/.test(g) && /launchUrl: '\/akun\/'/.test(g), 'wrapper: membuka host app di /akun/');
ok(num(/targetSdkVersion (\d+)/) >= 36 && num(/compileSdkVersion (\d+)/) >= 36, 'wrapper: target dan compile API 36 atau lebih');
const bill = (g.match(/com\.google\.androidbrowserhelper:billing:([\d.]+)/) || [])[1] || '0.0.0';
ok(ver(bill) >= ver('1.2.0'), 'wrapper: billing ABH 1.2.0 atau lebih (Play Billing Library 8)');
ok(twa.features?.playBilling?.enabled === true && /playbilling\.provider\.PaymentActivity/.test(man) && /org\.chromium\.intent\.action\.PAY/.test(man) && /DigitalGoodsRequestHandler/.test(dl), 'wrapper: Play Billing terpasang (PaymentActivity, Digital Goods)');
ok(!/firebase|play-services-ads|gms:play-services-analytics|appsflyer|facebook|adjust|amplitude|mixpanel|crashlytics|sentry/i.test(g + man), 'wrapper: tanpa SDK iklan atau analitik');
ok(!/localhost|127\.0\.0\.1|http:\/\//.test(g.replace(/http:\/\/(schemas\.android\.com|www\.apache\.org)[^'"\s]*/g, '')), 'wrapper: tanpa URL lokal atau http');
ok(twa.enableNotifications === false && !/POST_NOTIFICATIONS/.test(man), 'wrapper: tanpa izin notifikasi');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(d + '/' + e.name) : [d + '/' + e.name]);
ok(!walk(new URL('android', R).pathname).some(f => /\.(keystore|jks|aab|apk)$|keystore\.properties$/.test(f)), 'wrapper: tidak ada kunci tanda tangan atau AAB di repo');
ok(/System\.getenv\('ANDROID_KEYSTORE'\)/.test(g), 'wrapper: kunci unggah hanya dari variabel lingkungan');
const FP = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/, fps = al[0].target.sha256_cert_fingerprints;
ok(Array.isArray(fps) && fps.every(f => FP.test(f)), 'assetlinks: format fingerprint SHA-256 valid');
if (process.argv.includes('--rilis')) {
  ok(fps.length > 0, 'rilis: assetlinks.json berisi fingerprint Play App Signing');
  ok(Number(twa.appVersionCode) >= 1 && new RegExp('versionCode ' + twa.appVersionCode + '\\b').test(g), 'rilis: versionCode build.gradle sama dengan twa-manifest.json');
}
console.log(fail ? `WRAPPER ANDROID GAGAL (${fail})` : 'WRAPPER ANDROID LULUS');
process.exit(fail ? 1 : 0);
