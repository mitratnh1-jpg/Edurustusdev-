/**
 * Skrip Google Apps Script otomatis (halaman materi + penerima nilai ke Spreadsheet): guru cukup menyalin satu kode, menerapkannya sebagai Aplikasi Web,
 * lalu seluruh materi unit tampil sebagai halaman web (tautan ?u=nomor-unit). Seperti Code.gs Quiz Studio,
 * tetapi HTML materi sudah tertanam di dalam skrip sehingga tidak perlu server atau akun lain.
 */

export interface MateriScriptUnit {
  nomor: number;
  judul: string;
  html: string;
}

/** Literal string JS yang aman untuk disisipkan ke Code.gs. */
function literal(v: unknown): string {
  return JSON.stringify(JSON.stringify(v)).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}

export function buildMateriAppsScript(units: MateriScriptUnit[]): string {
  const data = units.map((u) => ({ n: u.nomor, t: u.judul, h: u.html }));
  return `/**
 * RUtusDev Edu - Materi Web (Google Apps Script)
 * Versi script: 2.0.0 | Memuat ${units.length} unit materi.
 *
 * PASANG: script.google.com > Proyek baru > tempel seluruh kode ini > Simpan > pilih fungsi "siapkan" > Jalankan
 * (izinkan akses) > Terapkan > Deployment baru > Aplikasi web > Jalankan sebagai: Saya, akses: Siapa saja >
 * salin URL /exec ke Perangkat Ajar. Jika materi diubah: tempel kode baru > Kelola deployment > Edit > Versi baru.
 */
var UNITS = JSON.parse(${literal(data)});

function doGet(e) {
  var u = e && e.parameter && e.parameter.u ? String(e.parameter.u) : '';
  for (var i = 0; i < UNITS.length; i++) {
    if (String(UNITS[i].n) === u) return page_(UNITS[i].t, UNITS[i].h);
  }
  if (UNITS.length === 1) return page_(UNITS[0].t, UNITS[0].h);
  return index_();
}

function page_(title, html) {
  // Halaman di Apps Script otomatis tahu alamat pengiriman nilainya sendiri
  var url = ScriptApp.getService().getUrl();
  var out = html.replace('<script>var CFG=', function () {
    return '<script>window.AX_EXEC=' + JSON.stringify(url) + '</' + 'script><script>var CFG=';
  });
  return HtmlService.createHtmlOutput(out)
    .setTitle(title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/** Jalankan sekali: meminta izin, membuat spreadsheet nilai, lalu menampilkan tautannya di log. */
function siapkan() {
  Logger.log('Spreadsheet nilai: ' + sheet_().getParent().getUrl());
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('SHEET_ID');
  var ss = id ? SpreadsheetApp.openById(id) : null;
  if (!ss) {
    ss = SpreadsheetApp.create('Nilai Materi - Rutusdev Edu');
    props.setProperty('SHEET_ID', ss.getId());
  }
  var sh = ss.getSheetByName('Nilai');
  if (!sh) {
    sh = ss.insertSheet('Nilai');
    sh.appendRow(['Waktu', 'Materi', 'Nama', 'Kelas', 'Nilai', 'Benar', 'Soal Otomatis', 'Jawaban Uraian', 'Refleksi']);
    sh.setFrozenRows(1);
  }
  return sh;
}

/** Teks murid tidak boleh dibaca sebagai rumus oleh Spreadsheet. */
function aman_(v, maks) {
  var t = String(v === null || v === undefined ? '' : v).slice(0, maks);
  return /^[=+\\-@\\t\\r]/.test(t) ? "'" + t : t;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = e && e.postData ? e.postData.contents : '';
    if (!body || body.length > 30000) return json_({ ok: false });
    var d = JSON.parse(body);
    if (d.format !== 'rutus-materi-submit' || !String(d.nama || '').trim()) return json_({ ok: false });
    lock.waitLock(20000);
    // Kiriman yang sama persis (mis. tombol ditekan lagi saat sinyal lemah) tidak dicatat dua kali
    var kunci = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, body, Utilities.Charset.UTF_8));
    var cache = CacheService.getScriptCache();
    if (!cache.get(kunci)) {
      sheet_().appendRow([new Date(), aman_(d.materi, 200), aman_(d.nama, 60), aman_(d.kelas, 30),
        typeof d.nilai === 'number' ? d.nilai : 'menunggu guru', Number(d.benar) || 0, Number(d.soal) || 0,
        aman_(d.uraian, 8000), aman_(d.refleksi, 3000)]);
      cache.put(kunci, '1', 21600);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function index_() {
  var base = ScriptApp.getService().getUrl();
  var items = UNITS.map(function (x) {
    return '<li><a target="_top" href="' + base + '?u=' + x.n + '">Unit ' + x.n + ': ' + esc_(x.t) + '</a></li>';
  }).join('');
  var html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><style>body{font:16px/1.7 system-ui,sans-serif;background:#fcfbfa;color:#0d0d0e;margin:0;padding:1rem}main{max-width:46rem;margin:0 auto}li{margin:.5rem 0}a{color:#0369A1}</style></head><body><main><h1>Daftar Materi</h1><ol>' + items + '</ol></main></body></html>';
  return HtmlService.createHtmlOutput(html)
    .setTitle('Daftar Materi')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
`;
}

/** URL aplikasi web Apps Script yang sah (berakhiran /exec atau /dev), tanpa query. */
export function normalizeScriptUrl(input: string): string | null {
  const m = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+\/|macros\/)s\/[A-Za-z0-9_-]+\/(?:exec|dev)/.exec((input || '').trim());
  return m ? m[0] : null;
}
