

const SADIRA = {
  SHEETS: {
    SETTINGS: "Pengaturan",
    CLASSES: "Kelas",
    TEACHERS: "Guru",
    QUEUES: "Antrean"
  },
  HEADERS: {
    Pengaturan: ["key", "value"],
    Kelas: ["kode", "nama", "aktif"],
    Guru: ["email", "pinHash", "kodeKelas", "aktif"],
    Antrean: [
      "id", "tanggal", "kodeKelas", "nomor", "namaWali",
      "namaSiswa", "status", "dibuatPada", "dipanggilPada",
      "selesaiPada", "tokenTiket", "diperbaruiPada"
    ]
  },
  STATUS: {
    WAITING: "MENUNGGU",
    CALLED: "DIPANGGIL",
    DONE: "SELESAI",
    SKIPPED: "DILEWATI"
  },
  SESSION_SECONDS: 21600
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile("Index")
    .setTitle("SADIRA - Antrean Pengambilan Rapor")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}


function setupSADIRA_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Buka Apps Script dari Google Sheets terlebih dahulu.");

  Object.keys(SADIRA.HEADERS).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SADIRA.HEADERS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, headers.length)
        .setFontWeight("bold").setBackground("#176b4d").setFontColor("#ffffff");
    }
  });

  const settings = getSheet_(SADIRA.SHEETS.SETTINGS);
  const existing = readSettings_();
  const defaults = {
    NAMA_SEKOLAH: "Nama Sekolah",
    KODE_KEGIATAN: "GANTI-KODE-INI",
    TANGGAL_KEGIATAN: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd"),
    PENDAFTARAN_AKTIF: "YA",
    BATAS_ANTREAN_HARIAN: "500"
  };
  Object.keys(defaults).forEach(k => {
    if (!(k in existing)) settings.appendRow([k, defaults[k]]);
  });

  PropertiesService.getScriptProperties().setProperty("SADIRA_SPREADSHEET_ID", ss.getId());
  SpreadsheetApp.flush();
  return "Setup SADIRA selesai. Lengkapi sheet Kelas, Guru, dan Pengaturan.";
}


function tambahKelas_(kode, nama) {
  kode = clean_(kode, 20).toUpperCase();
  nama = clean_(nama, 60);
  if (!kode || !nama) throw new Error("Kode dan nama kelas wajib diisi.");
  const sh = getSheet_(SADIRA.SHEETS.CLASSES);
  const rows = getRows_(sh);
  if (rows.some(r => String(r.kode).toUpperCase() === kode)) {
    throw new Error("Kode kelas sudah ada.");
  }
  sh.appendRow([sheetText_(kode), sheetText_(nama), "YA"]);
  return "Kelas ditambahkan: " + kode;
}


function tambahGuru_(email, pin, kodeKelas) {
  email = clean_(email, 120).toLowerCase();
  kodeKelas = clean_(kodeKelas, 20).toUpperCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Email tidak valid.");
  if (!pin || String(pin).length < 8) throw new Error("PIN harus minimal 8 karakter.");
  const kelas = getRows_(getSheet_(SADIRA.SHEETS.CLASSES));
  if (!kelas.some(r => String(r.kode).toUpperCase() === kodeKelas && isActive_(r.aktif))) {
    throw new Error("Kelas tidak ditemukan atau tidak aktif.");
  }
  const sh = getSheet_(SADIRA.SHEETS.TEACHERS);
  const rows = getRows_(sh);
  const salt = Utilities.getUuid();
  const hash = hashPin_(email, String(pin), salt);
  const idx = rows.findIndex(r => String(r.email).toLowerCase() === email);
  const row = [sheetText_(email), salt + ":" + hash, sheetText_(kodeKelas), "YA"];
  if (idx >= 0) sh.getRange(idx + 2, 1, 1, row.length).setValues([row]);
  else sh.appendRow(row);
  return "Akun guru disimpan untuk kelas " + kodeKelas;
}


function ubahKodeKegiatan_(kode) {
  kode = clean_(kode, 40);
  if (kode.length < 6) throw new Error("Kode kegiatan minimal 6 karakter.");
  setSetting_("KODE_KEGIATAN", kode);
  return "Kode kegiatan diperbarui.";
}

function setPendaftaranAktif_(aktif) {
  setSetting_("PENDAFTARAN_AKTIF", aktif ? "YA" : "TIDAK");
  return "Pengaturan pendaftaran diperbarui.";
}


