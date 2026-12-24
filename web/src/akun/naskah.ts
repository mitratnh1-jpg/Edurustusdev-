type Toko = { keyPath: string | string[] | null; auto: boolean; indeks: { nama: string; keyPath: string | string[]; unik: boolean; banyak: boolean }[]; kunci: IDBValidKey[]; isi: unknown[] };
type Salinan = { versi: number; toko: Record<string, Toko> };
type Simpanan = { ls: Record<string, string>; idb: Record<string, Salinan>; at: number };

const PEMILIK = 'edu.naskah.pemilik', LEMARI = 'edu-naskah-akun', RAK = 'akun';
const AWALAN = ['rpp-generator:', 'rt_deck_v1', 'rt_slides_v1', 'kumer_', 'edu.lms.', 'edu.quizstudio.', 'edu.ws.', 'edu.school', 'wsr:', 'edu.cloud.ver', 'edu.kop', 'edu.pages.', 'edu.materi.', 'edu.live.', 'edu.pustaka.', 'edu.handoff.', 'edu.template.impor', 'edu.game.konversi.', 'edu.rekap.', 'edu.roster.', 'edu.alur.murid', 'edu.jadwal.saran', 'gs.kodeRuang'];
const BASIS = ['edu-quizstudio', 'edu.quizstudio.publications', 'rutus-worksheet'];

const baca = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const catat = (v: string) => { try { localStorage.setItem(PEMILIK, v); return localStorage.getItem(PEMILIK) === v; } catch { return false; } };
const kunciNaskah = () => { try { return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) || '').filter(k => AWALAN.some(a => k.startsWith(a))); } catch { return []; } };
const janji = <T,>(r: IDBRequest<T>) => new Promise<T>((ya, tidak) => { r.onsuccess = () => ya(r.result); r.onerror = () => tidak(r.error); });
const tuntas = (t: IDBTransaction) => new Promise<void>((ya, tidak) => { t.oncomplete = () => ya(); t.onerror = t.onabort = () => tidak(t.error); });

function bukaAda(nama: string): Promise<IDBDatabase | null> {
  return new Promise((ya, tidak) => {
    const r = indexedDB.open(nama);
    let baru = false;
    r.onupgradeneeded = () => { baru = true; r.transaction?.abort(); };
    r.onsuccess = () => ya(r.result);
    r.onerror = ev => { ev.preventDefault(); if (baru) ya(null); else tidak(r.error); };
  });
}

function lemari(): Promise<IDBDatabase> {
  const r = indexedDB.open(LEMARI, 1);
  r.onupgradeneeded = () => { r.result.createObjectStore(RAK); };
  return janji(r);
}

async function salin(nama: string): Promise<Salinan | null> {
  const db = await bukaAda(nama);
  if (!db) return null;
  try {
    const daftar = Array.from(db.objectStoreNames), out: Salinan = { versi: db.version, toko: {} };
    if (!daftar.length) return null;
    const t = db.transaction(daftar, 'readonly');
    await Promise.all(daftar.map(async n => {
      const s = t.objectStore(n), k = janji(s.getAllKeys()), v = janji(s.getAll());
      const indeks = Array.from(s.indexNames).map(i => { const x = s.index(i); return { nama: x.name, keyPath: x.keyPath, unik: x.unique, banyak: x.multiEntry }; });
      out.toko[n] = { keyPath: s.keyPath, auto: s.autoIncrement, indeks, kunci: await k, isi: await v };
    }));
    return out;
  } finally { db.close(); }
}

async function kosongkan(nama: string) {
  const db = await bukaAda(nama);
  if (!db) return;
  try {
    const daftar = Array.from(db.objectStoreNames);
    if (!daftar.length) return;
    const t = db.transaction(daftar, 'readwrite'), usai = tuntas(t);
    daftar.forEach(n => t.objectStore(n).clear());
    await usai;
  } finally { db.close(); }
}

async function pulihkan(nama: string, s: Salinan) {
  let db = await bukaAda(nama);
  if (!db) {
    const r = indexedDB.open(nama, s.versi);
    r.onupgradeneeded = () => Object.entries(s.toko).forEach(([n, x]) => {
      const o = r.result.createObjectStore(n, { ...(x.keyPath != null ? { keyPath: x.keyPath } : {}), autoIncrement: x.auto });
      x.indeks.forEach(i => o.createIndex(i.nama, i.keyPath, { unique: i.unik, multiEntry: i.banyak }));
    });
    db = await janji(r);
  }
  try {
    const ada = db.objectStoreNames, daftar = Object.keys(s.toko).filter(n => ada.contains(n));
    if (!daftar.length) return;
    const t = db.transaction(daftar, 'readwrite'), usai = tuntas(t);
    daftar.forEach(n => { const x = s.toko[n], o = t.objectStore(n); x.isi.forEach((v, i) => { if (x.keyPath != null) o.put(v); else o.put(v, x.kunci[i]); }); });
    await usai;
  } finally { db.close(); }
}

async function bersihkan() {
  for (const n of BASIS) await kosongkan(n);
  kunciNaskah().forEach(k => localStorage.removeItem(k));
}

async function pasang(uid: string) {
  const db = await lemari();
  try {
    const s = await janji(db.transaction(RAK, 'readonly').objectStore(RAK).get(uid)) as Simpanan | undefined;
    await bersihkan();
    if (s) {
      for (const [n, x] of Object.entries(s.idb)) await pulihkan(n, x);
      for (const [k, v] of Object.entries(s.ls)) localStorage.setItem(k, v);
    }
    if (!catat(uid)) throw new Error('simpan');
    if (s) { const t = db.transaction(RAK, 'readwrite'), usai = tuntas(t); t.objectStore(RAK).delete(uid); await usai; }
  } finally { db.close(); }
}

async function tukar(uid: string) {
  let p = baca(PEMILIK);
  if (p.startsWith('!')) { await pasang(p.slice(1)); p = p.slice(1); }
  if (p === uid) return;
  if (!p) { catat(uid); return; }
  const idb: Record<string, Salinan> = {}, ls: Record<string, string> = {};
  for (const n of BASIS) { const s = await salin(n); if (s) idb[n] = s; }
  kunciNaskah().forEach(k => { ls[k] = baca(k); });
  const db = await lemari();
  try {
    const t = db.transaction(RAK, 'readwrite'), usai = tuntas(t);
    t.objectStore(RAK).put({ ls, idb, at: Date.now() } satisfies Simpanan, p);
    await usai;
  } finally { db.close(); }
  if (!catat('!' + uid)) throw new Error('simpan');
  await pasang(uid);
}

const antre = <T,>(f: () => Promise<T>): Promise<T> => navigator.locks ? navigator.locks.request('edu-naskah', f) as Promise<T> : f();

export const siapkanNaskah = (uid: string): Promise<boolean> => {
  if (baca(PEMILIK) === uid) return Promise.resolve(true);
  return antre(() => tukar(uid)).then(() => true, () => false);
};

export const hapusNaskah = (uid: string): Promise<boolean> => antre(async () => {
  if (baca(PEMILIK) === uid || !baca(PEMILIK)) { await bersihkan(); localStorage.removeItem(PEMILIK); }
}).then(() => true, () => false);

export async function adaNaskah(): Promise<boolean> {
  if (kunciNaskah().some(k => !/^edu\.(ws\.mode|cloud\.ver|alur\.murid|jadwal\.saran)|^gs\./.test(k))) return true;
  for (const n of BASIS) { const s = await salin(n).catch(() => null); if (s && Object.values(s.toko).some(x => x.isi.length)) return true; }
  return false;
}
