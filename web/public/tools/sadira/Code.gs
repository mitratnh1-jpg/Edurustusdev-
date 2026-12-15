const SADIRA = {
  VERSION: "2.0.0",
  SHEETS: { CONFIG: "CONFIG", CLASSES: "CLASSES", SESSIONS: "SESSIONS", TICKETS: "TICKETS", EVENTS: "EVENTS" },
  HEADERS: {
    CONFIG: ["key", "value"],
    CLASSES: ["class_id", "class_name", "academic_year", "active"],
    SESSIONS: ["session_id", "class_id", "date", "status", "event_code_hash", "expires_at", "last_queue_number", "max_tickets", "created_at", "closed_at"],
    TICKETS: ["ticket_id", "session_id", "queue_number", "ticket_token_hash", "parent_label", "status", "created_at", "updated_at", "device_hash"],
    EVENTS: ["event_id", "ticket_id", "event_type", "timestamp", "actor", "session_id"]
  },
  CONFIG_DEFAULTS: {
    school_name: "Nama Sekolah",
    teacher_email: "",
    timezone: "Asia/Jakarta",
    app_settings: "{\"session_hours\":8,\"max_tickets\":300,\"one_ticket_per_device\":true}",
    retention_days: "30"
  },
  TICKET: { WAITING: "waiting", CALLED: "called", SERVING: "serving", COMPLETED: "completed", SKIPPED: "skipped", CANCELLED: "cancelled" },
  SESSION: { DRAFT: "draft", OPEN: "open", PAUSED: "paused", CLOSED: "closed", EXPIRED: "expired" },
  TRANSITIONS: {
    waiting: ["called", "skipped", "cancelled"],
    called: ["serving", "completed", "skipped", "waiting", "cancelled"],
    serving: ["completed", "skipped", "cancelled"],
    skipped: ["waiting", "called", "cancelled"],
    completed: [],
    cancelled: []
  },
  TEACHER_SESSION_SECONDS: 21600,
  PIN_PROPERTY: "SADIRA_PIN_HASH",
  SHEET_PROPERTY: "SADIRA_SPREADSHEET_ID",
  CODE_PREFIX: "SADIRA_CODE_"
};

function doGet() {
  const template = HtmlService.createTemplateFromFile("Index");
  let url = "";
  try { url = ScriptApp.getService().getUrl() || ""; } catch (e) { url = ""; }
  template.appUrl = url;
  return template.evaluate()
    .setTitle("SADIRA - Antrean Pengambilan Rapor")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu("SADIRA")
    .addItem("1. Inisialisasi / perbarui sheet", "menuInitialize_")
    .addItem("2. Atur PIN guru", "menuSetPin_")
    .addItem("3. Tambah kelas", "menuAddClass_")
    .addItem("Periksa konfigurasi", "menuCheck_")
    .addSeparator()
    .addItem("Hapus data melewati masa retensi", "menuPurge_")
    .addToUi();
}

function initializeApp() {
  requireOwner_();
  return initializeApp_();
}

function requireOwner_() {
  const active = String(Session.getActiveUser().getEmail() || "").toLowerCase();
  const owner = String(Session.getEffectiveUser().getEmail() || "").toLowerCase();
  if (!active || active !== owner) throw new Error("Fungsi ini hanya dapat dijalankan pemilik dari editor Apps Script atau menu Google Sheets.");
}

function initializeApp_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Buka Apps Script dari Google Sheets terlebih dahulu.");
  Object.keys(SADIRA.HEADERS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SADIRA.HEADERS[name];
    const current = sh.getLastColumn() > 0 ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String) : [];
    headers.forEach(function (h) {
      if (current.indexOf(h) < 0) {
        current.push(h);
        sh.getRange(1, current.length).setValue(h);
      }
    });
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, current.length).setFontWeight("bold").setBackground("#1559a6").setFontColor("#ffffff");
  });
  const existing = readConfig_();
  const sh = getSheet_(SADIRA.SHEETS.CONFIG);
  Object.keys(SADIRA.CONFIG_DEFAULTS).forEach(function (k) {
    if (!(k in existing)) sh.appendRow([k, SADIRA.CONFIG_DEFAULTS[k]]);
  });
  PropertiesService.getScriptProperties().setProperty(SADIRA.SHEET_PROPERTY, ss.getId());
  SpreadsheetApp.flush();
  return "SADIRA " + SADIRA.VERSION + " siap. Lanjutkan: atur PIN guru, tambah kelas, lalu deploy Web App.";
}

