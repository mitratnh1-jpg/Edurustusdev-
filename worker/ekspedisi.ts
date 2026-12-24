import { clientIp, json, missBlocked, missResponse, noteMiss, sebaris, type Env, type Row } from './util';
import { acak, biayaSesi, sama, sha } from './live';
import { MISI_NUSANTARA, cariMurid, rapikanDaftar, rapikanMisi, type KelasDaftar } from './daftar';
import { remedialDari, type Bantuan } from './soal';

export type SoalRuang = { id: string; x: string; o: string[]; k: number; e: string } & Bantuan;
type Tahap = 'tunggu' | 'main' | 'jeda';
type Meta = { id: string; uid: string; code: string; hh: string; exp: number; judul: string; cap: number; misi: string[]; aturan: Row; soal: SoalRuang[]; st: Tahap; t0: number; jd: number; js: number; ku: 0 | 1; df: 0 | 1; blok: string[] };
type Jawab = [pertama: number, kali: number, xp: number];
type Murid = { n: string; k: string; d: string; u: number; j: Record<string, Jawab>; m: string[]; w: number; s: number; a: number };
type Att = { r: 'g' | 'm'; ok: 0 | 1; p?: string; w?: number };
type St = { w: number; wa: number; la: number; aw: number; in: number; out: number; wr: number; j: number; pk: number };
type Tunda = { id: string; uid: string; now: number; pk: number; resp: number; stats: string; sum: string; n: number };
export type RingkasanRuang = { v: 1; misi: string[]; soal: number; puncak: number; murid: { n: string; k: string; x: number; b: number; m: string[]; d: number; s: 0 | 1; j: Record<string, [number, number, number]> }[] };

export const KODE_RUANG = /^N[A-HJ-NP-Z2-9]{5}$/;
export const XP_COBA = [100, 75, 50];
export const SESI_HARIAN = 20;
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const HURUF_KUNCI = 'abcdefghijklmnopqrstuvwxyz0123456789';
const SALAM_MS = 5_000, GANTI_ALAT_MS = 20_000, IDLE_MS = 10_000, JEDA_MISI_MS = 20_000;
const MAKS_GURU = 4, MAKS_TAMU = 60, MAKS_PESAN = 400, MAKS_ULANG = 30, PAPAN = 5;
const TUTUP = { salah: 4000, kunci: 4003, akhir: 4004, lama: 4008, keluar: 4009, dikunci: 4010, pilih: 4011, dipakai: 4012, penuh: 4029 };

