import { readFileSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const root = new URL('../web/public/tools/sadira/', import.meta.url);
const code = readFileSync(new URL('Code.gs', root), 'utf8');
const index = readFileSync(new URL('Index.html', root), 'utf8');
const qrHtml = readFileSync(new URL('Qr.html', root), 'utf8');
const qrJs = readFileSync(new URL('../worksheet-studio/qr.js', root), 'utf8');

assert.equal(qrHtml, '<script>\n' + qrJs + '\n</script>\n', 'Qr.html harus identik dengan worksheet-studio/qr.js');

const inline = index.split('<script>').slice(1).map(s => s.split('</script>')[0]).join('\n').replace(/<\?=?!?=?[\s\S]*?\?>/g, '""');
new vm.Script(inline);
new vm.Script(readFileSync(new URL('app.js', root), 'utf8'));
new vm.Script(readFileSync(new URL('pro/app.js', root), 'utf8'));

function makeSheet(name) {
  const data = [];
  const width = () => data.reduce((m, r) => Math.max(m, r.length), 0);
  const range = (row, col, rows = 1, cols = 1) => ({
    getValues: () => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (data[row - 1 + i] || [])[col - 1 + j] ?? '')),
    setValues: vals => { vals.forEach((r, i) => r.forEach((v, j) => { (data[row - 1 + i] ||= [])[col - 1 + j] = v; })); return range(row, col, rows, cols); },
    setValue: v => { (data[row - 1] ||= [])[col - 1] = v; return range(row, col, rows, cols); },
    setFontWeight() { return this; }, setBackground() { return this; }, setFontColor() { return this; },
  });
  return {
    name, data,
    getLastRow: () => data.length,
    getLastColumn: () => width(),
    getRange: range,
    getDataRange: () => range(1, 1, data.length, width()),
    appendRow: r => { data.push([...r]); },
    deleteRow: i => { data.splice(i - 1, 1); },
    setFrozenRows() {},
  };
}

const sheets = new Map();
const ss = {
  getId: () => 'sheet-id',
  getSheetByName: n => sheets.get(n) || null,
  insertSheet: n => { const s = makeSheet(n); sheets.set(n, s); return s; },
};
const props = new Map();
const cache = new Map();
let now = Date.UTC(2026, 11, 15, 2, 0, 0);
const RealDate = Date;
class FakeDate extends RealDate {
  constructor(...a) { if (a.length) super(...a); else super(now); }
  static now() { return now; }
}
const sha = s => [...createHash('sha256').update(String(s), 'utf8').digest()].map(b => (b > 127 ? b - 256 : b));

const ctx = {
  Date: FakeDate, console: { error() {}, log() {} },
  SpreadsheetApp: { getActiveSpreadsheet: () => ss, openById: () => ss, flush() {}, getUi: () => { throw new Error('no ui'); } },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props.get(k) ?? null, setProperty: (k, v) => props.set(k, String(v)), deleteProperty: k => props.delete(k) }) },
  CacheService: { getScriptCache: () => ({ get: k => cache.get(k) ?? null, put: (k, v) => cache.set(k, String(v)), remove: k => cache.delete(k) }) },
  LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {} }) },
  Utilities: {
    getUuid: () => randomUUID(),
    computeDigest: (_a, s) => sha(s),
    DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
    formatDate: d => new RealDate(d.getTime() + 7 * 3600000).toISOString().slice(0, 10),
    sleep() {},
  },
  Session: { getScriptTimeZone: () => 'Asia/Jakarta', getActiveUser: () => ({ getEmail: () => '' }), getEffectiveUser: () => ({ getEmail: () => 'owner@x' }) },
  ScriptApp: { getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/ABC/exec' }) },
  HtmlService: {},
};
vm.createContext(ctx);
vm.runInContext(code, ctx);
const g = ctx;

assert.throws(() => g.initializeApp(), /pemilik/);
assert.match(g.initializeApp_(), /siap/);
assert.match(g.initializeApp_(), /siap/);
for (const n of ['CONFIG', 'CLASSES', 'SESSIONS', 'TICKETS', 'EVENTS']) assert.ok(sheets.get(n), n);
assert.equal(sheets.get('CONFIG').data.length, 6);

assert.equal(g.teacherLogin('rahasia123').ok, false);
assert.throws(() => g.setTeacherPin_('pendek'), /8/);
g.setTeacherPin_('rahasia123');
assert.ok(!/rahasia123/.test(props.get('SADIRA_PIN_HASH')));
assert.throws(() => g.addClass_('VI A', '2026'), /format/);
g.addClass_('VI A', '2026/2027');
assert.throws(() => g.addClass_('vi a', '2026/2027'), /sudah ada/);
g.addClass_('=HYPERLINK("x")', '2026/2027');
assert.equal(String(sheets.get('CLASSES').data[2][1])[0], "'");

assert.equal(g.getTeacherData('salah').auth, false);
cache.clear();
assert.equal(g.teacherLogin('salah-pin-1').ok, false);
const login = g.teacherLogin('rahasia123');
assert.ok(login.ok && /^[0-9a-f]{64}$/.test(login.token));
const T = login.token;