function menuInitialize_() {
  SpreadsheetApp.getUi().alert(initializeApp_());
}

function menuSetPin_() {
  const ui = SpreadsheetApp.getUi();
  const res = ui.prompt("Atur PIN guru", "Masukkan PIN baru (minimal 8 karakter). PIN disimpan sebagai hash bersalt di Script Properties.", ui.ButtonSet.OK_CANCEL);
  if (res.getSelectedButton() !== ui.Button.OK) return;
  ui.alert(setTeacherPin_(res.getResponseText()));
}

function menuAddClass_() {
  const ui = SpreadsheetApp.getUi();
  const name = ui.prompt("Tambah kelas", "Nama kelas, contoh: VI A", ui.ButtonSet.OK_CANCEL);
  if (name.getSelectedButton() !== ui.Button.OK) return;
  const year = ui.prompt("Tahun ajaran", "Format 2026/2027", ui.ButtonSet.OK_CANCEL);
  if (year.getSelectedButton() !== ui.Button.OK) return;
  ui.alert(addClass_(name.getResponseText(), year.getResponseText()));
}

function menuCheck_() {
  const c = configCheck_();
  SpreadsheetApp.getUi().alert(c.items.map(function (i) { return (i.ok ? "OK  " : "PERLU  ") + i.label; }).join("\n"));
}

function menuPurge_() {
  SpreadsheetApp.getUi().alert(purgeOldData_());
}

function setTeacherPin_(pin) {
  pin = String(pin || "");
  if (pin.length < 8 || pin.length > 64) throw new Error("PIN harus 8–64 karakter.");
  const salt = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperty(SADIRA.PIN_PROPERTY, salt + ":" + hashPin_(pin, salt));
  return "PIN guru disimpan. Sesi login lama tetap berlaku hingga kedaluwarsa (maksimal 6 jam).";
}

function addClass_(name, year) {
  name = clean_(name, 60);
  year = clean_(year, 9);
  if (!name) throw new Error("Nama kelas wajib diisi.");
  if (!/^\d{4}\/\d{4}$/.test(year)) throw new Error("Tahun ajaran harus berformat 2026/2027.");
  const sh = getSheet_(SADIRA.SHEETS.CLASSES);
  const rows = getRows_(sh);
  if (rows.some(function (r) { return String(r.class_name).toLowerCase() === name.toLowerCase() && String(r.academic_year) === year; })) {
    throw new Error("Kelas dengan nama dan tahun ajaran tersebut sudah ada.");
  }
  appendObject_(sh, { class_id: "K" + randomCode_(8), class_name: sheetText_(name), academic_year: sheetText_(year), active: "YA" });
  return "Kelas ditambahkan: " + name + " (" + year + ")";
}

function configCheck_() {
  const props = PropertiesService.getScriptProperties();
  const cfg = readConfigSafe_();
  const classes = safeRows_(SADIRA.SHEETS.CLASSES).filter(function (r) { return isActive_(r.active); });
  let url = "";
  try { url = ScriptApp.getService().getUrl() || ""; } catch (e) { url = ""; }
  const items = [
    { key: "sheets", label: "Sheet CONFIG, CLASSES, SESSIONS, TICKETS, EVENTS tersedia", ok: !!cfg },
    { key: "school", label: "Nama sekolah diisi pada sheet CONFIG", ok: !!cfg && !!cfg.school_name && cfg.school_name !== SADIRA.CONFIG_DEFAULTS.school_name },
    { key: "pin", label: "PIN guru sudah diatur", ok: !!props.getProperty(SADIRA.PIN_PROPERTY) },
    { key: "class", label: "Minimal satu kelas aktif", ok: classes.length > 0 },
    { key: "deploy", label: "Web App sudah di-deploy", ok: /\/exec$/.test(url) }
  ];
  return { ready: items.every(function (i) { return i.ok; }), items: items, version: SADIRA.VERSION };
}

function getPublicSession(sessionId, code) {
  return safe_(function () { return getPublicSessionImpl_(sessionId, code); });
}

