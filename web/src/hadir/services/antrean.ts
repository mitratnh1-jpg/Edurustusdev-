import type { AttendanceRecord, GradeRecord } from '../types';
import type { Repository } from './repository';
import { SimpanDitolak } from './galatSimpan';

export type IsiSel = number | string | null;
export type SelNilai = Record<string, IsiSel>;

interface Dasar {
  waktu: string;
  classId: string;
  studentId: string;
  lama?: boolean;
  tolak?: string;
}
export interface ButirPresensi extends Dasar {
  jenis: 'presensi';
  sessionId: string;
  record: AttendanceRecord | null;
}
export interface ButirNilai extends Dasar {
  jenis: 'nilai';
  id: string;
  sel: Record<string, { asal: IsiSel; baru: IsiSel; waktu: string }>;
}
export type Butir = ButirPresensi | ButirNilai;

export interface KeadaanAntrean {
  menunggu: number;
  ditolak: number;
  tertahan: boolean;
  aman: boolean;
  pesan: string;
}

export interface Peristiwa {
  nilai: GradeRecord[];
  sesiLama: { classId: string; sessionId: string }[];
  dilewati: number;
  ditolak: number;
}

const JEDA = { presensi: 800, nilai: 500 };
const JEDA_MAKS = 3000;
const LAMBAT_MS = 5000;
const BACAAN_MS = 5000;
const ULANG_MS = [2000, 5000, 15_000, 30_000, 60_000];
const INGAT_MS = 120_000;
const AWALAN = 'edu.hadir.tunggu.';

export const kunciButir = (b: Butir): string =>
  b.jenis === 'presensi' ? `p:${b.sessionId}:${b.studentId}` : `n:${b.classId}:${b.studentId}`;

const kosong = (v: unknown): IsiSel => (v === undefined || v === null || v === '' ? null : (v as IsiSel));
const sama = (a: unknown, b: unknown) => kosong(a) === kosong(b);
const lebihBaru = (a: string, b: string) => Date.parse(a) > Date.parse(b);

export function bacaSel(g: GradeRecord | undefined, k: string): IsiSel {
  if (!g) return null;
  if (k === 'sts') return kosong(g.sts);
  if (k === 'sas') return kosong(g.sas);
  if (k === 'deskripsi') return kosong(g.deskripsi);
  return kosong(g.formatif[Number(k.slice(1))]);
}

export function isiSel(g: GradeRecord, sel: SelNilai): GradeRecord {
  const n: GradeRecord = { ...g, formatif: [...g.formatif] };
  for (const [k, v] of Object.entries(sel)) {
    if (k === 'sts') n.sts = v as number | null;
    else if (k === 'sas') n.sas = v as number | null;
    else if (k === 'deskripsi') n.deskripsi = String(v ?? '');
    else {
      const i = Number(k.slice(1));
      while (n.formatif.length <= i) n.formatif.push(null);
      n.formatif[i] = v as number | null;
    }
  }
  return n;
}

export const nilaiKosong = (id: string, classId: string, studentId: string, waktu: string): GradeRecord => ({
  id, classId, studentId, formatif: [], sts: null, sas: null, deskripsi: '', updatedAt: waktu,
});

export function gabungNilai(server: GradeRecord | undefined, b: ButirNilai) {
  const tulis: SelNilai = {};
  let dilewati = 0;
  for (const [k, s] of Object.entries(b.sel)) {
    const kini = bacaSel(server, k);
    if (b.lama && server && !sama(kini, s.asal) && !sama(kini, s.baru) && lebihBaru(server.updatedAt, s.waktu)) dilewati++;
    else tulis[k] = s.baru;
  }
  const dasar = server ?? nilaiKosong(b.id, b.classId, b.studentId, b.waktu);
  const hasil = isiSel(dasar, tulis);
  hasil.updatedAt = server && lebihBaru(server.updatedAt, b.waktu) ? server.updatedAt : b.waktu;
  const kolom = server
    ? [...new Set(Object.keys(tulis).map((k) => (/^f\d+$/.test(k) ? 'formatif' : k)))].sort()
    : ['deskripsi', 'formatif', 'sas', 'sts'];
  return { hasil, kolom, dilewati, ada: Object.keys(tulis).length > 0 };
}