function getPublicConfig() {
  const s = readSettings_();
  const classes = getRows_(getSheet_(SADIRA.SHEETS.CLASSES))
    .filter(r => isActive_(r.aktif))
    .map(r => ({ kode: String(r.kode), nama: String(r.nama) }));
  const fullKey = "registration-full:" + today_();
  return {
    schoolName: s.NAMA_SEKOLAH || "Sekolah",
    registrationOpen: String(s.PENDAFTARAN_AKTIF || "YA").toUpperCase() === "YA" && !CacheService.getScriptCache().get(fullKey),
    classes: classes
  };
}


function registerQueue(input) {
  input = input || {};
  const today = today_();
  const cache = CacheService.getScriptCache();
  const fullKey = "registration-full:" + today;
  if (cache.get(fullKey)) throw new Error("Batas pendaftaran hari ini sudah tercapai. Hubungi petugas sekolah.");
  const settings = readSettings_();
  if (String(settings.PENDAFTARAN_AKTIF).toUpperCase() !== "YA") {
    throw new Error("Pendaftaran antrean sedang ditutup.");
  }
  const configuredLimit = Number(settings.BATAS_ANTREAN_HARIAN || 500);
  const dailyLimit = Number.isInteger(configuredLimit) && configuredLimit > 0 && configuredLimit <= 100000 ? configuredLimit : 500;
  const suppliedCode = clean_(input.eventCode, 40);
  if (!suppliedCode || suppliedCode !== String(settings.KODE_KEGIATAN || "")) {
    throw new Error("Kode kegiatan tidak sesuai. Minta kode terbaru kepada petugas sekolah.");
  }

  const classCode = clean_(input.classCode, 20).toUpperCase();
  const parentName = clean_(input.parentName, 80);
  const studentName = clean_(input.studentName, 80);
  if (!parentName || !studentName || !classCode) throw new Error("Semua kolom wajib diisi.");

  const classRows = getRows_(getSheet_(SADIRA.SHEETS.CLASSES));
  const cls = classRows.find(r => String(r.kode).toUpperCase() === classCode && isActive_(r.aktif));
  if (!cls) throw new Error("Kelas tidak tersedia.");

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SADIRA.SHEETS.QUEUES);
    const rows = getRows_(sh);
    const todaysAll = rows.filter(r => String(r.tanggal) === today);
    if (todaysAll.length >= dailyLimit) {
      cache.put(fullKey, "1", 300);
      throw new Error("Batas pendaftaran hari ini sudah tercapai. Hubungi petugas sekolah.");
    }
    const todays = todaysAll.filter(r => String(r.kodeKelas) === classCode);
    const nextNumber = todays.reduce((max, r) => Math.max(max, Number(r.nomor) || 0), 0) + 1;
    const ticketToken = Utilities.getUuid().replace(/-/g, "") + Utilities.getUuid().replace(/-/g, "");
    const id = Utilities.getUuid();
    const now = new Date();
    sh.appendRow([
      id, today, sheetText_(classCode), nextNumber, sheetText_(parentName), sheetText_(studentName),
      SADIRA.STATUS.WAITING, now, "", "", ticketToken, now
    ]);
    SpreadsheetApp.flush();
    if (todaysAll.length + 1 >= dailyLimit) cache.put(fullKey, "1", 300);
    return {
      token: ticketToken,
      number: formatNumber_(nextNumber, classCode),
      className: String(cls.nama),
      studentName: studentName,
      date: today
    };
  } finally {
    lock.releaseLock();
  }
}


function getTicket(token) {
  token = clean_(token, 100);
  if (!token) throw new Error("Tiket tidak ditemukan.");
  const row = findTicketByToken_(token);
  if (!row) throw new Error("Tiket tidak ditemukan atau sudah tidak berlaku.");
  const cls = findClass_(row.kodeKelas);
  const rows = getRows_(getSheet_(SADIRA.SHEETS.QUEUES))
    .filter(r => String(r.tanggal) === String(row.tanggal) &&
                 String(r.kodeKelas) === String(row.kodeKelas));
  const ahead = rows.filter(r => Number(r.nomor) < Number(row.nomor) &&
    [SADIRA.STATUS.WAITING, SADIRA.STATUS.CALLED].includes(String(r.status))).length;
  const current = rows.find(r => String(r.status) === SADIRA.STATUS.CALLED);
  return {
    number: formatNumber_(row.nomor, row.kodeKelas),
    className: cls ? String(cls.nama) : String(row.kodeKelas),
    studentName: String(row.namaSiswa),
    status: String(row.status),
    position: row.status === SADIRA.STATUS.WAITING ? ahead + 1 : 0,
    currentNumber: current ? formatNumber_(current.nomor, current.kodeKelas) : "-",
    updatedAt: row.diperbaruiPada ? new Date(row.diperbaruiPada).toISOString() : ""
  };
}


