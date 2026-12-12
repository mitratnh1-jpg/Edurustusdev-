/**
 * RUtusDev Edu - Quiz Studio Connected (Google Apps Script)
 * Versi script: 2.1.0 (mendukung pilihan ganda kompleks, menjodohkan, dan uraian)
 *
 * PASANG (ringkas): buka Spreadsheet milik Anda > Ekstensi > Apps Script > tempel seluruh kode ini >
 * jalankan fungsi setup() sekali (beri otorisasi) > Terapkan > Deployment baru > jenis "Aplikasi web" >
 * Jalankan sebagai: Saya | Yang memiliki akses: Siapa saja > salin URL aplikasi web ke Quiz Studio.
 * Token admin ada di sheet "Readme" setelah setup(). JANGAN bagikan Spreadsheet ini kepada murid.
 */
var VERSION = '2.1.0';
var MAX_BODY = 150000, MAX_EVENTS = 300, MAX_NAME = 80, MAX_CLASS = 40, MAX_TEXT = 500, MAX_ESSAY = 3000;
var SHEETS = {
  Attempts: ['attempt_id', 'submitted_at', 'quiz_id', 'quiz_title', 'quiz_version', 'student_name', 'student_class', 'student_number', 'started_at', 'finished_at', 'duration_seconds', 'active_seconds', 'score', 'correct_count', 'wrong_count', 'answered_count', 'unanswered_count', 'status', 'scoring_source', 'clock_source', 'warnings_shown', 'event_summary_json', 'answers_json'],
  Events: ['attempt_id', 'event_time', 'event_type', 'event_detail', 'event_sequence'],
  QuizConfig: ['quiz_id', 'quiz_version', 'quiz_title', 'settings_json', 'answer_key_json', 'active_status', 'registered_at'],
  Tokens: ['attempt_id', 'quiz_id', 'quiz_version', 'token_hash', 'name_key', 'issued_at_ms', 'expires_at_ms', 'status', 'student_name', 'student_class', 'student_number']
};

