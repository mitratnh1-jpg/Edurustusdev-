/**
 * Skrip Google Apps Script otomatis: guru cukup menyalin satu kode, menerapkannya sebagai Aplikasi Web,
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
 * Versi script: 1.0.0 | Memuat ${units.length} unit materi.
 *
 * PASANG (ringkas): buka script.google.com > Proyek baru > hapus isi bawaan > tempel seluruh kode ini >
 * Terapkan > Deployment baru > jenis "Aplikasi web" > Jalankan sebagai: Saya | Yang memiliki akses: Siapa saja >
 * Terapkan > salin URL aplikasi web (berakhiran /exec) ke Perangkat Ajar.
 * Tautan tiap unit: URL?u=NOMOR_UNIT. Jika materi diubah, tempel ulang kode baru lalu
 * Terapkan > Kelola deployment > Edit > Versi baru.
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
  return HtmlService.createHtmlOutput(html)
    .setTitle(title)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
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