function getPublicSessionImpl_(sessionId, code) {
  sessionId = clean_(sessionId, 40);
  code = clean_(code, 40).toUpperCase();
  const cfg = readConfigSafe_() || {};
  if (!sessionId) return { ok: true, schoolName: cfg.school_name || "Sekolah", session: null };
  if (tooManyBadCodes_(sessionId)) return fail_("Terlalu banyak percobaan. Tunggu beberapa menit lalu pindai ulang QR.");
  const found = findSession_(sessionId);
  if (!found || !constantTimeEqual_(found.row.event_code_hash, sha256_(code))) {
    recordBadCode_(sessionId);
    return fail_("QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.");
  }
  const s = refreshExpiry_(found);
  const cls = findClass_(s.class_id);
  const waiting = getRows_(getSheet_(SADIRA.SHEETS.TICKETS)).filter(function (t) {
    return String(t.session_id) === sessionId && t.status === SADIRA.TICKET.WAITING;
  }).length;
  return {
    ok: true,
    schoolName: cfg.school_name || "Sekolah",
    session: {
      className: cls ? String(cls.class_name) : "-",
      academicYear: cls ? String(cls.academic_year) : "",
      date: dateText_(s.date),
      status: String(s.status),
      expiresAt: isoText_(s.expires_at),
      waiting: waiting,
      registrationOpen: s.status === SADIRA.SESSION.OPEN
    }
  };
}

function createTicket(input) {
  return safe_(function () { return createTicketImpl_(input); });
}

function createTicketImpl_(input) {
  input = input || {};
  const sessionId = clean_(input.sessionId, 40);
  const code = clean_(input.code, 40).toUpperCase();
  const label = clean_(input.parentLabel, 40);
  const device = String(input.deviceKey || "").trim();
  if (input.consent !== true) return fail_("Setujui pemberitahuan privasi sebelum mengambil tiket.");
  if (device && !/^[A-Za-z0-9_-]{16,100}$/.test(device)) return fail_("Permintaan tidak valid. Muat ulang halaman lalu coba lagi.");
  if (!sessionId) return fail_("Sesi tidak ditemukan. Pindai ulang QR sekolah.");
  if (tooManyBadCodes_(sessionId)) return fail_("Terlalu banyak percobaan. Tunggu beberapa menit lalu pindai ulang QR.");
  if (!withinRate_("ticket-create:" + sessionId, 60, 60)) return fail_("Pendaftaran sedang padat. Coba lagi dalam satu menit.");
  const settings = appSettings_();
  const deviceHash = device ? sha256_("device:" + device) : "";
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_("Server sedang sibuk. Coba lagi beberapa detik lagi.");
  try {
    const found = findSession_(sessionId);
    if (!found || !constantTimeEqual_(found.row.event_code_hash, sha256_(code))) {
      recordBadCode_(sessionId);
      return fail_("QR atau kode sesi tidak valid. Pindai ulang QR yang dipasang sekolah.");
    }
    const s = refreshExpiry_(found);
    if (s.status !== SADIRA.SESSION.OPEN) return fail_("Pendaftaran untuk sesi ini sedang tidak dibuka.");
    const last = Number(s.last_queue_number) || 0;
    const max = Number(s.max_tickets) || settings.max_tickets;
    if (last >= max) return fail_("Kuota tiket sesi ini sudah penuh. Hubungi petugas sekolah.");
    const ticketSheet = getSheet_(SADIRA.SHEETS.TICKETS);
    if (deviceHash && settings.one_ticket_per_device) {
      const dup = getRows_(ticketSheet).some(function (t) {
        return String(t.session_id) === sessionId && String(t.device_hash) === deviceHash &&
          [SADIRA.TICKET.WAITING, SADIRA.TICKET.CALLED, SADIRA.TICKET.SERVING].indexOf(String(t.status)) >= 0;
      });
      if (dup) return { ok: false, duplicate: true, error: "Perangkat ini sudah memiliki tiket aktif pada sesi ini. Buka tiket yang tersimpan." };
    }
    const number = last + 1;
    setCell_(found.sheet, found.index, "last_queue_number", number);
    const token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
    const now = new Date();
    const ticketId = Utilities.getUuid();
    appendObject_(ticketSheet, {
      ticket_id: ticketId, session_id: sessionId, queue_number: number, ticket_token_hash: sha256_(token),
      parent_label: sheetText_(label), status: SADIRA.TICKET.WAITING, created_at: now, updated_at: now, device_hash: deviceHash
    });
    logEvent_(ticketId, "created", "public", sessionId);
    SpreadsheetApp.flush();
    return { ok: true, token: token, number: number };
  } finally {
    lock.releaseLock();
  }
}