function teacherLogin(email, pin) {
  email = clean_(email, 120).toLowerCase();
  pin = String(pin || "");
  const cache = CacheService.getScriptCache();
  const attemptKey = loginAttemptKey_(email);
  const attempts = Number(cache.get(attemptKey) || 0);
  if (attempts >= 5) throw new Error("Terlalu banyak percobaan login. Coba lagi setelah beberapa menit.");
  const rows = getRows_(getSheet_(SADIRA.SHEETS.TEACHERS));
  const teacher = rows.find(r => String(r.email).toLowerCase() === email && isActive_(r.aktif));
  if (!teacher || !teacher.pinHash) {
    cache.put(attemptKey, String(attempts + 1), 300);
    throw new Error("Email atau PIN tidak benar.");
  }
  const parts = String(teacher.pinHash).split(":");
  if (parts.length !== 2 || !constantTimeEqual_(parts[1], hashPin_(email, pin, parts[0]))) {
    cache.put(attemptKey, String(attempts + 1), 300);
    throw new Error("Email atau PIN tidak benar.");
  }
  cache.remove(attemptKey);
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put("teacher:" + token, JSON.stringify({
    email: email,
    classCode: String(teacher.kodeKelas).toUpperCase()
  }), SADIRA.SESSION_SECONDS);
  return { token: token, classCode: String(teacher.kodeKelas).toUpperCase() };
}

function loginAttemptKey_(email) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email, Utilities.Charset.UTF_8);
  const fingerprint = Utilities.base64EncodeWebSafe(bytes).replace(/=+$/g, "").slice(0, 40);
  return "sadira-login:" + fingerprint;
}

function teacherLogout(sessionToken) {
  sessionToken = clean_(sessionToken, 120);
  if (sessionToken) CacheService.getScriptCache().remove("teacher:" + sessionToken);
  return true;
}

function getTeacherDashboard(sessionToken) {
  const teacher = requireTeacher_(sessionToken);
  const today = today_();
  const rows = getRows_(getSheet_(SADIRA.SHEETS.QUEUES))
    .filter(r => String(r.tanggal) === today && String(r.kodeKelas) === teacher.classCode)
    .sort((a, b) => Number(a.nomor) - Number(b.nomor));
  const cls = findClass_(teacher.classCode);
  const current = rows.find(r => String(r.status) === SADIRA.STATUS.CALLED);
  return {
    classCode: teacher.classCode,
    className: cls ? String(cls.nama) : teacher.classCode,
    currentNumber: current ? formatNumber_(current.nomor, current.kodeKelas) : "-",
    counts: {
      waiting: rows.filter(r => r.status === SADIRA.STATUS.WAITING).length,
      called: rows.filter(r => r.status === SADIRA.STATUS.CALLED).length,
      done: rows.filter(r => r.status === SADIRA.STATUS.DONE).length,
      skipped: rows.filter(r => r.status === SADIRA.STATUS.SKIPPED).length,
      total: rows.length
    },
    queue: rows.map(r => ({
      number: formatNumber_(r.nomor, r.kodeKelas),
      parentName: String(r.namaWali),
      studentName: String(r.namaSiswa),
      status: String(r.status),
      createdAt: r.dibuatPada ? new Date(r.dibuatPada).toISOString() : ""
    }))
  };
}


function callNext(sessionToken) {
  const teacher = requireTeacher_(sessionToken);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SADIRA.SHEETS.QUEUES);
    const rows = getRows_(sh);
    const today = today_();
    const own = rows.map((r, i) => ({ row: r, sheetRow: i + 2 }))
      .filter(x => String(x.row.tanggal) === today && String(x.row.kodeKelas) === teacher.classCode);
    if (own.some(x => x.row.status === SADIRA.STATUS.CALLED)) {
      throw new Error("Selesaikan atau lewati antrean yang sedang dipanggil terlebih dahulu.");
    }
    const next = own.find(x => x.row.status === SADIRA.STATUS.WAITING);
    if (!next) throw new Error("Tidak ada antrean yang menunggu.");
    const now = new Date();
    sh.getRange(next.sheetRow, 7).setValue(SADIRA.STATUS.CALLED);
    sh.getRange(next.sheetRow, 9).setValue(now);
    sh.getRange(next.sheetRow, 12).setValue(now);
    return { number: formatNumber_(next.row.nomor, next.row.kodeKelas), status: SADIRA.STATUS.CALLED };
  } finally {
    lock.releaseLock();
  }
}