export class Antrean {
  private peta = new Map<string, Butir>();
  private terkirim: { kunci: string; butir: Butir; detak: number; kapan: number }[] = [];
  private bacaan = new Map<string, { kapan: number; ids: Set<string>; janji: Promise<GradeRecord[]> }[]>();
  private detak = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private lambat: ReturnType<typeof setTimeout> | null = null;
  private pertama = 0;
  private jalan: Promise<void> | null = null;
  private ulang = false;
  private gagal = 0;
  private tertahan = false;
  private aman = true;
  private aktif = false;
  private pendengar = new Set<() => void>();
  private penerima = new Set<(p: Peristiwa) => void>();
  private keadaan: KeadaanAntrean = { menunggu: 0, ditolak: 0, tertahan: false, aman: true, pesan: '' };
  private catatan: Peristiwa = { nilai: [], sesiLama: [], dilewati: 0, ditolak: 0 };

  constructor(readonly scope: string, private repo: Repository, private tempat: Storage | null) {
    this.muat();
  }

  private alamat(kunci: string) { return `${AWALAN}${this.scope}|${kunci}`; }

  private muat() {
    const t = this.tempat;
    if (!t) { this.aman = false; return; }
    const awal = `${AWALAN}${this.scope}|`;
    try {
      const nama = Array.from({ length: t.length }, (_, i) => t.key(i) || '').filter((k) => k.startsWith(awal));
      for (const k of nama) {
        try {
          const b = JSON.parse(t.getItem(k) || '') as Butir;
          const sah = b && typeof b.waktu === 'string' && b.studentId && b.classId &&
            (b.jenis === 'nilai' ? b.sel && typeof b.sel === 'object' : b.jenis === 'presensi' && b.sessionId);
          if (sah && this.alamat(kunciButir(b)) === k) this.peta.set(kunciButir(b), { ...b, lama: true });
          else t.removeItem(k);
        } catch { t.removeItem(k); }
      }
    } catch { this.aman = false; }
    if (this.peta.size) this.tertahan = true;
    this.siarkan();
  }

  private simpanLokal(kunci: string, b: Butir) {
    if (!this.tempat) return;
    try { this.tempat.setItem(this.alamat(kunci), JSON.stringify(b)); this.aman = true; } catch { this.aman = false; }
  }

  private hapusLokal(kunci: string, waktu?: string) {
    if (!this.tempat) return;
    try {
      const a = this.alamat(kunci), isi = this.tempat.getItem(a);
      if (!isi) return;
      if (waktu && (JSON.parse(isi) as Butir).waktu !== waktu) return;
      this.tempat.removeItem(a);
    } catch { return; }
  }

  private siarkan() {
    let ditolak = 0, pesan = '';
    this.peta.forEach((b) => { if (b.tolak) { ditolak++; pesan ||= b.tolak; } });
    const n: KeadaanAntrean = { menunggu: this.peta.size - ditolak, ditolak, tertahan: this.tertahan, aman: this.aman, pesan };
    const o = this.keadaan;
    if (n.menunggu === o.menunggu && n.ditolak === o.ditolak && n.tertahan === o.tertahan && n.aman === o.aman && n.pesan === o.pesan) return;
    this.keadaan = n;
    this.pendengar.forEach((f) => f());
  }

  lihat = (): KeadaanAntrean => this.keadaan;
  dengar = (f: () => void) => { this.pendengar.add(f); return () => { this.pendengar.delete(f); }; };
  terima = (f: (p: Peristiwa) => void) => { this.penerima.add(f); return () => { this.penerima.delete(f); }; };