function getTicketStatus(token) {
  return safe_(function () { return getTicketStatusImpl_(token); });
}

function getTicketStatusImpl_(token) {
  token = String(token || "").trim();
  if (badTokenBlocked_()) return fail_("Terlalu banyak percobaan. Tunggu beberapa menit.");
  if (!/^[0-9a-f]{64}$/.test(token)) {
    recordBadToken_();
    return fail_("Tiket tidak ditemukan atau sudah tidak berlaku.");
  }
  const hash = sha256_(token);
  const tickets = getRows_(getSheet_(SADIRA.SHEETS.TICKETS));
  const t = tickets.filter(function (r) { return String(r.ticket_token_hash) === hash; })[0];
  if (!t) {
    recordBadToken_();
    return fail_("Tiket tidak ditemukan atau sudah tidak berlaku.");
  }
  const found = findSession_(String(t.session_id));
  const s = found ? refreshExpiry_(found) : null;
  const cls = s ? findClass_(s.class_id) : null;
  const same = tickets.filter(function (r) { return String(r.session_id) === String(t.session_id); });
  const ahead = same.filter(function (r) { return r.status === SADIRA.TICKET.WAITING && Number(r.queue_number) < Number(t.queue_number); }).length;
  const current = same.filter(function (r) { return r.status === SADIRA.TICKET.CALLED || r.status === SADIRA.TICKET.SERVING; })
    .map(function (r) { return Number(r.queue_number); });
  const cfg = readConfigSafe_() || {};
  return {
    ok: true,
    ticket: {
      number: Number(t.queue_number),
      status: String(t.status),
      position: t.status === SADIRA.TICKET.WAITING ? ahead + 1 : 0,
      currentNumber: current.length ? Math.max.apply(null, current) : null,
      sessionStatus: s ? String(s.status) : SADIRA.SESSION.CLOSED,
      className: cls ? String(cls.class_name) : "-",
      schoolName: cfg.school_name || "Sekolah",
      date: s ? dateText_(s.date) : "",
      updatedAt: isoText_(t.updated_at)
    }
  };
}

function teacherLogin(pin) {
  return safe_(function () { return teacherLoginImpl_(pin); });
}

function teacherLoginImpl_(pin) {
  pin = String(pin || "");
  const cache = CacheService.getScriptCache();
  const attempts = Number(cache.get("sadira-login-fail") || 0);
  if (attempts >= 10) return fail_("Terlalu banyak percobaan login. Coba lagi setelah 10 menit.");
  const stored = PropertiesService.getScriptProperties().getProperty(SADIRA.PIN_PROPERTY) || "";
  const parts = stored.split(":");
  if (parts.length !== 2 || !constantTimeEqual_(parts[1], hashPin_(pin, parts[0]))) {
    cache.put("sadira-login-fail", String(attempts + 1), 600);
    Utilities.sleep(400);
    return fail_(stored ? "PIN tidak benar." : "PIN guru belum diatur. Gunakan menu SADIRA → Atur PIN guru di Google Sheets.");
  }
  const token = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
  cache.put("sadira-teacher:" + sha256_(token), JSON.stringify({ at: Date.now(), pin: parts[0] }), SADIRA.TEACHER_SESSION_SECONDS);
  return { ok: true, token: token };
}

function teacherLogout(token) {
  token = String(token || "");
  if (token) CacheService.getScriptCache().remove("sadira-teacher:" + sha256_(token));
  return { ok: true };
}

function getTeacherData(token) {
  return guard_(token, function () {
    const cfg = readConfigSafe_() || {};
    const classes = safeRows_(SADIRA.SHEETS.CLASSES).filter(function (r) { return isActive_(r.active); })
      .map(function (r) { return { id: String(r.class_id), name: String(r.class_name), year: String(r.academic_year) }; });
    const tickets = safeRows_(SADIRA.SHEETS.TICKETS);
    const sh = getSheet_(SADIRA.SHEETS.SESSIONS);
    const sessions = getRows_(sh).map(function (row, i) { return refreshExpiry_({ sheet: sh, index: i, row: row }); })
      .sort(function (a, b) { return timeOf_(b.created_at) - timeOf_(a.created_at); })
      .slice(0, 40)
      .map(function (s) {
        const cls = classes.filter(function (c) { return c.id === String(s.class_id); })[0];
        return {
          id: String(s.session_id), classId: String(s.class_id), className: cls ? cls.name : String(s.class_id),
          date: dateText_(s.date), status: String(s.status), expiresAt: isoText_(s.expires_at),
          issued: Number(s.last_queue_number) || 0,
          waiting: tickets.filter(function (t) { return String(t.session_id) === String(s.session_id) && t.status === SADIRA.TICKET.WAITING; }).length
        };
      });
    return { ok: true, schoolName: cfg.school_name || "Sekolah", classes: classes, sessions: sessions, check: configCheck_(), settings: appSettings_() };
  });
}