// ---------- utilitas ----------
function props_() { return PropertiesService.getScriptProperties(); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(code, message) { return out_({ ok: false, code: code, message: message }); }
function ss_() { var id = props_().getProperty('SHEET_ID'); if (!id) throw new Error('not_configured'); return SpreadsheetApp.openById(id); }
function sheet_(name) { var s = ss_().getSheetByName(name); if (!s) throw new Error('not_configured'); return s; }
function safe_(v) { if (typeof v !== 'string') return v; return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; }
function clip_(v, n) { return String(v == null ? '' : v).slice(0, n); }
function norm_(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }
function rand_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function isoId_(v) { return /^[A-Za-z0-9._:-]{1,80}$/.test(String(v || '')); }
function tsEq_(a, b) { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; var d = 0; for (var i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }

function rateLimited_() {
  var c = CacheService.getScriptCache(), k = 'rl:' + Math.floor(Date.now() / 60000), n = Number(c.get(k) || 0) + 1, limit = Number(props_().getProperty('MAX_REQ_PER_MIN') || 120);
  c.put(k, String(n), 120); return n > limit;
}

// ---------- titik masuk ----------
function doGet() {
  var configured = !!props_().getProperty('SHEET_ID');
  return out_({ ok: true, service: 'quiz-studio-connected', version: VERSION, configured: configured, enabled: props_().getProperty('ENABLED') !== 'false' });
}

function doPost(e) {
  try {
    if (props_().getProperty('ENABLED') === 'false') return fail_('disabled', 'Pengumpulan hasil dinonaktifkan oleh guru.');
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '';
    if (!raw || raw.length > MAX_BODY) return fail_('invalid', 'Ukuran data tidak valid.');
    var d; try { d = JSON.parse(raw); } catch (x) { return fail_('invalid', 'Data tidak dapat dibaca.'); }
    if (!d || typeof d !== 'object') return fail_('invalid', 'Data tidak valid.');
    if (rateLimited_()) return fail_('busy', 'Server sedang sibuk. Coba lagi sebentar.');
    var a = d.action;
    if (a === 'ping') return out_({ ok: true, version: VERSION, configured: !!props_().getProperty('SHEET_ID') });
    if (a === 'start') return start_(d);
    if (a === 'submit') return submitAttempt(d);
    if (a === 'adminPing' || a === 'registerQuiz' || a === 'deactivateQuiz') return admin_(a, d);
    return fail_('invalid', 'Aksi tidak dikenal.');
  } catch (err) {
    if (String(err && err.message) === 'not_configured') return fail_('not_configured', 'Script belum disiapkan. Jalankan setup() di Apps Script.');
    if (String(err && err.message) === 'busy') return fail_('busy', 'Server sedang sibuk. Coba lagi sebentar.');
    console.error(err); return fail_('error', 'Terjadi kesalahan di server.');
  }
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('busy');
  try { return fn(); } finally { lock.releaseLock(); }
}

// ---------- konfigurasi kuis ----------
function getConfig_(quizId, version) {
  var sh = sheet_('QuizConfig'), rows = sh.getDataRange().getValues(), found = null;
  for (var i = 1; i < rows.length; i++) { if (String(rows[i][0]) === quizId && Number(rows[i][1]) === Number(version) && String(rows[i][5]) === 'active') found = rows[i]; }
  if (!found) return null;
  try { return { title: String(found[2]), settings: JSON.parse(found[3]), key: JSON.parse(found[4]) }; } catch (e) { return null; }
}
function validateQuiz(quizId, version) {
  if (!isoId_(quizId)) return null; return getConfig_(quizId, version);
}

// ---------- mulai pengerjaan ----------
function start_(d) {
  var quizId = String(d.quiz_id || ''), ver = Number(d.quiz_version), name = clip_(d.student_name, MAX_NAME).trim(), kls = clip_(d.student_class, MAX_CLASS).trim();
  if (!isoId_(quizId) || !(ver >= 1) || !name) return fail_('invalid', 'Data awal tidak lengkap.');
  return withLock_(function () {
    var cfg = validateQuiz(quizId, ver); if (!cfg) return fail_('inactive', 'Kuis tidak aktif atau belum didaftarkan guru.');
    var nameKey = norm_(name) + '|' + norm_(kls), limit = Number(cfg.settings.attempt_limit || 0), now = Date.now();
    if (limit > 0) {
      var rows = sheet_('Tokens').getDataRange().getValues(), used = 0;
      for (var i = 1; i < rows.length; i++) if (String(rows[i][1]) === quizId && String(rows[i][4]) === nameKey && String(rows[i][7]) !== 'void') used++;
      if (used >= limit) return fail_('attempt_limit', 'Batas percobaan untuk nama dan kelas ini sudah tercapai.');
    }
    var dur = Number(cfg.settings.duration_seconds || 0), grace = Number(props_().getProperty('LATE_GRACE_SECONDS') || 600);
    var expires = now + (dur ? dur * 1000 : 6 * 3600 * 1000) + grace * 1000, aid = 'att-' + now.toString(36) + '-' + Utilities.getUuid().slice(0, 8), token = rand_();
    sheet_('Tokens').appendRow([aid, quizId, ver, hash_(token), safe_(nameKey), now, expires, 'issued', safe_(name), safe_(kls), safe_(clip_(d.student_number, 8))]);
    return out_({ ok: true, attempt_id: aid, token: token, started_at_ms: now, now_ms: now, deadline_ms: dur ? now + dur * 1000 : 0, version: VERSION });
  });
}

// ---------- kumpulkan hasil ----------
function given_(type, a) {
  if (!Array.isArray(a)) return false;
  if (type === 'multiple_select' || type === 'matching') return a.some(function (x) { return String(x == null ? '' : x).trim() !== ''; });
  return a.length > 0 && String(a[0]).trim() !== '';
}
function letters_(arr) { var o = {}, r = []; (arr || []).forEach(function (x) { var L = String(x).toUpperCase().trim(); if (L && !o[L]) { o[L] = 1; r.push(L); } }); return r.sort(); }

// Uraian tidak dinilai otomatis (tidak masuk pembagi skor). Menjodohkan memberi nilai per pasangan yang tepat.
function scoreAnswers_(keyList, answers) {
  var earned = 0, total = 0, ok = 0, bad = 0, blank = 0, manual = 0, review = {};
  keyList.forEach(function (q) {
    var a = answers[q.id] || [], pts = Number(q.points) || 0, t = q.type, given = given_(t, a), ratio = 0, key = q.key || [], hits = 0;
    if (t === 'essay') { manual++; if (!given) blank++; review[q.id] = { correct: false, manual: true, key: key, explanation: q.explanation || '' }; return; }
    total += pts;
    if (given) {
      if (t === 'short_answer') ratio = key.map(norm_).filter(Boolean).indexOf(norm_(a[0])) > -1 ? 1 : 0;
      else if (t === 'multiple_select') { var A = letters_(a), K = letters_(key); ratio = K.length && A.length === K.length && A.every(function (x, i) { return x === K[i]; }) ? 1 : 0; }
      else if (t === 'matching') { key.forEach(function (k, i) { if (norm_(a[i]) !== '' && norm_(a[i]) === norm_(k)) hits++; }); ratio = key.length ? hits / key.length : 0; }
      else ratio = String(a[0]).toLowerCase() === String(key[0]).toLowerCase() ? 1 : 0;
    }
    if (!given) blank++; else { earned += pts * ratio; if (ratio === 1) ok++; else bad++; }
    review[q.id] = { correct: given && ratio === 1, ratio: ratio, hits: hits, of: key.length, key: key, explanation: q.explanation || '' };
  });
  return { score: total ? Math.round(earned / total * 1000) / 10 : (manual ? null : 0), correct: ok, wrong: bad, unanswered: blank, manual: manual, review: review };
}

function cleanAnswers_(raw, keyList) {
  var out = {}; if (!raw || typeof raw !== 'object') return out;
  keyList.forEach(function (q) {
    var a = raw[q.id]; if (!Array.isArray(a) || !a.length) return;
    if (q.type === 'multiple_select') out[q.id] = a.slice(0, 8).map(function (x) { return clip_(x, 4); });
    else if (q.type === 'matching') out[q.id] = a.slice(0, 10).map(function (x) { return clip_(x, 200); });
    else if (q.type === 'essay') out[q.id] = [clip_(a[0], MAX_ESSAY)];
    else out[q.id] = [clip_(a[0], MAX_TEXT)];
  });
  return out;
}
function cleanEvents_(raw) {
  if (!Array.isArray(raw)) return []; return raw.slice(0, MAX_EVENTS).map(function (e, i) { return { type: clip_(e && e.type, 40).replace(/[^a-z_]/g, ''), at: clip_(e && e.at, 40), detail: clip_(e && e.detail, 120), sequence: Number(e && e.sequence) || (i + 1) }; });
}

function submitAttempt(d) {
  var aid = String(d.attempt_id || ''), token = String(d.token || ''), quizId = String(d.quiz_id || ''), ver = Number(d.quiz_version);
  if (!isoId_(aid) || !isoId_(quizId) || token.length < 32 || token.length > 128) return fail_('invalid', 'Data pengiriman tidak valid.');
  return withLock_(function () {
    var tsh = sheet_('Tokens'), rows = tsh.getDataRange().getValues(), idx = -1;
    for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === aid) { idx = i; break; }
    if (idx < 0) return fail_('invalid', 'Sesi pengerjaan tidak ditemukan.');
    var row = rows[idx];
    if (!tsEq_(String(row[3]), hash_(token)) || String(row[1]) !== quizId || Number(row[2]) !== ver) return fail_('invalid', 'Token pengerjaan tidak cocok.');
    if (String(row[7]) === 'submitted') { var prev = findAttempt_(aid); return out_({ ok: true, duplicate: true, result: prev }); }
    var now = Date.now(); if (now > Number(row[6])) { return fail_('expired', 'Waktu pengiriman sudah lewat. Hubungi guru untuk pengumpulan manual.'); }
    var cfg = validateQuiz(quizId, ver); if (!cfg) return fail_('inactive', 'Kuis tidak aktif.');
    var answers = cleanAnswers_(d.answers, cfg.key), events = cleanEvents_(d.events), g = scoreAnswers_(cfg.key, answers), answered = cfg.key.length - g.unanswered;
    var startedMs = Number(row[5]), dur = Math.round((now - startedMs) / 1000), deadline = Number(cfg.settings.duration_seconds || 0), cl = d.client || {}, hidden = Math.max(0, Math.min(dur, Number(cl.hidden_seconds) || 0));
    var status = d.reason === 'timeout' ? 'timeout' : d.reason === 'auto' ? 'auto_submitted' : 'submitted'; if (deadline && now > startedMs + deadline * 1000 + 15000) status = status + '_late';
    var summary = {}; events.forEach(function (e) { summary[e.type] = (summary[e.type] || 0) + 1; });
    var tz = Session.getScriptTimeZone(), fmt = function (ms) { return Utilities.formatDate(new Date(ms), tz, "yyyy-MM-dd'T'HH:mm:ssXXX"); };
    var attemptRow = { name: row[8], cls: row[9], num: row[10] };
    var rowOut = [aid, fmt(now), quizId, safe_(cfg.title), ver, safe_(attemptRow.name), safe_(attemptRow.cls), safe_(attemptRow.num), fmt(startedMs), fmt(now), dur, Math.max(0, dur - hidden), g.score, g.correct, g.wrong, answered, g.unanswered, status, 'apps_script', 'server', summary.warning_shown || 0, JSON.stringify(summary), savedAnswers_(cfg, answers)];
    writeSummary(rowOut); writeEvents(aid, events);
    tsh.getRange(idx + 1, 8).setValue('submitted');
    try { sendTeacherEmail(rowOut, cfg); } catch (mailErr) { console.error(mailErr); }
    var result = { score: g.score, correct: g.correct, wrong: g.wrong, unanswered: g.unanswered, manual_pending: g.manual, answered: answered, status: status, started_at: fmt(startedMs), finished_at: fmt(now), finished_ms: now, duration_seconds: dur };
    if (cfg.settings.show_explanation) result.review = g.review;
    return out_({ ok: true, result: result });
  });
}

// Jawaban uraian selalu disimpan (guru perlu membacanya untuk menilai); jawaban lain mengikuti pengaturan include_answers.
function savedAnswers_(cfg, answers) {
  if (cfg.settings.include_answers) return JSON.stringify(answers);
  var only = {}, any = false; cfg.key.forEach(function (q) { if (q.type === 'essay' && answers[q.id]) { only[q.id] = answers[q.id]; any = true; } });
  return any ? JSON.stringify(only) : '';
}

function findAttempt_(aid) {
  var rows = sheet_('Attempts').getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === aid) { var r = rows[i]; return { score: r[12], correct: r[13], wrong: r[14], answered: r[15], unanswered: r[16], status: r[17], started_at: String(r[8]), finished_at: String(r[9]), finished_ms: Date.now(), duration_seconds: r[10] }; }
  return null;
}
function writeSummary(rowOut) { sheet_('Attempts').appendRow(rowOut); }
function writeEvents(aid, events) {
  if (!events.length) return; var sh = sheet_('Events'), vals = events.map(function (e) { return [aid, safe_(e.at), safe_(e.type), safe_(e.detail), e.sequence]; });
  sh.getRange(sh.getLastRow() + 1, 1, vals.length, 5).setValues(vals);
}
function sendTeacherEmail(rowOut, cfg) {
  if (props_().getProperty('EMAIL_NOTIFY') !== 'true') return;
  var to = props_().getProperty('TEACHER_EMAIL'); if (!to || MailApp.getRemainingDailyQuota() < 1) return;
  MailApp.sendEmail(to, 'Hasil kuis: ' + cfg.title + ' - ' + rowOut[5], 'Nama: ' + rowOut[5] + '\nKelas: ' + rowOut[6] + '\nNilai: ' + rowOut[12] + '\nDurasi (detik): ' + rowOut[10] + '\nStatus: ' + rowOut[17] + '\nPeringatan: ' + rowOut[20]);
}