  mulai() {
    this.aktif = true;
    if (this.lihat().menunggu) void this.kirim();
  }

  berhenti() {
    this.aktif = false;
    void this.kirim();
  }

  private masuk(b: Butir) {
    const k = kunciButir(b);
    this.peta.set(k, b);
    this.simpanLokal(k, b);
  }

  presensi(classId: string, sessionId: string, isi: { studentId: string; record: AttendanceRecord | null }[], segera = false) {
    const kini = new Date().toISOString();
    for (const x of isi) this.masuk({ jenis: 'presensi', classId, sessionId, studentId: x.studentId, record: x.record, waktu: x.record?.updatedAt ?? kini });
    this.jadwalkan(segera ? 0 : JEDA.presensi);
  }

  nilai(classId: string, isi: { studentId: string; id: string; sebelum: GradeRecord | undefined; sel: SelNilai; waktu: string }[]) {
    for (const x of isi) {
      const ada = this.peta.get(`n:${classId}:${x.studentId}`) as ButirNilai | undefined;
      const sel = { ...ada?.sel };
      for (const [k, baru] of Object.entries(x.sel)) sel[k] = { asal: sel[k] ? sel[k].asal : bacaSel(x.sebelum, k), baru, waktu: x.waktu };
      this.masuk({ jenis: 'nilai', classId, studentId: x.studentId, id: ada?.id ?? x.id, sel, waktu: x.waktu, ...(ada?.lama ? { lama: true } : {}) });
    }
    void this.baca(classId, isi.map((x) => x.studentId)).catch(() => undefined);
    this.jadwalkan(JEDA.nilai);
  }