function createSession(token, input) {
  return guard_(token, function () {
    input = input || {};
    const classId = clean_(input.classId, 20);
    const settings = appSettings_();
    const hours = Math.round(Number(input.hours == null || input.hours === "" ? settings.session_hours : input.hours));
    const max = Math.round(Number(input.maxTickets == null || input.maxTickets === "" ? settings.max_tickets : input.maxTickets));
    if (!(hours >= 1 && hours <= 24)) return fail_("Masa berlaku sesi harus 1–24 jam.");
    if (!(max >= 1 && max <= 2000)) return fail_("Kuota tiket harus 1–2000.");
    const cls = findClass_(classId);
    if (!cls) return fail_("Kelas tidak ditemukan atau tidak aktif.");
    const code = randomCode_(12);
    const id = "S" + randomCode_(12);
    const now = new Date();
    appendObject_(getSheet_(SADIRA.SHEETS.SESSIONS), {
      session_id: id, class_id: classId, date: today_(), status: SADIRA.SESSION.OPEN, event_code_hash: sha256_(code),
      expires_at: new Date(now.getTime() + hours * 3600000), last_queue_number: 0, max_tickets: max, created_at: now, closed_at: ""
    });
    PropertiesService.getScriptProperties().setProperty(SADIRA.CODE_PREFIX + id, code);
    logEvent_("", "session_open", "teacher", id);
    return { ok: true, sessionId: id };
  });
}

function getSessionDetail(token, sessionId) {
  return guard_(token, function () {
    sessionId = clean_(sessionId, 40);
    const found = findSession_(sessionId);
    if (!found) return fail_("Sesi tidak ditemukan.");
    const s = refreshExpiry_(found);
    const cls = findClass_(s.class_id) || {};
    const code = PropertiesService.getScriptProperties().getProperty(SADIRA.CODE_PREFIX + sessionId) || "";
    const live = s.status === SADIRA.SESSION.OPEN || s.status === SADIRA.SESSION.PAUSED;
    let base = "";
    try { base = ScriptApp.getService().getUrl() || ""; } catch (e) { base = ""; }
    const tickets = getRows_(getSheet_(SADIRA.SHEETS.TICKETS))
      .filter(function (t) { return String(t.session_id) === sessionId; })
      .sort(function (a, b) { return Number(a.queue_number) - Number(b.queue_number); })
      .map(function (t) {
        return { id: String(t.ticket_id), number: Number(t.queue_number), label: String(t.parent_label || ""), status: String(t.status), updatedAt: isoText_(t.updated_at) };
      });
    return {
      ok: true,
      session: {
        id: sessionId, className: String(cls.class_name || s.class_id), date: dateText_(s.date), status: String(s.status),
        expiresAt: isoText_(s.expires_at), issued: Number(s.last_queue_number) || 0, maxTickets: Number(s.max_tickets) || 0,
        link: live && code && base ? base + "?s=" + encodeURIComponent(sessionId) + "&k=" + encodeURIComponent(code) : ""
      },
      tickets: tickets
    };
  });
}