const bersihNama = (v: unknown) => (typeof v === 'string' ? sebaris(v, 60) : '').replace(/[<>"`\\]/g, '').trim().slice(0, 40);
const angka = (v: unknown, min: number, maks: number, awal: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(maks, Math.max(min, n)) : awal; };
export const xpMurid = (m: Pick<Murid, 'j'>) => Object.values(m.j).reduce((n, j) => n + j[2], 0);
export const tepatMurid = (m: Pick<Murid, 'j'>) => Object.values(m.j).filter(j => j[2] === XP_COBA[0]).length;

export function urutkan<T extends Pick<Murid, 'm' | 'j' | 's' | 'w' | 'u'>>(daftar: T[]): T[] {
  const nilai = new Map(daftar.map(m => [m, [m.m.length, xpMurid(m), m.s || m.w, tepatMurid(m)]]));
  return [...daftar].sort((x, y) => {
    const a = nilai.get(x)!, b = nilai.get(y)!;
    return b[0] - a[0] || b[1] - a[1] || a[2] - b[2] || b[3] - a[3] || x.u - y.u;
  });
}

export class EkspedisiRoom {
  ctx: DurableObjectState; env: Env;
  meta: Meta | null = null;
  tunda: Tunda | null = null;
  murid = new Map<string, Murid>();
  daftar: KelasDaftar[] = [];
  pergi = new Map<string, number>();
  laju = new Map<WebSocket, { t: number; n: number }>();
  st: St = { w: 0, wa: 0, la: 0, aw: 0, in: 0, out: 0, wr: 0, j: 0, pk: 0 };

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx; this.env = env;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(() => this.muat());
  }

  async muat(): Promise<void> {
    const all = await this.ctx.storage.list<unknown>();
    this.meta = (all.get('m') as Meta) || null;
    this.tunda = (all.get('hasil') as Tunda) || null;
    this.daftar = (all.get('d') as KelasDaftar[]) || [];
    if (all.has('s')) this.st = all.get('s') as St;
    for (const [k, v] of all) if (k.startsWith('p:')) {
      const { st, ...m } = v as Murid & { st: St };
      this.murid.set(k.slice(2), m);
      if (st.in > this.st.in) this.st = st;
    }
    const now = Date.now();
    this.catatAktif();
    this.st.wa = now; this.st.la = now; this.st.w++;
  }

  catatAktif(): void { if (this.st.wa && this.st.la) this.st.aw += Math.max(0, this.st.la - this.st.wa) + IDLE_MS; }
  sentuh(): void {
    const now = Date.now();
    if (now - this.st.la > IDLE_MS) { this.catatAktif(); this.st.wa = now; }
    this.st.la = now;
  }

  async tulis(k: string, v: unknown): Promise<void> { this.st.wr++; await this.ctx.storage.put(k, v); }

  async simpan(p: string, s: Murid): Promise<void> { await this.tulis('p:' + p, { ...s, st: { ...this.st } }); }

  hidup(): boolean { return !!this.meta && Date.now() < this.meta.exp; }

  lewat(now = Date.now()): number {
    const m = this.meta!;
    return m.t0 ? Math.max(0, (m.st === 'jeda' ? m.js : now) - m.t0 - m.jd) : 0;
  }

  async fetch(req: Request): Promise<Response> {
    const p = new URL(req.url).pathname;
    if (p === '/buka' && req.method === 'POST') return this.buka(await req.json() as Row);
    if (p === '/akhiri' && req.method === 'POST') return json(await this.akhiri());
    if (!this.hidup()) return new Response('Ruang tidak ditemukan.', { status: 404 });
    const m = this.meta!;
    this.sentuh();
    if (p === '/mulai' && req.method === 'POST') return json(await this.mulai());
    if (p === '/kunci' && req.method === 'POST') {
      const kunci = acak(32, HURUF_KUNCI);
      m.hh = await sha(kunci);
      await this.tulis('m', m);
      return json({ code: m.code, kunci });
    }
    if (p === '/daftar') return json({ judul: m.judul, daftar: this.daftar, terkunci: m.ku });
    if (p !== '/ws') return new Response('Not found', { status: 404 });
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('Butuh WebSocket.', { status: 426 });
    const r = new URL(req.url).searchParams.get('peran') === 'guru' ? 'g' : 'm';
    const tamu = this.sapu(r), n = this.ctx.getWebSockets(r).length - tamu.length;
    if (n >= (r === 'g' ? MAKS_GURU : m.cap + 10) || tamu.length >= MAKS_TAMU) return new Response('Ruang penuh.', { status: 429 });
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1], [r]);
    pair[1].serializeAttachment({ r, ok: 0, w: Date.now() } satisfies Att);
    this.st.j++;
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  putus(ws: WebSocket, kode: number, sebab: string): void { try { ws.close(kode, sebab); } catch { } }
  kirim(ws: WebSocket, d: unknown): void { try { ws.send(typeof d === 'string' ? d : JSON.stringify(d)); this.st.out++; } catch { } }
  tolak(ws: WebSocket, t: string, kode: number, isi: Row = {}): void { this.kirim(ws, { t, ...isi }); this.putus(ws, kode, t); }
  att(ws: WebSocket): Att | null { return ws.deserializeAttachment() as Att | null; }

  soket(p: string): WebSocket[] { return this.ctx.getWebSockets('m').filter(w => { const a = this.att(w); return a?.ok === 1 && a.p === p && w.readyState === WebSocket.OPEN; }); }

  sapu(r: 'g' | 'm'): WebSocket[] {
    const sisa: WebSocket[] = [];
    for (const w of this.ctx.getWebSockets(r)) {
      const a = this.att(w);
      if (a?.ok) continue;
      if (Date.now() - (a?.w || 0) > SALAM_MS) this.putus(w, TUTUP.lama, 'lama');
      else sisa.push(w);
    }
    return sisa;
  }

  kepadaGuru(d: unknown): void {
    const s = JSON.stringify(d);
    for (const w of this.ctx.getWebSockets('g')) if (this.att(w)?.ok) this.kirim(w, s);
  }

  async buka(d: Row): Promise<Response> {
    if (this.tunda || this.hidup()) return json({ error: 'conflict' }, 409);
    const soal = Array.isArray(d.soal) ? d.soal as SoalRuang[] : [];
    if (!soal.length || typeof d.id !== 'string' || typeof d.code !== 'string' || typeof d.hh !== 'string') return json({ error: 'invalid' }, 400);
    await this.ctx.storage.deleteAll();
    this.murid.clear(); this.pergi.clear();
    this.daftar = rapikanDaftar(d.daftar);
    const now = Date.now(), misi = rapikanMisi(d.misi);
    this.st = { w: 1, wa: now, la: now, aw: 0, in: 0, out: 0, wr: 0, j: 0, pk: 0 };
    this.meta = { id: d.id, uid: String(d.uid || ''), code: d.code, hh: d.hh, exp: Number(d.exp) || now + 3600_000, judul: String(d.judul || ''), cap: angka(d.cap, 2, 40, 40), misi: misi.length ? misi : [...MISI_NUSANTARA], aturan: (d.aturan as Row) || {}, soal, st: 'tunggu', t0: 0, jd: 0, js: 0, ku: 0, df: this.daftar.length ? 1 : 0, blok: [] };
    if (this.daftar.length) await this.tulis('d', this.daftar);
    await this.tulis('m', this.meta);
    await this.ctx.storage.setAlarm(this.meta.exp);
    return json({ ok: true });
  }

  async mulai(): Promise<Row> {
    const m = this.meta!;
    if (m.st === 'tunggu') {
      if (!this.murid.size) return { ok: false };
      m.st = 'main'; m.t0 = Date.now();
      await this.tulis('m', m);
      await this.tulis('s', this.st);
      this.kabarkan();
    }
    return { ok: true, peserta: this.murid.size };
  }

  kabarkan(): void {
    for (const w of this.ctx.getWebSockets('m')) {
      const a = this.att(w);
      if (a?.ok && a.p) this.kirim(w, this.salam(a.p));
    }
    this.kepadaGuru(this.keadaan());
  }

  async alarm(): Promise<void> {
    if (this.tunda) {
      const t = this.tunda;
      if (await this.catat(t) || ++t.n >= MAKS_ULANG) { this.tunda = null; await this.ctx.storage.deleteAll(); return; }
      await this.ctx.storage.put('hasil', t);
      await this.ctx.storage.setAlarm(Date.now() + Math.min(3600_000, 60_000 * 2 ** t.n));
      return;
    }
    if (!this.meta) { await this.ctx.storage.deleteAll(); return; }
    if (Date.now() >= this.meta.exp - 1000) await this.akhiri();
    else await this.ctx.storage.setAlarm(this.meta.exp);
  }

  banjir(ws: WebSocket): boolean {
    const now = Date.now(), r = this.laju.get(ws);
    if (!r || now - r.t > 10_000) { if (this.laju.size > 200) this.laju.clear(); this.laju.set(ws, { t: now, n: 1 }); return false; }
    return ++r.n > 25;
  }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    this.st.in++; this.sentuh();
    if (!this.meta) { this.putus(ws, TUTUP.akhir, 'akhir'); return; }
    if (!this.hidup()) { await this.akhiri(); return; }
    if (typeof raw !== 'string' || raw.length > MAKS_PESAN || this.banjir(ws)) return;
    let d: Row;
    try { d = JSON.parse(raw); } catch { return; }
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return;
    const a = this.att(ws);
    if (!a?.ok) { if (d.t === 'h') await this.halo(ws, a, d); return; }
    if (a.r === 'g') return this.kendali(d);
    const m = this.murid.get(a.p!);
    if (m) await this.langkah(ws, a.p!, m, d);
  }

  async halo(ws: WebSocket, a: Att | null, d: Row): Promise<void> {
    const m = this.meta!;
    if (a?.r === 'g') {
      if (typeof d.k !== 'string' || d.k.length > 80 || !sama(await sha(d.k), m.hh)) { this.putus(ws, TUTUP.kunci, 'kunci'); return; }
      ws.serializeAttachment({ r: 'g', ok: 1 } satisfies Att);
      this.kirim(ws, this.keadaan(true));
      return;
    }
    const alat = String(d.p || '');
    if (!/^[a-z0-9]{12,24}$/.test(alat)) { this.putus(ws, TUTUP.salah, 'salah'); return; }
    if (m.blok.includes(alat)) return this.tolak(ws, 'keluar', TUTUP.keluar);
    const pilihan = m.df ? cariMurid(this.daftar, d.k, d.n) : null;
    if (m.df && !pilihan) return this.tolak(ws, 'pilih', TUTUP.pilih);
    const p = pilihan ? `murid${pilihan.id.replace('.', 'x')}` : alat;
    let s = this.murid.get(p);
    if (s && s.d !== alat && (this.soket(p).length || Date.now() - (this.pergi.get(p) || 0) < GANTI_ALAT_MS)) return this.tolak(ws, 'dipakai', TUTUP.dipakai);
    if (!s) {
      if (m.ku) return this.tolak(ws, 'kunci', TUTUP.dikunci);
      const n = pilihan?.nama || bersihNama(d.n);
      if (n.length < 2) return this.tolak(ws, 'pilih', TUTUP.pilih);
      await this.lepasNamaLama(alat, p);
      if (this.murid.size >= m.cap) return this.tolak(ws, 'penuh', TUTUP.penuh, { cap: m.cap });
      s = { n, k: pilihan?.kelas || '', d: alat, u: Math.max(0, ...[...this.murid.values()].map(x => x.u)) + 1, j: {}, m: [], w: 0, s: 0, a: 0 };
      this.murid.set(p, s);
      await this.simpan(p, s);
    } else if (s.d !== alat) {
      s.d = alat;
      await this.simpan(p, s);
    }
    for (const w of this.soket(p)) if (w !== ws) this.putus(w, TUTUP.lama, 'diganti');
    ws.serializeAttachment({ r: 'm', ok: 1, p } satisfies Att);
    this.pergi.delete(p);
    this.st.pk = Math.max(this.st.pk, this.hadir().size);
    this.kirim(ws, this.salam(p));
    this.kepadaGuru({ t: 'u', v: this.baris(p, s, true) });
  }

  async lepasNamaLama(alat: string, kecuali: string): Promise<void> {
    for (const [x, s] of this.murid) if (x !== kecuali && s.d === alat && !Object.keys(s.j).length && !s.m.length) {
      this.murid.delete(x);
      await this.ctx.storage.delete('p:' + x);
      this.kepadaGuru({ t: 'k', u: s.u });
    }
  }

  hadir(): Set<string> {
    const h = new Set<string>();
    for (const w of this.ctx.getWebSockets('m')) { const a = this.att(w); if (a?.ok && a.p && w.readyState === WebSocket.OPEN) h.add(a.p); }
    return h;
  }

  tampil(s: Murid): string { return this.daftar.length > 1 && s.k ? `${s.n} · ${s.k}` : s.n; }

  papan(p: string, semua = false): { papan: [string, number, number][]; diri: [number, number, number] } {
    const urut = urutkan([...this.murid.values()]), s = this.murid.get(p);
    return {
      papan: (semua ? urut : urut.slice(0, PAPAN)).map(x => [this.tampil(x), xpMurid(x), x.m.length]),
      diri: [s ? urut.indexOf(s) + 1 : 0, urut.length, s ? xpMurid(s) : 0],
    };
  }

  salam(p: string): Row {
    const m = this.meta!, s = this.murid.get(p)!, main = m.st !== 'tunggu';
    return {
      t: 'sl', st: m.st, judul: m.judul, nama: s.n, kelas: s.k, misi: m.misi, tamat: s.m, selesai: s.s ? 1 : 0, sisa: Math.max(0, m.exp - Date.now()), aturan: m.aturan,
      jumlah: m.soal.length,
      ...(main ? { soal: m.soal.map(q => ({ id: q.id, tanya: q.x, pilihan: q.o })), jawab: Object.fromEntries(Object.entries(s.j).map(([id, j]) => { const q = m.soal.find(x => x.id === id); return [id, { kali: j[1], ...(j[2] && q ? { benar: q.k, penjelasan: q.e } : {}) }]; })), ...this.papan(p) } : {}),
    };
  }

  async langkah(ws: WebSocket, p: string, s: Murid, d: Row): Promise<void> {
    const m = this.meta!;
    if (m.st !== 'main') { this.kirim(ws, { t: 'tahan', st: m.st, q: String(d.q || '').slice(0, 32) }); return; }
    const w = this.lewat();
    if (d.t === 'j') {
      const q = m.soal.find(x => x.id === d.q), i = Number(d.i), c = angka(d.c, 1, 99, 1);
      if (!q || !Number.isInteger(i) || i < 0 || i >= q.o.length) return;
      const lama = s.j[q.id], tepat = i === q.k;
      if (!(lama && (lama[2] || c <= lama[1]))) {
        const kali = (lama?.[1] || 0) + 1;
        s.j[q.id] = [lama ? lama[0] : i, kali, tepat ? XP_COBA[Math.min(kali, XP_COBA.length) - 1] : 0];
        s.w = w; s.a = w;
        await this.simpan(p, s);
        this.kepadaGuru({ t: 'u', v: this.baris(p, s, true) });
      }
      const j = s.j[q.id], bantuan = remedialDari(q);
      this.kirim(ws, { t: 'n', q: q.id, tepat: tepat ? 1 : 0, kali: j[1], xp: j[2], ...(tepat ? { benar: q.k, penjelasan: q.e } : bantuan ? { bantuan } : {}), ...this.papan(p) });
      return;
    }
    if (d.t === 'm') {
      const id = String(d.m || '');
      if (!m.misi.includes(id) || s.m.includes(id) || w < JEDA_MISI_MS * (s.m.length + 1)) return;
      s.m.push(id); s.w = w; s.a = w;
    } else if (d.t === 's') {
      if (s.s || s.m.length < m.misi.length) return;
      s.s = Math.max(1, w); s.a = w;
    } else return;
    await this.simpan(p, s);
    this.kirim(ws, { t: 'pp', ...this.papan(p) });
    this.kepadaGuru({ t: 'u', v: this.baris(p, s, true) });
  }

  baris(p: string, s: Murid, on: boolean): unknown[] {
    return [s.u, s.n, s.k, on ? 1 : 0, s.m, Object.keys(s.j).length, tepatMurid(s), xpMurid(s), s.s, s.w, this.meta!.t0 ? Math.max(0, this.lewat() - s.a) : 0];
  }

  keadaan(penuh = false): Row {
    const m = this.meta!, on = this.hadir();
    return {
      t: 'sg', st: m.st, sisa: Math.max(0, m.exp - Date.now()), lewat: this.lewat(), ku: m.ku,
      ...(penuh ? { kode: m.code, judul: m.judul, cap: m.cap, misi: m.misi, soal: m.soal.length, murid: [...this.murid].map(([p, s]) => this.baris(p, s, on.has(p))) } : {}),
    };
  }

  async kendali(d: Row): Promise<void> {
    const m = this.meta!, now = Date.now();
    if (d.t === 'jeda' && m.st === 'main') { m.st = 'jeda'; m.js = now; }
    else if (d.t === 'lanjut' && m.st === 'jeda') { m.st = 'main'; m.jd += now - m.js; m.js = 0; }
    else if (d.t === 'ku') m.ku = d.v ? 1 : 0;
    else if (d.t === 'kick') { await this.keluarkan(Number(d.u)); return; }
    else return;
    await this.tulis('m', m);
    if (d.t === 'ku') this.kepadaGuru(this.keadaan());
    else {
      for (const w of this.ctx.getWebSockets('m')) if (this.att(w)?.ok) this.kirim(w, { t: 'st', st: m.st, sisa: Math.max(0, m.exp - now) });
      this.kepadaGuru(this.keadaan());
    }
  }

  async keluarkan(u: number): Promise<void> {
    const ada = [...this.murid].find(([, s]) => s.u === u);
    if (!ada) return;
    const [p, s] = ada, m = this.meta!;
    this.murid.delete(p); this.pergi.delete(p);
    m.blok = [...m.blok, s.d].slice(-200);
    await this.ctx.storage.delete('p:' + p);
    await this.tulis('m', m);
    for (const w of this.ctx.getWebSockets('m')) if (this.att(w)?.p === p) this.tolak(w, 'keluar', TUTUP.keluar);
    this.kepadaGuru({ t: 'k', u });
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    this.sentuh();
    this.putus(ws, code === 1005 || code === 1006 ? 1000 : code, '');
    this.lepas(ws);
  }

  async webSocketError(ws: WebSocket): Promise<void> { this.lepas(ws); }

  lepas(ws: WebSocket): void {
    this.laju.delete(ws);
    const p = this.att(ws)?.p, s = p ? this.murid.get(p) : undefined;
    if (!this.meta || !p || !s || this.soket(p).some(w => w !== ws)) return;
    this.pergi.set(p, Date.now());
    this.kepadaGuru({ t: 'u', v: this.baris(p, s, false) });
  }

  ringkas(m: Meta): RingkasanRuang {
    return {
      v: 1, misi: m.misi, soal: m.soal.length, puncak: this.st.pk,
      murid: urutkan([...this.murid.values()]).map(s => ({ n: s.n, k: s.k, x: xpMurid(s), b: tepatMurid(s), m: s.m, d: Math.round((s.s || s.w) / 1000), s: s.s ? 1 : 0, j: Object.fromEntries(Object.entries(s.j).map(([id, j]) => [id, [j[0], j[2] === XP_COBA[0] ? 1 : 0, j[2] === XP_COBA[0] ? 0 : j[2] ? j[1] - 1 : j[1]]])) })),
    };
  }

  async catat(t: Tunda): Promise<boolean> {
    try {
      await ensureRuang(this.env);
      const waktu = new Date(t.now).toISOString();
      await this.env.DB.batch([
        this.env.DB.prepare("UPDATE edu_game_rooms SET status = 'closed', ended_at = COALESCE(ended_at, ?) WHERE id = ?").bind(waktu, t.id),
        this.env.DB.prepare('INSERT OR REPLACE INTO edu_game_room_hasil (room_id, uid, created_at, peak, responses, stats, summary) SELECT ?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM edu_game_rooms WHERE id = ?)').bind(t.id, t.uid, waktu, t.pk, t.resp, t.stats, t.sum, t.id),
      ]);
      return true;
    } catch (e) { console.error('ruang end', e instanceof Error ? e.message : 'x'); return false; }
  }

  async akhiri(): Promise<Row> {
    const m = this.meta;
    if (!m) return this.tunda ? { ok: true, tunda: 1 } : { ok: false };
    const now = Date.now();
    this.st.pk = Math.max(this.st.pk, this.hadir().size);
    this.catatAktif(); this.st.wa = 0; this.st.la = 0;
    const sum = this.ringkas(m), peserta = this.murid.size, jawaban = sum.murid.reduce((n, x) => n + Object.keys(x.j).length, 0);
    const pesan = new Map([...this.murid.keys()].map(p => [p, JSON.stringify({ t: 'end', ...this.papan(p, true) })]));
    const hasil: Tunda = { id: m.id, uid: m.uid, now, pk: this.st.pk, resp: jawaban, stats: JSON.stringify({ ...this.st, biaya: biayaSesi(this.st) }), sum: JSON.stringify(sum), n: 0 };
    this.meta = null; this.tunda = hasil;
    await this.ctx.storage.put('hasil', hasil);
    const aman = await this.catat(hasil) || await this.catat(hasil);
    for (const w of this.ctx.getWebSockets()) { this.kirim(w, pesan.get(this.att(w)?.p || '') || '{"t":"end"}'); this.putus(w, 1000, 'selesai'); }
    this.murid.clear(); this.daftar = []; this.pergi.clear(); this.laju.clear();
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    if (aman) this.tunda = null;
    else { await this.ctx.storage.put('hasil', hasil); await this.ctx.storage.setAlarm(Date.now() + 60_000); }
    return { ok: true, peserta, jawaban, ...(aman ? {} : { tunda: 1 }) };
  }
}