// ---------- admin (hanya guru, memakai token admin) ----------
function admin_(a, d) {
  var tok = props_().getProperty('ADMIN_TOKEN');
  if (!tok || !tsEq_(String(d.admin_token || ''), tok)) return fail_('unauthorized', 'Token admin salah.');
  if (a === 'adminPing') return out_({ ok: true, version: VERSION, sheet: ss_().getName() });
  return withLock_(function () {
    var q = d.config; if (!q || !isoId_(q.quiz_id) || !(Number(q.quiz_version) >= 1) || !Array.isArray(q.answer_key) || q.answer_key.length > 200) return fail_('invalid', 'Konfigurasi kuis tidak valid.');
    var sh = sheet_('QuizConfig'), rows = sh.getDataRange().getValues();
    for (var i = 1; i < rows.length; i++) if (String(rows[i][0]) === q.quiz_id && String(rows[i][5]) === 'active' && (a === 'deactivateQuiz' || Number(rows[i][1]) !== Number(q.quiz_version))) sh.getRange(i + 1, 6).setValue('inactive');
    if (a === 'deactivateQuiz') return out_({ ok: true });
    var key = q.answer_key.map(function (k) { return { id: clip_(k.id, 60), type: clip_(k.type, 20), points: Number(k.points) || 0, key: (Array.isArray(k.key) ? k.key : []).slice(0, 20).map(function (x) { return clip_(x, clip_(k.type, 20) === 'essay' ? 1000 : 200); }), explanation: clip_(k.explanation, 1000) }; });
    var s = q.settings || {}, settings = { duration_seconds: Number(s.duration_seconds) || 0, attempt_limit: Number(s.attempt_limit) || 0, question_count: key.length, show_explanation: !!s.show_explanation, include_answers: !!s.include_answers };
    if (s.teacher_email && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s.teacher_email))) props_().setProperty('TEACHER_EMAIL', String(s.teacher_email));
    sh.appendRow([q.quiz_id, Number(q.quiz_version), safe_(clip_(q.quiz_title, 120)), JSON.stringify(settings), JSON.stringify(key), 'active', new Date().toISOString()]);
    return out_({ ok: true, registered: key.length });
  });
}

