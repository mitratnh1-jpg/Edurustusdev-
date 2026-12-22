// Uji Quiz Studio 2.0: schema/parser (core.js) + Apps Script (Code.gs) dengan layanan Google tiruan. Jalankan: node tests/quiz-studio.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
const D = fileURLToPath(new URL('../web/public/tools/quiz-studio/', import.meta.url));
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };

// ---------- core.js ----------
await import(D + 'core.js'); const QS = globalThis.QS;
const md = `# Kuis Inggris\n## Bagian A\n### 1. Purpose of descriptive text?\nA. To entertain\nB. To describe\nC. To explain\nD. To retell\nANSWER: B\nEXPLANATION: Describes a subject.\n### 2. Simple present? A. She visited. B. She is visiting. C. She visits. D. She will visit.\nANSWER: C\n3. Capital of France?\nANSWER: Paris; paris\n4. Sky is blue.\nTYPE: true_false\nANSWER: true\n5. Ambigu\nA. x\nB. y\nANSWER: E\n6. Tanpa kunci\nA. x\nB. y\n`;
const pm = QS.parseMarkdown(md);
ok(pm.title === 'Kuis Inggris' && pm.questions.length === 6, 'Markdown: judul + 6 soal');
ok(pm.questions[0].answer_key[0] === 'B' && pm.questions[0].section === 'Bagian A' && pm.questions[0].explanation.startsWith('Describes'), 'Markdown: kunci, bagian, pembahasan');
ok(pm.questions[1].type === 'multiple_choice' && pm.questions[1].options.length === 4 && pm.questions[1].answer_key[0] === 'C', 'Markdown: opsi sebaris');
ok(pm.questions[2].type === 'short_answer' && pm.questions[2].answer_key.length === 2, 'Markdown: isian singkat');
ok(pm.questions[3].type === 'true_false', 'Markdown: TYPE benar/salah');
ok(pm.questions[4].review && pm.questions[5].review && pm.warnings.length === 2, 'Markdown: kunci ambigu/hilang ditandai review');
ok(QS.issues({ questions: pm.questions, quiz: {} }).some(i => /perlu ditinjau/.test(i.msg)), 'issues: soal review memblokir penerbitan');
const rows = QS.parseCSV(QS.csvTemplate()); const cq = QS.rowsToQuestions(rows);
ok(cq.questions.length === 6 && cq.questions[0].answer_key[0] === 'B' && cq.questions[1].type === 'multiple_select' && cq.questions[1].answer_key.join() === 'A,C' && cq.questions[2].type === 'matching' && cq.questions[3].answer_key.length === 2 && cq.questions[4].audio.lang === 'en-GB' && cq.questions[4].audio.text.endsWith('market.') && cq.questions[5].type === 'essay' && !cq.warnings.length, 'CSV template terbaca');
const v1 = { title: 'Lama', shuffle: true, explain: true, questions: [{ type: 'mc', q: 'Q?', opts: ['a', 'b', 'c', 'd'], correct: 2, exp: 'e' }, { type: 'tf', q: 'T', tf: false }, { type: 'short', q: 'S', answers: 'x;y' }] };
const mig = QS.normalize(v1);
ok(mig.migrated === 'v1' && mig.quiz.questions[0].answer_key[0] === 'C' && mig.quiz.questions[1].answer_key[0] === 'false' && mig.quiz.questions[2].answer_key.length === 2, 'Migrasi v1 -> v2');
ok(QS.normalize({ schema_version: 9 }).error && QS.normalize('x').error && QS.normalize({ schema_version: 2, quiz: {}, questions: 'x' }).error, 'JSON tidak valid ditolak dengan pesan');
const g = QS.grade(mig.quiz.questions, { [mig.quiz.questions[0].id]: ['C'], [mig.quiz.questions[1].id]: ['false'], [mig.quiz.questions[2].id]: [' X '] });
ok(g.score === 100 && g.correct === 3, 'grade lokal 100');
const pub = QS.publicPackage(mig.quiz, false);
ok(!JSON.stringify(pub.questions).includes('answer_key') && !JSON.stringify(pub.questions).includes('explanation'), 'paket Connected tanpa kunci/pembahasan');
ok(QS.csvEscape('=HYPERLINK("x")').startsWith('"\'=') || QS.csvEscape('=1').startsWith("'="), 'CSV: injeksi rumus dinetralkan');
// DOCX/XLSX minimal: bangun ZIP kecil memakai zlib Node
function zip(files) { const parts = [], cd = []; let off = 0; for (const [n, c] of Object.entries(files)) { const nb = Buffer.from(n), raw = Buffer.from(c), def = (await_deflate(raw)); const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(0, 14); h.writeUInt32LE(def.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26); parts.push(h, nb, def); const e = Buffer.alloc(46); e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt16LE(8, 10); e.writeUInt32LE(def.length, 20); e.writeUInt32LE(raw.length, 24); e.writeUInt16LE(nb.length, 28); e.writeUInt32LE(off, 42); cd.push(e, nb); off += 30 + nb.length + def.length; } const cds = Buffer.concat(cd), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(cd.length / 2, 10); end.writeUInt32LE(cds.length, 12); end.writeUInt32LE(off, 16); return Buffer.concat([...parts, cds, end]); }
import zlib from 'node:zlib'; const await_deflate = b => zlib.deflateRawSync(b);
const dx = zip({ 'word/document.xml': '<w:document><w:body><w:p><w:r><w:t>1. Apa ibu kota Indonesia?</w:t></w:r></w:p><w:p><w:r><w:t>A. Jakarta</w:t></w:r></w:p><w:p><w:r><w:t>B. Bandung</w:t></w:r></w:p><w:p><w:r><w:t>Jawaban: A &amp; B?</w:t></w:r></w:p></w:body></w:document>' });
const dxf = await QS.unzip(dx.buffer.slice(dx.byteOffset, dx.byteOffset + dx.length)); const dt = QS.docxToText(dxf);
ok(/1\. Apa ibu kota Indonesia\?\nA\. Jakarta/.test(dt) && dt.includes('A & B'), 'DOCX: paragraf terbaca');
const xl = zip({ 'xl/sharedStrings.xml': '<sst><si><t>question</t></si><si><t>option_a</t></si><si><t>option_b</t></si><si><t>answer</t></si><si><t>2+2?</t></si><si><t>3</t></si><si><t>4</t></si></sst>', 'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row><row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" t="s"><v>5</v></c><c r="C2" t="s"><v>6</v></c><c r="D2" t="inlineStr"><is><t>B</t></is></c></row></sheetData></worksheet>' });
const xr = QS.xlsxToRows(await QS.unzip(xl.buffer.slice(xl.byteOffset, xl.byteOffset + xl.length))); const xq = QS.rowsToQuestions(xr);
ok(xq.questions.length === 1 && xq.questions[0].answer_key[0] === 'B' && xq.questions[0].options.length === 2, 'XLSX: baris terbaca');
// ---------- Video soal ----------
const vp = u => QS.videoParse(u);
ok(vp('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m30s').video?.start === 90 && vp('youtu.be/dQw4w9WgXcQ').ok && vp('https://m.youtube.com/shorts/dQw4w9WgXcQ').ok, 'Video: YouTube watch/youtu.be/shorts + waktu mulai');
ok(vp('https://www.tiktok.com/@guru/video/7234567890123456789').video?.provider === 'tiktok' && !vp('https://vm.tiktok.com/ZMabc/').ok, 'Video: TikTok lengkap diterima, tautan pendek ditolak');
ok(vp('https://www.instagram.com/reel/C1a2B3c4D5e/?igsh=x').video?.kind === 'reel' && vp('https://www.instagram.com/p/C1a2B3c4D5e/').ok, 'Video: Instagram reel/post');
ok(!vp('https://evil.com/watch?v=dQw4w9WgXcQ').ok && !vp('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ').ok && !vp('javascript:alert(1)').ok && !vp('https://www.youtube.com/playlist?list=PL1').ok, 'Video: host lain, subdomain palsu, javascript:, daftar putar ditolak');
ok(QS.videoInfo({ provider: 'youtube', id: '../../evil' }) === null && QS.videoInfo({ provider: 'youtube', id: 'dQw4w9WgXcQ"onload="x' }) === null, 'Video: ID berbahaya ditolak');
for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.tiktok.com/@a/video/7234567890123456789', 'https://www.instagram.com/p/C1a2B3c4D5e/']) { const e = QS.videoEmbed(vp(u).video); ok(/^https:\/\/(www\.youtube-nocookie\.com\/embed\/|www\.tiktok\.com\/player\/v1\/|www\.instagram\.com\/p\/)[\w-]+/.test(e) && !e.includes('"') && !e.includes(' '), 'Video: embed hanya host tetap (' + e.slice(8, 30) + ')'); }
const vq = QS.normalize({ schema_version: 2, quiz: { title: 'V' }, questions: [{ type: 'short_answer', prompt: 'p', answer_key: ['a'], video: { provider: 'youtube', id: 'dQw4w9WgXcQ', start: 9999999, caption: 'x' } }, { type: 'short_answer', prompt: 'q', answer_key: ['a'], video: { provider: 'youtube', id: 'x' } }] });
ok(vq.quiz.questions[0].video.start === 43200 && vq.quiz.questions[1].video === undefined, 'Video: normalisasi menjepit start dan membuang video tidak valid');
const noV = { quiz: { duration_seconds: 0, attempt_limit: 1 }, questions: [{ id: 'a', type: 'short_answer', prompt: 'x', options: [], answer_key: ['y'], points: 1 }] };
ok(QS.hash(noV) === 'o6k0fm', 'Video: hash kuis lama tidak berubah (tidak memaksa daftar ulang Connected)');
const withV = JSON.parse(JSON.stringify(noV)); withV.questions[0].video = vp('youtu.be/dQw4w9WgXcQ').video; ok(QS.hash(withV) !== QS.hash(noV), 'Video: perubahan video mengubah hash');
const mv = QS.parseMarkdown('1. Lihat video\nVIDEO: https://youtu.be/dQw4w9WgXcQ?t=5\nANSWER: a\n2. Rusak\nVIDEO: https://evil.com/x\nANSWER: b'); ok(mv.questions[0].video?.start === 5 && !mv.questions[0].review && mv.questions[1].review && !mv.questions[1].video, 'Markdown: baris VIDEO diterima / ditandai review');
const cv = QS.rowsToQuestions(QS.parseCSV('question,answer,video\nQ1,x,https://youtu.be/dQw4w9WgXcQ\nQ2,y,https://vm.tiktok.com/abc')); ok(cv.questions[0].video?.id === 'dQw4w9WgXcQ' && cv.questions[1].review, 'CSV: kolom video');
ok(QS.issues({ quiz: {}, questions: Array.from({ length: 31 }, () => ({ prompt: 'x', type: 'short_answer', answer_key: ['a'], options: [], notes: [], video: { provider: 'youtube', id: 'dQw4w9WgXcQ' } })) }).some(i => /video per kuis/.test(i.msg)), 'issues: batas 30 soal berisi video');
const pubV = QS.publicPackage(withV.questions ? { quiz: { collect: {} }, questions: withV.questions } : null, false); ok(pubV.questions[0].video && !('answer_key' in pubV.questions[0]), 'Paket Connected tetap memuat video, tanpa kunci');
const pdfErr = await QS.importFile({ name: 'a.pdf', size: 10 }).catch(e => e.message); ok(/PDF belum tersedia/.test(pdfErr), 'PDF: pesan jujur');

