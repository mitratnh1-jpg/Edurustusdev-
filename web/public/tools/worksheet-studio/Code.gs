/**
 * Rutusdev Edu — Worksheet Studio: penerima hasil murid ke Google Spreadsheet milik guru.
 *
 * PASANG: buat Spreadsheet baru > Ekstensi > Apps Script > hapus isi bawaan, tempel seluruh kode ini >
 * Terapkan > Deployment baru > jenis "Aplikasi web" > Jalankan sebagai: Saya > Yang memiliki akses: Siapa saja >
 * Terapkan, beri otorisasi > salin URL yang berakhiran /exec ke tab Kirim di Worksheet Studio.
 * Setelah mengubah kode, buat deployment versi baru. JANGAN bagikan Spreadsheet ini kepada murid.
 * Foto dan gambar tidak dikirim lewat jalur ini; murid mengirim berkas JSON bila diminta.
 */
var MAX_BODY = 100000;
var HASIL = ['attempt_id', 'diterima', 'lembar', 'versi', 'nama', 'kelas', 'selesai', 'durasi_detik', 'nilai_otomatis', 'benar', 'salah', 'perlu_dicek', 'terisi', 'skor_guru', 'catatan_guru'];
var JAWABAN = ['attempt_id', 'nama', 'no', 'pertanyaan', 'jawaban', 'hasil'];

function out_(t) { return ContentService.createTextOutput(t); }
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function clip_(v, n) { return safe_(String(v == null ? '' : v).slice(0, n)); }
function sheet_(ss, name, head) {
  var s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); }
  return s;
}

function doGet() { return out_('Worksheet Studio siap menerima hasil.'); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (!raw || raw.length > MAX_BODY) return out_('ditolak: ukuran');
    var d = JSON.parse(raw);
    if (d.format !== 'rutus-worksheet-submit' || !d.student || !d.worksheet || !d.result || !Array.isArray(d.rows)) return out_('ditolak: format');
    lock.waitLock(10000);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var h = sheet_(ss, 'Hasil', HASIL), a = sheet_(ss, 'Jawaban', JAWABAN);
    var id = clip_(d.attempt, 200);
    if (h.createTextFinder(id).matchEntireCell(true).findNext()) return out_('ok: sudah ada');
    var r = d.result;
    h.appendRow([id, new Date(), clip_(d.worksheet.title, 120), clip_(d.worksheet.version, 10), clip_(d.student.name, 80), clip_(d.student['class'], 40),
      clip_(d.finished_at, 40), Number(d.duration_sec) || 0, r.score == null ? '' : Number(r.score), Number(r.correct) || 0, Number(r.wrong) || 0, Number(r.pending) || 0,
      clip_(r.answered + '/' + r.questions, 20), '', '']);
    var rows = d.rows.slice(0, 200).map(function (x) {
      return [id, clip_(d.student.name, 80), clip_(x.n, 10), clip_(x.q, 300), clip_(x.a, 1000), clip_(x.g, 40)];
    });
    if (rows.length) a.getRange(a.getLastRow() + 1, 1, rows.length, JAWABAN.length).setValues(rows);
    return out_('ok');
  } catch (err) {
    return out_('gagal');
  } finally {
    try { lock.releaseLock(); } catch (x) { }
  }
}