function callNextTicket(token, sessionId) {
  return guard_(token, function () {
    sessionId = clean_(sessionId, 40);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return fail_("Server sedang sibuk. Coba lagi.");
    try {
      if (!findSession_(sessionId)) return fail_("Sesi tidak ditemukan.");
      const sh = getSheet_(SADIRA.SHEETS.TICKETS);
      const rows = getRows_(sh).map(function (row, i) { return { row: row, index: i }; })
        .filter(function (x) { return String(x.row.session_id) === sessionId; });
      if (rows.some(function (x) { return x.row.status === SADIRA.TICKET.CALLED || x.row.status === SADIRA.TICKET.SERVING; })) {
        return fail_("Selesaikan, lewati, atau kembalikan tiket yang sedang dipanggil terlebih dahulu.");
      }
      const next = rows.filter(function (x) { return x.row.status === SADIRA.TICKET.WAITING; })
        .sort(function (a, b) { return Number(a.row.queue_number) - Number(b.row.queue_number); })[0];
      if (!next) return fail_("Tidak ada tiket yang menunggu.");
      setCell_(sh, next.index, "status", SADIRA.TICKET.CALLED);
      setCell_(sh, next.index, "updated_at", new Date());
      logEvent_(String(next.row.ticket_id), SADIRA.TICKET.CALLED, "teacher", sessionId);
      return { ok: true, number: Number(next.row.queue_number), status: SADIRA.TICKET.CALLED };
    } finally {
      lock.releaseLock();
    }
  });
}

function updateTicketStatus(token, ticketId, newStatus) {
  return guard_(token, function () {
    ticketId = clean_(ticketId, 60);
    newStatus = clean_(newStatus, 20);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return fail_("Server sedang sibuk. Coba lagi.");
    try {
      const sh = getSheet_(SADIRA.SHEETS.TICKETS);
      const rows = getRows_(sh);
      const index = rows.findIndex(function (r) { return String(r.ticket_id) === ticketId; });
      if (index < 0) return fail_("Tiket tidak ditemukan.");
      const t = rows[index];
      const allowed = SADIRA.TRANSITIONS[String(t.status)] || [];
      if (allowed.indexOf(newStatus) < 0) return fail_("Perubahan status dari " + t.status + " ke " + newStatus + " tidak diizinkan.");
      if (newStatus === SADIRA.TICKET.CALLED && rows.some(function (r, i) {
        return i !== index && String(r.session_id) === String(t.session_id) && (r.status === SADIRA.TICKET.CALLED || r.status === SADIRA.TICKET.SERVING);
      })) return fail_("Masih ada tiket lain yang sedang dipanggil.");
      setCell_(sh, index, "status", newStatus);
      setCell_(sh, index, "updated_at", new Date());
      logEvent_(ticketId, newStatus, "teacher", String(t.session_id));
      return { ok: true, number: Number(t.queue_number), status: newStatus };
    } finally {
      lock.releaseLock();
    }
  });
}

function setSessionStatus(token, sessionId, status) {
  return guard_(token, function () {
    sessionId = clean_(sessionId, 40);
    if ([SADIRA.SESSION.OPEN, SADIRA.SESSION.PAUSED].indexOf(status) < 0) return fail_("Status sesi tidak valid.");
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return fail_("Server sedang sibuk. Coba lagi.");
    try {
      const found = findSession_(sessionId);
      if (!found) return fail_("Sesi tidak ditemukan.");
      const s = refreshExpiry_(found);
      if ([SADIRA.SESSION.OPEN, SADIRA.SESSION.PAUSED].indexOf(s.status) < 0) return fail_("Sesi sudah ditutup atau kedaluwarsa.");
      setCell_(found.sheet, found.index, "status", status);
      logEvent_("", "session_" + status, "teacher", sessionId);
      return { ok: true, status: status };
    } finally {
      lock.releaseLock();
    }
  });
}

function closeSession(token, sessionId) {
  return guard_(token, function () {
    sessionId = clean_(sessionId, 40);
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return fail_("Server sedang sibuk. Coba lagi.");
    try {
      const found = findSession_(sessionId);
      if (!found) return fail_("Sesi tidak ditemukan.");
      if (found.row.status === SADIRA.SESSION.CLOSED) return fail_("Sesi sudah ditutup.");
      setCell_(found.sheet, found.index, "status", SADIRA.SESSION.CLOSED);
      setCell_(found.sheet, found.index, "closed_at", new Date());
      PropertiesService.getScriptProperties().deleteProperty(SADIRA.CODE_PREFIX + sessionId);
      logEvent_("", "session_closed", "teacher", sessionId);
      return { ok: true, status: SADIRA.SESSION.CLOSED };
    } finally {
      lock.releaseLock();
    }
  });
}