function repeatCurrent(sessionToken) {
  const teacher = requireTeacher_(sessionToken);
  const row = getRows_(getSheet_(SADIRA.SHEETS.QUEUES)).find(r =>
    String(r.tanggal) === today_() &&
    String(r.kodeKelas) === teacher.classCode &&
    String(r.status) === SADIRA.STATUS.CALLED
  );
  if (!row) throw new Error("Tidak ada nomor yang sedang dipanggil.");
  return { number: formatNumber_(row.nomor, row.kodeKelas), status: SADIRA.STATUS.CALLED };
}

function completeCurrent(sessionToken) {
  return updateCurrentStatus_(sessionToken, SADIRA.STATUS.DONE);
}

function skipCurrent(sessionToken) {
  return updateCurrentStatus_(sessionToken, SADIRA.STATUS.SKIPPED);
}

function updateCurrentStatus_(sessionToken, newStatus) {
  const teacher = requireTeacher_(sessionToken);
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = getSheet_(SADIRA.SHEETS.QUEUES);
    const rows = getRows_(sh);
    const idx = rows.findIndex(r =>
      String(r.tanggal) === today_() &&
      String(r.kodeKelas) === teacher.classCode &&
      String(r.status) === SADIRA.STATUS.CALLED
    );
    if (idx < 0) throw new Error("Tidak ada antrean yang sedang dipanggil.");
    const now = new Date();
    sh.getRange(idx + 2, 7).setValue(newStatus);
    if (newStatus === SADIRA.STATUS.DONE) sh.getRange(idx + 2, 10).setValue(now);
    sh.getRange(idx + 2, 12).setValue(now);
    return { status: newStatus };
  } finally {
    lock.releaseLock();
  }
}



function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SADIRA_SPREADSHEET_ID");
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) throw new Error("Database belum disiapkan. Jalankan setupSADIRA_().");
  return active;
}

function getSheet_(name) {
  const sh = getSpreadsheet_().getSheetByName(name);
  if (!sh) throw new Error("Sheet " + name + " belum ada. Jalankan setupSADIRA_().");
  return sh;
}

function getRows_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0].map(String);
  return values.slice(1).filter(row => row.some(v => v !== "")).map(row => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = row[i]);
    return obj;
  });
}

function readSettings_() {
  const rows = getRows_(getSheet_(SADIRA.SHEETS.SETTINGS));
  const out = {};
  rows.forEach(r => out[String(r.key)] = String(r.value));
  return out;
}

function setSetting_(key, value) {
  const sh = getSheet_(SADIRA.SHEETS.SETTINGS);
  const rows = getRows_(sh);
  const idx = rows.findIndex(r => String(r.key) === key);
  if (idx >= 0) sh.getRange(idx + 2, 2).setValue(sheetText_(value));
  else sh.appendRow([key, sheetText_(value)]);
}

function findTicketByToken_(token) {
  return getRows_(getSheet_(SADIRA.SHEETS.QUEUES))
    .find(r => String(r.tokenTiket) === token && String(r.tanggal) === today_());
}

function findClass_(code) {
  return getRows_(getSheet_(SADIRA.SHEETS.CLASSES))
    .find(r => String(r.kode).toUpperCase() === String(code).toUpperCase() && isActive_(r.aktif));
}

function requireTeacher_(token) {
  token = clean_(token, 120);
  const raw = token ? CacheService.getScriptCache().get("teacher:" + token) : null;
  if (!raw) throw new Error("Sesi login berakhir. Silakan login kembali.");
  const data = JSON.parse(raw);
  const teacher = getRows_(getSheet_(SADIRA.SHEETS.TEACHERS)).find(r =>
    String(r.email).toLowerCase() === data.email &&
    String(r.kodeKelas).toUpperCase() === data.classCode &&
    isActive_(r.aktif)
  );
  if (!teacher) throw new Error("Akses petugas tidak aktif.");
  return data;
}

function hashPin_(email, pin, salt) {
  const bytes = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + "|" + email + "|" + pin,
    Utilities.Charset.UTF_8
  );
  return bytes.map(b => ("0" + ((b + 256) % 256).toString(16)).slice(-2)).join("");
}

function constantTimeEqual_(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return result === 0;
}

function clean_(value, max) {
  return String(value == null ? "" : value).replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

function sheetText_(value) {
  const text = String(value == null ? "" : value);
  return /^[=+\-@]/.test(text) ? "\u0027" + text : text;
}

function isActive_(value) {
  return String(value).toUpperCase() === "YA" || value === true;
}

function today_() {
  return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd");
}

function formatNumber_(n, classCode) {
  const parts = String(classCode || "").toUpperCase().split(/[-_ ]+/).filter(Boolean);
  const prefix = parts.length ? parts[parts.length - 1].replace(/[^A-Z0-9]/g, "").slice(0, 5) : "A";
  return (prefix || "A") + "-" + String(Number(n) || 0).padStart(3, "0");
}