const data = g.getTeacherData(T);
assert.ok(data.ok);
assert.equal(data.classes.length, 2);
assert.equal(data.check.ready, false);
const classId = data.classes[0].id;

assert.equal(g.createSession(T, { classId, hours: 0, maxTickets: 3 }).ok, false);
assert.equal(g.createSession(T, { classId: 'X', hours: 2, maxTickets: 3 }).ok, false);
const created = g.createSession(T, { classId, hours: 2, maxTickets: 3 });
assert.ok(created.ok);
const detail = g.getSessionDetail(T, created.sessionId);
const link = new URL(detail.session.link);
const S = link.searchParams.get('s'), K = link.searchParams.get('k');
assert.equal(S, created.sessionId);
assert.ok(/^[A-Z2-9]{12}$/.test(K));
assert.ok(!JSON.stringify(sheets.get('SESSIONS').data).includes(K), 'kode mentah tidak boleh tersimpan di sheet');

assert.equal(g.getPublicSession(S, 'SALAH').ok, false);
const pub = g.getPublicSession(S, K.toLowerCase());
assert.ok(pub.ok && pub.session.registrationOpen && pub.session.className === 'VI A');

assert.match(g.createTicket({ sessionId: S, code: K, consent: false }).error, /privasi/);
const dev = 'a'.repeat(32);
const t1 = g.createTicket({ sessionId: S, code: K, consent: true, deviceKey: dev, parentLabel: '<b>BA</b>' });
assert.ok(t1.ok && t1.number === 1);
assert.equal(g.createTicket({ sessionId: S, code: K, consent: true, deviceKey: dev }).duplicate, true);
const t2 = g.createTicket({ sessionId: S, code: K, consent: true, deviceKey: 'b'.repeat(32) });
const t3 = g.createTicket({ sessionId: S, code: K, consent: true });
assert.deepEqual([t2.number, t3.number], [2, 3]);
assert.match(g.createTicket({ sessionId: S, code: K, consent: true }).error, /penuh/);
assert.ok(!JSON.stringify(sheets.get('TICKETS').data).includes(t1.token), 'token mentah tidak boleh tersimpan');
assert.ok(JSON.stringify(sheets.get('TICKETS').data).includes('bBA/b'));

let st = g.getTicketStatus(t3.token);
assert.equal(st.ticket.position, 3);
assert.equal(g.getTicketStatus('0'.repeat(64)).ok, false);

const c1 = g.callNextTicket(T, S);
assert.equal(c1.number, 1);
assert.equal(g.callNextTicket(T, S).ok, false);
st = g.getTicketStatus(t3.token);
assert.equal(st.ticket.position, 2);
assert.equal(st.ticket.currentNumber, 1);
const tickets = g.getSessionDetail(T, S).tickets;
assert.equal(g.updateTicketStatus(T, tickets[0].id, 'serving').ok, true);
assert.equal(g.updateTicketStatus(T, tickets[0].id, 'waiting').ok, false);
assert.equal(g.updateTicketStatus(T, tickets[0].id, 'completed').ok, true);
assert.equal(g.updateTicketStatus(T, tickets[0].id, 'called').ok, false);
assert.equal(g.updateTicketStatus(T, tickets[1].id, 'skipped').ok, true);
assert.equal(g.callNextTicket(T, S).number, 3);
assert.equal(g.updateTicketStatus(T, tickets[1].id, 'called').ok, false);

assert.equal(g.setSessionStatus(T, S, 'paused').ok, true);
assert.match(g.createTicket({ sessionId: S, code: K, consent: true }).error, /tidak dibuka/);
assert.equal(g.setSessionStatus(T, S, 'open').ok, true);
assert.equal(g.closeSession(T, S).ok, true);
assert.equal(g.setSessionStatus(T, S, 'open').ok, false);
assert.equal(g.getSessionDetail(T, S).session.link, '');
assert.ok(!props.has('SADIRA_CODE_' + S));
assert.match(g.createTicket({ sessionId: S, code: K, consent: true }).error, /tidak valid|tidak dibuka/);

const s2 = g.createSession(T, { classId, hours: 1, maxTickets: 50 }).sessionId;
const k2 = new URL(g.getSessionDetail(T, s2).session.link).searchParams.get('k');
now += 2 * 3600000;
assert.equal(g.getPublicSession(s2, k2).session.status, 'expired');
assert.match(g.createTicket({ sessionId: s2, code: k2, consent: true }).error, /tidak dibuka/);

for (let i = 0; i < 30; i++) g.getPublicSession(s2, 'SALAH' + i);
assert.match(g.getPublicSession(s2, k2).error, /Terlalu banyak/);

assert.ok(sheets.get('EVENTS').data.length > 5);
now += 40 * 86400000;
assert.match(g.purgeOldData_(), /2 sesi, 3 tiket/);
assert.equal(sheets.get('SESSIONS').data.length, 1);

g.setTeacherPin_('pin-baru-123');
assert.equal(g.getTeacherData(T).auth, false);

for (let i = 0; i < 10; i++) g.teacherLogin('x'.repeat(8));
assert.match(g.teacherLogin('pin-baru-123').error, /Terlalu banyak/);

console.log('SADIRA: semua uji lulus');