  private jadwalkan(jeda: number) {
    const kini = Date.now();
    if (!this.pertama) this.pertama = kini;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.kirim(), Math.max(0, Math.min(jeda, JEDA_MAKS - (kini - this.pertama))));
    this.lambat ??= setTimeout(() => { this.lambat = null; if (this.lihat().menunggu) { this.tertahan = true; this.siarkan(); } }, LAMBAT_MS);
    this.siarkan();
  }

  private baca(classId: string, ids: string[]): Promise<GradeRecord[]> {
    const kini = Date.now();
    const segar = (this.bacaan.get(classId) ?? []).filter((x) => kini - x.kapan < BACAAN_MS);
    const kurang = ids.filter((id) => !segar.some((x) => x.ids.has(id)));
    if (kurang.length) segar.push({ kapan: kini, ids: new Set(kurang), janji: this.repo.grades.listByStudents(classId, kurang) });
    this.bacaan.set(classId, segar);
    return Promise.all(segar.filter((x) => ids.some((id) => x.ids.has(id))).map((x) => x.janji)).then((x) => x.flat());
  }

  kirim(): Promise<void> {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    this.pertama = 0;
    if (this.jalan) { this.ulang = true; return this.jalan; }
    if (!this.siap().length) return Promise.resolve();
    this.jalan = this.putar();
    return this.jalan;
  }

  private siap(): Butir[] {
    return [...this.peta.values()].filter((b) => !b.tolak);
  }

  private async putar() {
    do {
      this.ulang = false;
      const siap = this.siap();
      if (!siap.length) break;
      try {
        await this.kirimPresensi(siap.filter((b): b is ButirPresensi => b.jenis === 'presensi'));
        await this.kirimNilai(siap.filter((b): b is ButirNilai => b.jenis === 'nilai'));
        this.gagal = 0;
        this.tertahan = false;
      } catch {
        this.bacaan.clear();
        siap.forEach((b) => { b.lama = true; });
        this.tertahan = true;
        this.ulang = false;
        const jeda = ULANG_MS[Math.min(this.gagal++, ULANG_MS.length - 1)];
        if (this.aktif && !this.timer) this.timer = setTimeout(() => void this.kirim(), jeda * (0.8 + Math.random() * 0.4));
      }
      this.umumkan();
    } while (this.ulang);
    if (this.lambat && !this.lihat().menunggu) { clearTimeout(this.lambat); this.lambat = null; }
    this.jalan = null;
  }

  private umumkan() {
    this.siarkan();
    const c = this.catatan;
    if (!c.nilai.length && !c.sesiLama.length && !c.dilewati && !c.ditolak) return;
    this.catatan = { nilai: [], sesiLama: [], dilewati: 0, ditolak: 0 };
    this.penerima.forEach((f) => f(c));
  }

  private beres(b: Butir, ditulis: Butir | null) {
    const k = kunciButir(b), kini = Date.now();
    this.terkirim = this.terkirim.filter((x) => kini - x.kapan < INGAT_MS);
    if (ditulis) this.terkirim.push({ kunci: k, butir: ditulis, detak: ++this.detak, kapan: kini });
    if (this.peta.get(k) === b) this.peta.delete(k);
    this.hapusLokal(k, b.waktu);
  }

  private async coba<T extends Butir>(butir: T[], kerja: (l: T[]) => Promise<void>, selesai: (b: T) => void): Promise<void> {
    if (!butir.length) return;
    try {
      await kerja(butir);
    } catch (e) {
      if (!(e instanceof SimpanDitolak)) throw e;
      if (butir.length > 1) {
        const tengah = Math.ceil(butir.length / 2);
        await this.coba(butir.slice(0, tengah), kerja, selesai);
        await this.coba(butir.slice(tengah), kerja, selesai);
        return;
      }
      const b = butir[0], k = kunciButir(b);
      if (this.peta.get(k) === b) { this.masuk({ ...b, lama: true, tolak: e.message }); this.catatan.ditolak++; }
      return;
    }
    butir.forEach(selesai);
  }

  private async kirimPresensi(semua: ButirPresensi[]) {
    if (!semua.length) return;
    const lama = semua.filter((b) => b.lama);
    let siap = semua;
    if (lama.length) {
      const ada = await this.repo.records.listBySessions([...new Set(lama.map((b) => b.sessionId))]);
      const waktu = new Map(ada.map((r) => [`${r.sessionId}:${r.studentId}`, r.updatedAt]));
      siap = semua.filter((b) => {
        const w = b.lama ? waktu.get(`${b.sessionId}:${b.studentId}`) : undefined;
        if (!w || !lebihBaru(w, b.waktu)) return true;
        this.beres(b, null);
        this.catatan.dilewati++;
        return false;
      });
    }
    const selesai = (b: ButirPresensi) => {
      this.beres(b, b);
      if (b.lama && !this.catatan.sesiLama.some((x) => x.sessionId === b.sessionId)) this.catatan.sesiLama.push({ classId: b.classId, sessionId: b.sessionId });
    };
    await this.coba(siap.filter((b) => b.record), (l) => this.repo.records.upsertBatch(l.map((b) => b.record as AttendanceRecord)), selesai);
    const buang = siap.filter((b) => !b.record);
    for (const id of new Set(buang.map((b) => b.sessionId))) {
      await this.coba(buang.filter((b) => b.sessionId === id), (l) => this.repo.records.removeMany(id, l.map((b) => b.studentId)), selesai);
    }
  }

  private async kirimNilai(semua: ButirNilai[]) {
    for (const classId of new Set(semua.map((b) => b.classId))) {
      const butir = semua.filter((b) => b.classId === classId);
      const ada = new Map((await this.baca(classId, butir.map((b) => b.studentId))).map((g) => [g.studentId, g]));
      this.bacaan.delete(classId);
      const rencana = new Map(butir.map((b) => [b, gabungNilai(ada.get(b.studentId), b)]));
      const ambil = (b: ButirNilai) => rencana.get(b)!;
      const selesai = (b: ButirNilai) => {
        const r = ambil(b);
        this.catatan.dilewati += r.dilewati;
        this.catatan.nilai.push(r.hasil);
        const sel = Object.fromEntries(Object.entries(b.sel).filter(([k, s]) => sama(bacaSel(r.hasil, k), s.baru)));
        this.beres(b, { ...b, sel });
      };
      butir.filter((b) => !ambil(b).ada).forEach(selesai);
      await this.coba(
        butir.filter((b) => ambil(b).ada),
        async (l) => {
          const grup = new Map<string, ButirNilai[]>();
          l.forEach((b) => { const k = ambil(b).kolom.join(); grup.set(k, [...(grup.get(k) ?? []), b]); });
          for (const [k, isi] of grup) await this.repo.grades.tulis(isi.map((b) => ambil(b).hasil), k.split(','));
        },
        selesai
      );
    }
  }

  buang(pilih: (b: Butir) => boolean) {
    [...this.peta].forEach(([k, b]) => { if (pilih(b)) { this.peta.delete(k); this.hapusLokal(k); } });
    if (!this.lihat().menunggu) this.tertahan = false;
    this.siarkan();
  }

  cobaLagi(): Promise<void> {
    [...this.peta.values()].forEach((b) => { if (b.tolak) this.masuk({ ...b, tolak: undefined }); });
    this.gagal = 0;
    this.siarkan();
    return this.kirim();
  }

  tanda = (): number => this.detak;

  private lapis(sejak: number): Butir[] {
    return [...this.terkirim.filter((x) => x.detak > sejak).map((x) => x.butir), ...this.peta.values()];
  }

  tindihPresensi(baris: AttendanceRecord[], sesi: string[], sejak = this.detak): AttendanceRecord[] {
    const ids = new Set(sesi);
    const b = this.lapis(sejak).filter((x): x is ButirPresensi => x.jenis === 'presensi' && ids.has(x.sessionId));
    if (!b.length) return baris;
    const peta = new Map(baris.map((r) => [`${r.sessionId}:${r.studentId}`, r]));
    b.forEach((x) => {
      const k = `${x.sessionId}:${x.studentId}`;
      if (x.record) peta.set(k, x.record); else peta.delete(k);
    });
    return [...peta.values()];
  }

  tindihNilai(baris: GradeRecord[], classId: string, sejak = this.detak): GradeRecord[] {
    const b = this.lapis(sejak).filter((x): x is ButirNilai => x.jenis === 'nilai' && x.classId === classId);
    if (!b.length) return baris;
    const peta = new Map(baris.map((g) => [g.studentId, g]));
    b.forEach((x) => {
      const sel = Object.fromEntries(Object.entries(x.sel).map(([k, s]) => [k, s.baru]));
      peta.set(x.studentId, isiSel(peta.get(x.studentId) ?? nilaiKosong(x.id, classId, x.studentId, x.waktu), sel));
    });
    return [...peta.values()];
  }
}

export function denganAntrean(repo: Repository, antrean: Antrean): Repository {
  return {
    ...repo,
    records: {
      ...repo.records,
      listBySessions: async (ids, ringkas) => {
        const sejak = antrean.tanda();
        return antrean.tindihPresensi(await repo.records.listBySessions(ids, ringkas), ids, sejak);
      },
    },
    grades: {
      ...repo.grades,
      listByClass: async (classId) => {
        const sejak = antrean.tanda();
        return antrean.tindihNilai(await repo.grades.listByClass(classId), classId, sejak);
      },
    },
  };
}

const semuaAntrean = new Map<string, Antrean>();

export function ambilAntrean(scope: string, repo: Repository): Antrean {
  let a = semuaAntrean.get(scope);
  if (!a) {
    let tempat: Storage | null = null;
    try { tempat = window.localStorage; } catch { tempat = null; }
    a = new Antrean(scope, repo, tempat);
    semuaAntrean.set(scope, a);
  }
  return a;
}