function purgeOldData_() {
  const cfg = readConfig_();
  const days = Math.round(Number(cfg.retention_days || 30));
  if (!(days >= 1 && days <= 3650)) throw new Error("retention_days pada CONFIG harus 1–3650.");
  const limit = new Date(Date.now() - days * 86400000);
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ssh = getSheet_(SADIRA.SHEETS.SESSIONS);
    const old = {};
    getRows_(ssh).forEach(function (s) {
      const created = s.created_at instanceof Date ? s.created_at : new Date(s.created_at);
      if ((s.status === SADIRA.SESSION.CLOSED || s.status === SADIRA.SESSION.EXPIRED) && created < limit) old[String(s.session_id)] = true;
    });
    const removed = {
      SESSIONS: deleteRowsWhere_(ssh, function (r) { return old[String(r.session_id)]; }),
      TICKETS: deleteRowsWhere_(getSheet_(SADIRA.SHEETS.TICKETS), function (r) { return old[String(r.session_id)]; }),
      EVENTS: deleteRowsWhere_(getSheet_(SADIRA.SHEETS.EVENTS), function (r) { return old[String(r.session_id)]; })
    };
    Object.keys(old).forEach(function (id) { PropertiesService.getScriptProperties().deleteProperty(SADIRA.CODE_PREFIX + id); });
    return "Data lebih dari " + days + " hari dihapus: " + removed.SESSIONS + " sesi, " + removed.TICKETS + " tiket, " + removed.EVENTS + " event.";
  } finally {
    lock.releaseLock();
  }
}

function guard_(token, fn) {
  token = String(token || "");
  const raw = token ? CacheService.getScriptCache().get("sadira-teacher:" + sha256_(token)) : null;
  if (!raw) return { ok: false, auth: false, error: "Sesi login berakhir. Silakan login kembali." };
  const data = JSON.parse(raw);
  const stored = PropertiesService.getScriptProperties().getProperty(SADIRA.PIN_PROPERTY) || "";
  if (stored.split(":")[0] !== data.pin) return { ok: false, auth: false, error: "PIN telah diganti. Silakan login kembali." };
  try {
    return fn();
  } catch (e) {
    console.error(e);
    return fail_("Terjadi kesalahan. Periksa konfigurasi lalu coba lagi.");
  }
}

function safe_(fn) {
  try {
    return fn();
  } catch (e) {
    console.error(e);
    return fail_("Layanan belum siap atau sedang sibuk. Coba lagi beberapa saat lagi.");
  }
}

function fail_(message) {
  return { ok: false, error: message };
}

function appSettings_() {
  const cfg = readConfigSafe_() || {};
  let s = {};
  try { s = JSON.parse(cfg.app_settings || "{}") || {}; } catch (e) { s = {}; }
  const hours = Math.round(Number(s.session_hours));
  const max = Math.round(Number(s.max_tickets));
  return {
    session_hours: hours >= 1 && hours <= 24 ? hours : 8,
    max_tickets: max >= 1 && max <= 2000 ? max : 300,
    one_ticket_per_device: s.one_ticket_per_device !== false
  };
}

function refreshExpiry_(found) {
  const s = found.row;
  const exp = s.expires_at instanceof Date ? s.expires_at : new Date(s.expires_at);
  if ([SADIRA.SESSION.DRAFT, SADIRA.SESSION.OPEN, SADIRA.SESSION.PAUSED].indexOf(String(s.status)) >= 0 && !isNaN(exp) && exp.getTime() <= Date.now()) {
    setCell_(found.sheet, found.index, "status", SADIRA.SESSION.EXPIRED);
    setCell_(found.sheet, found.index, "closed_at", new Date());
    PropertiesService.getScriptProperties().deleteProperty(SADIRA.CODE_PREFIX + s.session_id);
    s.status = SADIRA.SESSION.EXPIRED;
  }
  return s;
}

function findSession_(sessionId) {
  if (!sessionId) return null;
  const sh = getSheet_(SADIRA.SHEETS.SESSIONS);
  const rows = getRows_(sh);
  const index = rows.findIndex(function (r) { return String(r.session_id) === sessionId; });
  return index < 0 ? null : { sheet: sh, index: index, row: rows[index] };
}

function findClass_(classId) {
  return safeRows_(SADIRA.SHEETS.CLASSES).filter(function (r) { return String(r.class_id) === String(classId) && isActive_(r.active); })[0] || null;
}

function logEvent_(ticketId, type, actor, sessionId) {
  appendObject_(getSheet_(SADIRA.SHEETS.EVENTS), {
    event_id: Utilities.getUuid(), ticket_id: ticketId || "", event_type: type, timestamp: new Date(), actor: actor, session_id: sessionId || ""
  });
}