// ---------- pemasangan oleh guru (jalankan dari editor Apps Script) ----------
function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(); props_().setProperty('SHEET_ID', ss.getId());
  Object.keys(SHEETS).forEach(function (n) { var sh = ss.getSheetByName(n) || ss.insertSheet(n); if (sh.getLastRow() === 0) { sh.getRange(1, 1, 1, SHEETS[n].length).setValues([SHEETS[n]]).setFontWeight('bold'); sh.setFrozenRows(1); } });
  var ro = ss.getSheetByName('Readme') || ss.insertSheet('Readme'); ro.clear();
  if (!props_().getProperty('ADMIN_TOKEN')) props_().setProperty('ADMIN_TOKEN', rand_());
  if (!props_().getProperty('TEACHER_EMAIL')) props_().setProperty('TEACHER_EMAIL', Session.getEffectiveUser().getEmail());
  if (!props_().getProperty('ENABLED')) props_().setProperty('ENABLED', 'true');
  ro.getRange(1, 1, 9, 2).setValues([['Quiz Studio Connected', 'Versi script ' + VERSION], ['Setup', new Date().toISOString()], ['Token admin (rahasia, tempel ke Quiz Studio)', props_().getProperty('ADMIN_TOKEN')], ['Aturan', 'Jangan bagikan Spreadsheet ini kepada murid. Hapus data sesuai kebijakan retensi sekolah.'], ['Kuota', 'Kuota dan batas eksekusi Google berlaku dan dapat berubah.'], ['Jika URL bocor', 'Jalankan disableEndpoint() atau rotateAdminToken(), lalu terapkan deployment baru.'], ['Email notifikasi', 'Nonaktif secara bawaan. Jalankan enableEmail() untuk mengaktifkan.'], ['Sheet', 'Attempts, Events, QuizConfig (berisi kunci jawaban), Tokens'], ['Catatan', 'Aktivitas browser adalah indikator teknis, bukan bukti kecurangan.']]);
  ro.setColumnWidth(1, 300); ro.setColumnWidth(2, 520); return 'Setup selesai. Token admin ada di sheet Readme.';
}
function setup() { return setupSheets(); }
function onOpen() { try { SpreadsheetApp.getUi().createMenu('Quiz Studio').addItem('Setup / perbaiki sheet', 'setupSheets').addItem('Putar token admin', 'rotateAdminToken').addItem('Nonaktifkan endpoint', 'disableEndpoint').addItem('Aktifkan endpoint', 'enableEndpoint').addItem('Aktifkan email notifikasi', 'enableEmail').addToUi(); } catch (e) { /* konteks tanpa UI */ } }
function rotateAdminToken() { props_().setProperty('ADMIN_TOKEN', rand_()); var ro = ss_().getSheetByName('Readme'); if (ro) ro.getRange(3, 2).setValue(props_().getProperty('ADMIN_TOKEN')); }
function disableEndpoint() { props_().setProperty('ENABLED', 'false'); }
function enableEndpoint() { props_().setProperty('ENABLED', 'true'); }
function enableEmail() { props_().setProperty('EMAIL_NOTIFY', 'true'); }
function disableEmail() { props_().setProperty('EMAIL_NOTIFY', 'false'); }