// ---------- Code.gs dengan layanan Google tiruan ----------
const store = { props: {}, cache: {}, sheets: {}, mail: [] };
class Sheet { constructor(n) { this.n = n; this.rows = []; } getLastRow() { return this.rows.length; } getDataRange() { return { getValues: () => this.rows.map(r => r.slice()) }; } appendRow(r) { this.rows.push(r.map(x => typeof x === 'string' && x.startsWith("'") ? x.slice(1) : x)); } getRange(r, c, nr, nc) { const s = this; return { setValues(v) { v.forEach((row, i) => { s.rows[r - 1 + i] = s.rows[r - 1 + i] || []; row.forEach((x, j) => { s.rows[r - 1 + i][c - 1 + j] = typeof x === 'string' && x.startsWith("'") ? x.slice(1) : x; }); }); return this; }, setValue(v) { s.rows[r - 1] = s.rows[r - 1] || []; s.rows[r - 1][c - 1] = v; return this; }, setFontWeight() { return this; } }; } setFrozenRows() { } clear() { this.rows = []; } setColumnWidth() { } }
const ss = { getId: () => 'SS1', getName: () => 'Hasil', getSheetByName: n => store.sheets[n] || null, insertSheet: n => (store.sheets[n] = new Sheet(n)) };
const sandbox = {
  console, JSON, Date, Math, String, Number, Array, Object, Error, Uint8Array,
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => store.props[k] ?? null, setProperty: (k, v) => { store.props[k] = String(v); }, deleteProperty: k => { delete store.props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: k => store.cache[k] ?? null, put: (k, v) => { store.cache[k] = v; } }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() { } }) },
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, getUi: () => { throw new Error('no ui'); } },
  Utilities: { getUuid: () => crypto.randomUUID(), base64Encode: b => Buffer.from(b).toString('base64'), computeDigest: (_a, s) => [...crypto.createHash('sha256').update(s).digest()], DigestAlgorithm: { SHA_256: 1 }, formatDate: (d) => d.toISOString() },
  Session: { getScriptTimeZone: () => 'Asia/Jakarta', getEffectiveUser: () => ({ getEmail: () => 'guru@example.id' }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ s, setMimeType() { return this; } }) },
  MailApp: { getRemainingDailyQuota: () => 50, sendEmail: (...a) => store.mail.push(a) }
};
vm.createContext(sandbox); vm.runInContext(fs.readFileSync(D + 'Code.gs', 'utf8'), sandbox);
const call = (o, raw) => JSON.parse(sandbox.doPost({ postData: { contents: raw ?? JSON.stringify(o) } }).s);
ok(JSON.parse(sandbox.doGet().s).configured === false, 'GS: health sebelum setup configured=false');
ok(call({ action: 'start', quiz_id: 'q1', quiz_version: 1, student_name: 'A' }).code === 'not_configured', 'GS: sebelum setup ditolak rapi');
sandbox.setup(); const admin = store.props.ADMIN_TOKEN;
ok(JSON.parse(sandbox.doGet().s).configured === true && store.sheets.Readme.rows[2][1] === admin, 'GS: setup membuat sheet + token admin');
sandbox.setupSheets(); ok(store.sheets.Attempts.rows.length === 1, 'GS: setup idempotent');
const qz = mig.quiz; qz.quiz.duration_seconds = 600; qz.quiz.attempt_limit = 1; qz.quiz.collect.email = 'guru@example.id';
const cfg = QS.configForSheet(qz);
ok(call({ action: 'registerQuiz', config: cfg }).code === 'unauthorized' && call({ action: 'registerQuiz', admin_token: 'salah', config: cfg }).code === 'unauthorized', 'GS: register tanpa/dengan token salah ditolak');
ok(call({ action: 'adminPing', admin_token: admin }).ok, 'GS: adminPing');
ok(call({ action: 'registerQuiz', admin_token: admin, config: cfg }).registered === 3, 'GS: register kuis');
ok(call({ action: 'start', quiz_id: qz.quiz.id, quiz_version: 2, student_name: 'A' }).code === 'inactive', 'GS: versi salah -> inactive');
const st = call({ action: 'start', quiz_id: qz.quiz.id, quiz_version: 1, student_name: '=HYPERLINK("http://x")', student_class: 'XI TKJ 1' });
ok(st.ok && st.token.length >= 32 && st.deadline_ms > st.started_at_ms, 'GS: start menerbitkan token + deadline server');
ok(call({ action: 'start', quiz_id: qz.quiz.id, quiz_version: 1, student_name: '=hyperlink("http://x")', student_class: 'xi tkj 1' }).code === 'attempt_limit', 'GS: batas percobaan');
ok(!JSON.stringify(store.sheets.Tokens.rows).includes(st.token), 'GS: token tidak disimpan mentah (hash saja)');
const qs = qz.questions, ans = { [qs[0].id]: ['C'], [qs[1].id]: ['true'], [qs[2].id]: ['x'] };
ok(call({ action: 'submit', quiz_id: qz.quiz.id, quiz_version: 1, attempt_id: st.attempt_id, token: 'x'.repeat(40), answers: ans }).code === 'invalid', 'GS: token salah ditolak');
const ev = [{ type: 'attempt_started', at: '2026-12-11T08:00:00+07:00', sequence: 1 }, { type: 'page_hidden', at: 't', sequence: 2 }, { type: 'warning_shown', at: 't', sequence: 3, detail: '=1+1' }];
const sub = call({ action: 'submit', quiz_id: qz.quiz.id, quiz_version: 1, attempt_id: st.attempt_id, token: st.token, answers: ans, events: ev, reason: 'manual', client: { hidden_seconds: 5 } });
ok(sub.ok && sub.result.score === 66.7 && sub.result.correct === 2 && sub.result.wrong === 1 && sub.result.review, 'GS: skor dihitung ulang di server (2/3)');
const arow = store.sheets.Attempts.rows[1];
ok(arow[5] === '=HYPERLINK("http://x")' && store.sheets.Attempts.rows.length === 2, 'GS: baris Attempts tertulis; nama rumus tersimpan sebagai teks');
ok(store.sheets.Events.rows.length === 4 && store.sheets.Events.rows[3][3] === '=1+1', 'GS: Events ditulis batch (detail rumus dinetralkan)');
const dup = call({ action: 'submit', quiz_id: qz.quiz.id, quiz_version: 1, attempt_id: st.attempt_id, token: st.token, answers: ans });
ok(dup.ok && dup.duplicate && store.sheets.Attempts.rows.length === 2, 'GS: submit ganda idempoten (tanpa baris ganda)');
ok(store.mail.length === 0, 'GS: email nonaktif secara bawaan'); store.props.EMAIL_NOTIFY = 'true';
const st2 = call({ action: 'start', quiz_id: qz.quiz.id, quiz_version: 1, student_name: 'Budi', student_class: 'XI' }); const s2 = call({ action: 'submit', quiz_id: qz.quiz.id, quiz_version: 1, attempt_id: st2.attempt_id, token: st2.token, answers: {}, events: [], reason: 'timeout' });
ok(s2.ok && s2.result.score === 0 && s2.result.status === 'timeout' && store.mail.length === 1, 'GS: timeout + email opsional terkirim');
const st3 = call({ action: 'start', quiz_id: qz.quiz.id, quiz_version: 1, student_name: 'Cici', student_class: 'XI' }); const tr = store.sheets.Tokens.rows.find(r => r[0] === st3.attempt_id); tr[6] = Date.now() - 1000;
ok(call({ action: 'submit', quiz_id: qz.quiz.id, quiz_version: 1, attempt_id: st3.attempt_id, token: st3.token, answers: {} }).code === 'expired', 'GS: token kedaluwarsa ditolak');
ok(call({}, 'x'.repeat(160000)).code === 'invalid' && call({}, '{bad').code === 'invalid' && call({ action: 'dump' }).code === 'invalid', 'GS: payload besar/rusak/aksi asing ditolak');
ok(!('read' in sandbox) && call({ action: 'getAll' }).code === 'invalid', 'GS: tidak ada endpoint baca hasil');
sandbox.disableEndpoint(); ok(call({ action: 'start' }).code === 'disabled', 'GS: kill switch endpoint'); sandbox.enableEndpoint();
sandbox.rotateAdminToken(); ok(call({ action: 'adminPing', admin_token: admin }).code === 'unauthorized', 'GS: rotasi token admin');
store.props.MAX_REQ_PER_MIN = '3'; ok(call({ action: 'ping' }).code === 'busy' || call({ action: 'ping' }).code === 'busy', 'GS: pembatas laju');
console.log(fail ? `\n${fail} GAGAL` : '\nSemua uji lulus'); process.exit(fail ? 1 : 0);