let siap = false;
export async function ensureRuang(env: Env): Promise<void> {
  if (siap) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS edu_game_room_hasil (room_id TEXT PRIMARY KEY, uid TEXT NOT NULL, created_at TEXT NOT NULL, peak INTEGER NOT NULL DEFAULT 0, responses INTEGER NOT NULL DEFAULT 0, stats TEXT NOT NULL DEFAULT '{}', summary TEXT NOT NULL DEFAULT '{}')"),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS edu_game_room_hasil_waktu_idx ON edu_game_room_hasil (created_at)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS edu_game_room_hasil_uid_idx ON edu_game_room_hasil (uid)'),
  ]);
  siap = true;
}

const ruang = (env: Env, kode: string) => env.EKSPEDISI_ROOM!.get(env.EKSPEDISI_ROOM!.idFromName('nusa:' + kode));

export async function bukaRuang(env: Env, isi: { id: string; uid: string; exp: number; judul: string; cap: number; misi: unknown; daftar: unknown; aturan: Row; soal: SoalRuang[] }): Promise<{ kode: string; hash: string; kunci: string } | null> {
  const kunci = acak(32, HURUF_KUNCI), hh = await sha(kunci);
  for (let i = 0; i < 6; i++) {
    const kode = 'N' + acak(5, HURUF), hash = await sha(kode);
    const r = await ruang(env, hash).fetch('https://nusa/buka', { method: 'POST', body: JSON.stringify({ ...isi, code: kode, hh }) });
    if (r.ok) return { kode, hash, kunci };
    if (r.status !== 409) return null;
  }
  return null;
}