function withinRate_(key, max, seconds) {
  const cache = CacheService.getScriptCache();
  const bucket = "sadira-rate:" + key + ":" + Math.floor(Date.now() / (seconds * 1000));
  const n = Number(cache.get(bucket) || 0) + 1;
  cache.put(bucket, String(n), seconds + 5);
  return n <= max;
}

function tooManyBadCodes_(sessionId) {
  return Number(CacheService.getScriptCache().get("sadira-badcode:" + sessionId) || 0) >= 30;
}

function recordBadCode_(sessionId) {
  const cache = CacheService.getScriptCache();
  const key = "sadira-badcode:" + sessionId;
  cache.put(key, String(Number(cache.get(key) || 0) + 1), 600);
}

function badTokenBlocked_() {
  return Number(CacheService.getScriptCache().get("sadira-badtoken") || 0) >= 60;
}

function recordBadToken_() {
  const cache = CacheService.getScriptCache();
  cache.put("sadira-badtoken", String(Number(cache.get("sadira-badtoken") || 0) + 1), 600);
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(SADIRA.SHEET_PROPERTY);
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error("Database belum disiapkan. Jalankan initializeApp dari menu SADIRA.");
  return active;
}

function getSheet_(name) {
  const sh = getSpreadsheet_().getSheetByName(name);
  if (!sh) throw new Error("Sheet " + name + " belum ada. Jalankan menu SADIRA → Inisialisasi.");
  return sh;
}

function headersOf_(sh) {
  return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
}

function getRows_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function safeRows_(name) {
  try { return getRows_(getSheet_(name)); } catch (e) { return []; }
}

function appendObject_(sh, obj) {
  const headers = headersOf_(sh);
  sh.appendRow(headers.map(function (h) { return h in obj ? obj[h] : ""; }));
}

function setCell_(sh, index, column, value) {
  const col = headersOf_(sh).indexOf(column);
  if (col < 0) throw new Error("Kolom " + column + " tidak ada. Jalankan menu SADIRA → Inisialisasi.");
  sh.getRange(index + 2, col + 1).setValue(value);
}

function deleteRowsWhere_(sh, predicate) {
  const rows = getRows_(sh);
  let count = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (predicate(rows[i])) {
      sh.deleteRow(i + 2);
      count++;
    }
  }
  return count;
}

function readConfig_() {
  const out = {};
  getRows_(getSheet_(SADIRA.SHEETS.CONFIG)).forEach(function (r) {
    if (r.key) out[String(r.key)] = String(r.value);
  });
  return out;
}

function readConfigSafe_() {
  try { return readConfig_(); } catch (e) { return null; }
}

function hashPin_(pin, salt) {
  let digest = salt + "|" + pin;
  for (let i = 0; i < 200; i++) digest = sha256_(salt + "|" + digest);
  return digest;
}

function sha256_(text) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(text), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ("0" + ((b + 256) % 256).toString(16)).slice(-2); }).join("");
}

function randomCode_(length) {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  let out = "";
  while (out.length < length) {
    const hex = Utilities.getUuid().replace(/-/g, "");
    for (let i = 0; i + 1 < hex.length && out.length < length; i += 2) {
      const v = parseInt(hex.substr(i, 2), 16);
      if (v < 248) out += alphabet.charAt(v % 31);
    }
  }
  return out;
}

function constantTimeEqual_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function clean_(value, max) {
  return String(value == null ? "" : value).replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

function sheetText_(value) {
  const text = String(value == null ? "" : value);
  return /^[=+\-@\t\r]/.test(text) ? "'" + text : text;
}

function isActive_(value) {
  return value === true || String(value).toUpperCase() === "YA" || String(value).toUpperCase() === "TRUE";
}

function timezone_() {
  const cfg = readConfigSafe_() || {};
  return cfg.timezone || Session.getScriptTimeZone() || "Asia/Jakarta";
}

function today_() {
  return Utilities.formatDate(new Date(), timezone_(), "yyyy-MM-dd");
}

function dateText_(value) {
  if (value instanceof Date) return Utilities.formatDate(value, timezone_(), "yyyy-MM-dd");
  return String(value || "");
}

function timeOf_(value) {
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d) ? 0 : d.getTime();
}

function isoText_(value) {
  if (!value) return "";
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d) ? "" : d.toISOString();
}