export async function perintahRuang(env: Env, hash: string, perintah: 'mulai' | 'akhiri' | 'kunci'): Promise<Row | null> {
  try {
    const r = await ruang(env, hash).fetch('https://nusa/' + perintah, { method: 'POST' });
    return r.ok ? await r.json() as Row : null;
  } catch { return null; }
}

export async function handleEkspedisi(req: Request, env: Env, jalur: string): Promise<Response> {
  const [kode, sub] = jalur.split('/');
  if (!env.EKSPEDISI_ROOM) return json({ error: 'unconfigured', detail: 'Ruang Nusantara belum aktif di server.' }, 503);
  if (missBlocked(req)) return missResponse();
  if (!KODE_RUANG.test(kode)) { await noteMiss(env, req); return json({ error: 'notfound', detail: 'Kode tidak dikenal.' }, 404); }
  if (env.RATE_LIMITER_LIVE && !(await env.RATE_LIMITER_LIVE.limit({ key: 'nusa:' + clientIp(req) })).success) return json({ error: 'rate', detail: 'Terlalu banyak sambungan dari jaringan ini. Tunggu sebentar.' }, 429);
  const hash = await sha(kode);
  if (sub === 'DAFTAR') {
    const r = await ruang(env, hash).fetch('https://nusa/daftar');
    if (r.ok) return json(await r.json());
    await noteMiss(env, req);
    return json({ error: 'notfound', detail: 'Kode tidak ditemukan atau ruang sudah ditutup.' }, 404);
  }
  if (sub || (req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ error: 'upgrade', detail: 'Buka edu.rutusdev.com/ikut untuk bergabung.' }, 426);
  const t = new URL('https://nusa/ws');
  if (new URL(req.url).searchParams.get('peran') === 'guru') t.searchParams.set('peran', 'guru');
  const r = await ruang(env, hash).fetch(new Request(t.toString(), req));
  if (r.status === 404) await noteMiss(env, req);
  return r;
}

export async function ruangCosts(env: Env, since: number): Promise<Row> {
  await ensureRuang(env);
  const s = await env.DB.prepare('SELECT peak, responses, stats FROM edu_game_room_hasil WHERE created_at >= ? ORDER BY created_at DESC LIMIT 2000').bind(new Date(since).toISOString()).all<Row>();
  const n = { sesi: 0, murid: 0, respons: 0, gbs: 0, req: 0 };
  for (const x of s.results || []) {
    n.sesi++; n.murid += Number(x.peak) || 0; n.respons += Number(x.responses) || 0;
    try { const b = biayaSesi(JSON.parse(String(x.stats))); n.gbs += b.gbs; n.req += b.req; } catch { }
  }
  return { ...n, gbs: +n.gbs.toFixed(1) };
}
