import { clientIp, json, missBlocked, missResponse, noteMiss, type Env, type Row, readText, sebaris } from './util';
import type { Ent } from './edu';
import { cariMurid, rapikanDaftar, type KelasDaftar } from './daftar';

export type LiveQ = { id: string; t: 'j' | 'b' | 'c' | 'p'; x: string; o: string[]; m: 0 | 1; k: number[]; g: 'b' | 'l'; s?: 0 | 1; l?: string[]; kj?: string; ni?: 0 | 1 };
type Ctl = { o: 0 | 1; r: 0 | 1; u: number; g: 'b' | 'l'; kk: 0 | 1; l?: 0 | 1; sr?: 0 | 1 };
type Meta = { id: string; code: string; hh: string; exp: number; judul: string; cap: number; qs: LiveQ[]; anon: 0 | 1; mod: 0 | 1; ro?: 0 | 1; sn?: 0 | 1; dk?: 0 | 1; pos?: number; mx?: number; bebas?: 0 | 1; jeda?: 0 | 1; qr?: 0 | 1; ku?: 0 | 1; blok?: string[]; df?: 0 | 1; akt: string[]; c: Record<string, Ctl> };
type Tunda = { id: string; now: number; pk: number; resp: number; stats: string; sum: string; n: number };
type Ans = { i: number; p: string; n: string; x: string; h: 0 | 1; s: 0 | 1; w: number };
type Att = { r: 'g' | 'm'; ok: 0 | 1; p?: string; d?: string; w?: number };
type St = { w: number; wa: number; la: number; aw: number; in: number; out: number; wr: number; j: number; pk: number; bc: number };

export const LIVE_CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const ABJAD = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ABJAD_AWAL = ABJAD.replace('N', '');
const UMUR_MS = 90 * 60_000;
const MAX_Q = 60, MAX_LEN = 280, MAX_LEN_SOAL = 600, MAX_ANS_Q = 600, MAX_AKT = 20, MAX_POS = 200, IDLE_MS = 10_000;
const MAX_DECK = 1_800_000, KUNCI_DECK = 'zdeck', KUNCI_DAFTAR = 'zdaftar', KUNCI_TUNDA = 'hasil';
const SALAM_MS = 5_000, LEPAS_MS = 60_000, GANTI_ALAT_MS = 20_000, MAX_GURU = 8, MAX_TAMU = 400, MAX_ULANG = 30;
const BATAS_MURID: Record<'b' | 'c', number> = { b: 2, c: 5 };
const KUOTA = { coba: { bulan: 8, murid: 40 }, bayar: { bulan: 100, murid: 150 } };
const APPS = ['learning-media-studio', 'lesson-planner'];

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s: string) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export const sama = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
export const acak = (n: number, abjad: string) => { const b = new Uint8Array(n); crypto.getRandomValues(b); let o = ''; for (const x of b) o += abjad[x % abjad.length]; return o; };
const teks = (v: unknown, n: number) => typeof v === 'string' ? sebaris(v, n) : '';
const awalBulan = (ms = Date.now()) => { const d = new Date(ms + 7 * 3600_000); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 7 * 3600_000; };

export function bersihQ(v: unknown): LiveQ[] | null {
  if (!Array.isArray(v) || !v.length || v.length > MAX_Q) return null;
  const out: LiveQ[] = [], ids = new Set<string>();
  for (const r of v as Row[]) {
    if (!r || typeof r !== 'object') return null;
    const id = String(r.id || ''), t = r.t;
    if (!/^q[a-z0-9]{1,12}$/.test(id) || ids.has(id) || (t !== 'j' && t !== 'b' && t !== 'c' && t !== 'p')) return null;
    const x = teks(r.x, 300);
    if (!x) return null;
    const soal = r.s ? { s: 1 as const } : {};
    if (t === 'p') {
      const l = Array.isArray(r.l) ? (r.l as unknown[]).map(v => teks(v, 300)) : [], o = Array.isArray(r.o) ? (r.o as unknown[]).map(v => teks(v, 300)) : [], k = Array.isArray(r.k) ? r.k as unknown[] : [];
      if (l.length < 2 || l.length > 12 || o.length !== l.length || k.length !== l.length || [...l, ...o].some(v => !v) || !k.every(i => Number.isInteger(i) && (i as number) >= 0 && (i as number) < o.length)) return null;
      ids.add(id);
      out.push({ id, t, x, o, m: 0, k: k as number[], g: 'b', l, ...soal });
      continue;
    }
    const o = t === 'j' ? (Array.isArray(r.o) ? r.o : []).map((s: unknown) => teks(s, 200)).filter(Boolean).slice(0, 8) as string[] : [];
    if (t === 'j' && o.length < 2) return null;
    const k = t === 'j' && Array.isArray(r.k) ? [...new Set((r.k as unknown[]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < o.length))] : [];
    const kj = t === 'b' ? teks(r.kj, 400) : '';
    ids.add(id);
    out.push({ id, t, x, o, m: t === 'j' && r.m ? 1 : 0, k, g: r.g === 'l' ? 'l' : 'b', ...soal, ...(kj ? { kj, ...(r.ni ? { ni: 1 as const } : {}) } : {}) });
  }
  return out;
}

const rapi = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const batasMurid = (q: LiveQ) => (q.t === 'c' ? BATAS_MURID.c : BATAS_MURID.b);
export const adaKunci = (q: LiveQ): boolean => q.t === 'p' || (q.t === 'j' && q.k.length > 0) || (q.t === 'b' && !!q.ni && !!q.kj);

export function nilaiPilihan(q: LiveQ, c: number[]): boolean {
  if (q.t === 'p') return c.length === q.k.length && c.every((v, i) => q.o[v] === q.o[q.k[i]]);
  return [...c].sort((a, b) => a - b).join() === [...q.k].sort((a, b) => a - b).join();
}
export const nilaiIsian = (q: LiveQ, x: string): boolean => !!q.kj && q.kj.split(';').some(k => rapi(k) !== '' && rapi(k) === rapi(x));

export function biayaSesi(st: Partial<St> | null): { gbs: number; req: number; usd: number } {
  const aw = Math.max(0, Number(st?.aw) || 0) / 1000, req = (Number(st?.j) || 0) + Math.ceil((Number(st?.in) || 0) / 20) + 2;
  const gbs = +(aw * 0.125).toFixed(1);
  return { gbs, req, usd: +((gbs / 1e6) * 12.5 + (req / 1e6) * 0.15).toFixed(6) };
}

export class LiveRoom {
  ctx: DurableObjectState; env: Env;
  meta: Meta | null = null;
  tunda: Tunda | null = null;
  pergi = new Map<string, number>();
  segar = false;
  votes = new Map<string, Record<string, number[]>>();
  ans = new Map<string, Ans[]>();
  names: Record<string, string> = {};
  daftar: KelasDaftar[] = [];
  alat: Record<string, string> = {};
  st: St = { w: 0, wa: 0, la: 0, aw: 0, in: 0, out: 0, wr: 0, j: 0, pk: 0, bc: 0 };
  ubahA = new Map<string, Set<number>>();
  ubahV = new Map<string, Set<string>>();
  dirtyN = false;
  dirtyG = false; dirtyM = false; tm: ReturnType<typeof setTimeout> | 0 = 0; lastB = 0; lastS = 0;
  laju = new Map<WebSocket, { t: number; n: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    this.ctx = ctx; this.env = env;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
    ctx.blockConcurrencyWhile(() => this.muat());
  }

  async muat(): Promise<void> {
    const all = await this.ctx.storage.list<unknown>({ end: 'z' });
    this.meta = (all.get('m') as Meta) || null;
    this.names = (all.get('n') as Record<string, string>) || {};
    this.tunda = (all.get(KUNCI_TUNDA) as Tunda) || null;
    if (this.meta?.df) {
      this.daftar = (await this.ctx.storage.get<KelasDaftar[]>(KUNCI_DAFTAR)) || [];
      this.alat = (all.get('l') as Record<string, string>) || {};
    }
    for (const [k, v] of all) {
      if (k.startsWith('v:')) this.votes.set(k.slice(2), v as Record<string, number[]>);
      else if (k.startsWith('a:')) { const q = k.slice(2, k.lastIndexOf(':')); const l = this.ans.get(q) || []; l.push(v as Ans); this.ans.set(q, l); }
    }
    for (const l of this.ans.values()) l.sort((a, b) => a.i - b.i);
    const s = all.get('s') as St | undefined;
    if (s) this.st = s;
    const now = Date.now();
    if (this.st.wa && this.st.la) this.st.aw += Math.max(0, this.st.la - this.st.wa) + IDLE_MS;
    this.st.wa = now; this.st.la = now; this.st.w++;
  }

  sentuh(): void { this.st.la = Date.now(); }

  async tulis(k: string, v: unknown): Promise<void> { this.st.wr++; await this.ctx.storage.put(k, v); }

  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    if (u.pathname === '/init' && req.method === 'POST') return this.init(await req.json() as Row);
    if (u.pathname === '/end' && req.method === 'POST') return json(await this.akhiri());
    if (u.pathname === '/deck') {
      if (!this.meta || Date.now() >= this.meta.exp) return new Response('Sesi tidak ditemukan.', { status: 404 });
      const b = this.meta.dk ? await this.ctx.storage.get<Uint8Array>(KUNCI_DECK) : undefined;
      this.sentuh();
      return b ? new Response(b, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }) : new Response('Slide tidak tersedia.', { status: 410 });
    }
    if (u.pathname === '/daftar') {
      if (!this.meta || Date.now() >= this.meta.exp) return new Response('Sesi tidak ditemukan.', { status: 404 });
      this.sentuh();
      return json({ daftar: this.daftar, anon: this.meta.anon });
    }
    if (u.pathname !== '/ws') return new Response('Not found', { status: 404 });
    if (!this.meta || Date.now() >= this.meta.exp) return new Response('Sesi tidak ditemukan.', { status: 404 });
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return new Response('Butuh WebSocket.', { status: 426 });
    const guru = u.searchParams.get('peran') === 'guru';
    const jenis = guru ? 'g' : 'm', tamu = this.sapu(jenis), n = this.ctx.getWebSockets(jenis).length - tamu.length;
    if (n >= (guru ? MAX_GURU : this.meta.cap + 20)) return new Response('Kelas penuh.', { status: 429 });
    if (tamu.length >= MAX_TAMU) this.putus(tamu[0], 4008, 'Terlalu lama');
    const pair = new WebSocketPair(), c = pair[0], s = pair[1];
    this.ctx.acceptWebSocket(s, [guru ? 'g' : 'm']);
    s.serializeAttachment({ r: jenis, ok: 0, w: Date.now() } satisfies Att);
    setTimeout(() => { if (!(s.deserializeAttachment() as Att | null)?.ok) this.putus(s, 4008, 'Terlalu lama'); }, SALAM_MS);
    this.st.j++; this.sentuh();
    return new Response(null, { status: 101, webSocket: c });
  }

  putus(ws: WebSocket, kode: number, sebab: string): void { try { ws.close(kode, sebab); } catch { } }

  sapu(jenis: 'g' | 'm'): WebSocket[] {
    const sisa: { w: WebSocket; t: number }[] = [];
    for (const w of this.ctx.getWebSockets(jenis)) {
      const a = w.deserializeAttachment() as Att | null;
      if (a?.ok) continue;
      if (Date.now() - (a?.w || 0) > SALAM_MS) this.putus(w, 4008, 'Terlalu lama');
      sisa.push({ w, t: a?.w || 0 });
    }
    return sisa.sort((x, y) => x.t - y.t).map(x => x.w);
  }

  kelasDari(p: string): string { return this.daftar[Number(/^murid(\d+)x\d+$/.exec(p)?.[1] ?? -1)]?.k || ''; }

  tampil(p: string): string { return this.daftar.length > 1 ? `${this.names[p]} · ${this.kelasDari(p)}` : this.names[p]; }

  adaIsi(p: string): boolean {
    for (const v of this.votes.values()) if (Object.hasOwn(v, p)) return true;
    for (const l of this.ans.values()) if (l.some(y => y.p === p)) return true;
    return false;
  }

  async pilihNama(alat: string, d: Row): Promise<string> {
    const m = cariMurid(this.daftar, d.k, d.n);
    if (!m) return '';
    const p = `murid${m.id.replace('.', 'x')}`, lama = this.alat[p];
    if (lama && lama !== alat && Object.hasOwn(this.names, p)) {
      const aktif = this.ctx.getWebSockets('m').some(w => { const a = w.deserializeAttachment() as Att | null; return a?.ok === 1 && a.p === p; });
      if (aktif || Date.now() - (this.pergi.get(p) || 0) < GANTI_ALAT_MS) return 'dipakai';
    }
    let ubah = lama !== alat;
    for (const [x, a] of Object.entries(this.alat)) if (x !== p && a === alat && !this.adaIsi(x)) { delete this.alat[x]; delete this.names[x]; this.segar = true; ubah = true; }
    if (ubah) { this.alat[p] = alat; await this.tulis('l', this.alat); }
    return p;
  }

  lepasKursi(): boolean {
    const hadir = new Set<string>(), isi = new Set<string>();
    for (const w of this.ctx.getWebSockets('m')) { const a = w.deserializeAttachment() as Att | null; if (a?.ok && a.p) hadir.add(a.p); }
    for (const v of this.votes.values()) for (const p of Object.keys(v)) isi.add(p);
    for (const l of this.ans.values()) for (const y of l) isi.add(y.p);
    const kosong = Object.keys(this.names).find(p => !hadir.has(p) && !isi.has(p) && Date.now() - (this.pergi.get(p) || 0) > LEPAS_MS);
    if (!kosong) return false;
    delete this.names[kosong]; this.pergi.delete(kosong);
    this.segar = true;
    return true;
  }

  async keluarkan(u: unknown, n: unknown): Promise<void> {
    const m = this.meta!, p = Object.keys(this.names)[Number(u)];
    if (m.anon || !p || this.tampil(p) !== n) return;
    delete this.names[p]; this.pergi.delete(p);
    m.blok = [...(m.blok || []), this.alat[p] || p].slice(-300);
    if (this.alat[p]) { delete this.alat[p]; await this.tulis('l', this.alat); }
    for (const [q, v] of this.votes) if (Object.hasOwn(v, p)) { delete v[p]; await this.tulis('v:' + q, v); }
    for (const [q, l] of this.ans) {
      const buang = l.filter(y => y.p === p);
      if (!buang.length) continue;
      this.ans.set(q, l.filter(y => y.p !== p));
      await this.ctx.storage.delete(buang.map(y => `a:${q}:${y.i}`));
    }
    await this.tulis('n', this.names);
    await this.tulis('m', m);
    for (const w of this.ctx.getWebSockets('m')) if ((w.deserializeAttachment() as Att | null)?.p === p) { this.kirim(w, { t: 'keluar' }); this.putus(w, 4009, 'Dikeluarkan guru'); }
    this.segar = true;
    this.tandai(true, true, 150);
  }

  async init(d: Row): Promise<Response> {
    if (this.tunda) return json({ error: 'conflict' }, 409);
    if (this.meta && Date.now() < this.meta.exp) return json({ error: 'conflict' }, 409);
    const deck = typeof d.deck === 'string' && d.deck ? enc.encode(d.deck) : null;
    const qs = deck && Array.isArray(d.qs) && !d.qs.length ? [] : bersihQ(d.qs);
    if (!qs || (deck && deck.byteLength > MAX_DECK) || typeof d.id !== 'string' || typeof d.code !== 'string' || typeof d.hh !== 'string') return json({ error: 'invalid' }, 400);
    await this.ctx.storage.deleteAll();
    this.votes.clear(); this.ans.clear(); this.names = {}; this.alat = {}; this.ubahA.clear(); this.ubahV.clear(); this.pergi.clear();
    this.daftar = d.anon ? [] : rapikanDaftar(d.daftar);
    const now = Date.now();
    this.st = { w: 1, wa: now, la: now, aw: 0, in: 0, out: 0, wr: 0, j: 0, pk: 0, bc: 0 };
    const c: Record<string, Ctl> = {};
    for (const q of qs) c[q.id] = { o: 1, r: 0, u: 0, g: q.g, kk: 0, l: q.s ? 0 : 1, sr: 0 };
    this.meta = { id: d.id, code: d.code, hh: d.hh, exp: Math.min(Number(d.exp) || now + UMUR_MS, now + UMUR_MS), judul: teks(d.judul, 120), cap: Math.min(150, Math.max(5, Number(d.cap) || 40)), qs, anon: d.anon ? 1 : 0, mod: 0, ro: d.lihat ? 1 : 0, sn: 0, dk: deck ? 1 : 0, pos: 0, mx: 0, bebas: 0, jeda: 0, qr: 0, df: this.daftar.length ? 1 : 0, akt: [], c };
    if (this.daftar.length) await this.tulis(KUNCI_DAFTAR, this.daftar);
    if (deck) await this.tulis(KUNCI_DECK, deck);
    await this.tulis('m', this.meta);
    await this.tulis('s', this.st);
    await this.ctx.storage.setAlarm(this.meta.exp);
    return json({ ok: true });
  }

  async alarm(): Promise<void> {
    if (this.tunda) {
      const t = this.tunda;
      if (await this.catat(t) || ++t.n >= MAX_ULANG) { this.tunda = null; await this.ctx.storage.deleteAll(); return; }
      await this.ctx.storage.put(KUNCI_TUNDA, t);
      await this.ctx.storage.setAlarm(Date.now() + Math.min(3600_000, 60_000 * 2 ** t.n));
      return;
    }
    if (!this.meta) { await this.ctx.storage.deleteAll(); return; }
    if (Date.now() >= this.meta.exp - 1000) await this.akhiri();
    else await this.ctx.storage.setAlarm(this.meta.exp);
  }

  banjir(ws: WebSocket, maks: number): boolean {
    const now = Date.now(), r = this.laju.get(ws);
    if (!r || now - r.t > 10_000) { this.laju.set(ws, { t: now, n: 1 }); if (this.laju.size > 400) this.laju.clear(); return false; }
    r.n++;
    return r.n > maks;
  }

  kirim(ws: WebSocket, d: unknown): void { try { ws.send(typeof d === 'string' ? d : JSON.stringify(d)); this.st.out++; } catch { } }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    this.st.in++; this.sentuh();
    if (!this.meta) { try { ws.close(4004, 'Sesi berakhir'); } catch { } return; }
    if (Date.now() >= this.meta.exp) { await this.akhiri(); return; }
    if (typeof raw !== 'string' || raw.length > 1500) return;
    const a = ws.deserializeAttachment() as Att;
    if (this.banjir(ws, a?.ok && a.r === 'g' ? 80 : 25)) return;
    let d: Row;
    try { d = JSON.parse(raw); } catch { return; }
    if (!d || typeof d !== 'object' || typeof d.t !== 'string') return;
    if (!a?.ok) return this.halo(ws, a, d);
    if (a.r === 'g') return this.kendali(d);
    return this.murid(ws, a, d);
  }

  async halo(ws: WebSocket, a: Att, d: Row): Promise<void> {
    const m = this.meta!;
    if (d.t !== 'h') return;
    if (a?.r === 'g') {
      if (typeof d.k !== 'string' || d.k.length > 80 || !sama(await sha(d.k), m.hh)) { try { ws.close(4003, 'Kunci guru salah'); } catch { } return; }
      ws.serializeAttachment({ r: 'g', ok: 1 } satisfies Att);
      this.kirim(ws, this.paketGuru(true));
      return;
    }
    const alat = String(d.p || '');
    if (!/^[a-z0-9]{12,24}$/.test(alat)) { try { ws.close(4000, 'Data tidak sah'); } catch { } return; }
    if (m.blok?.includes(alat)) { this.kirim(ws, { t: 'keluar' }); this.putus(ws, 4009, 'Dikeluarkan guru'); return; }
    const p = m.df ? await this.pilihNama(alat, d) : alat;
    if (!p) { this.kirim(ws, { t: 'pilih' }); this.putus(ws, 4011, 'Pilih nama dari daftar'); return; }
    if (p === 'dipakai') { this.kirim(ws, { t: 'dipakai' }); this.putus(ws, 4012, 'Nama sedang dipakai'); return; }
    if (!Object.hasOwn(this.names, p)) {
      if (m.ku) { this.kirim(ws, { t: 'kunci' }); this.putus(ws, 4010, 'Kelas dikunci'); return; }
      if (Object.keys(this.names).length >= m.cap && !this.lepasKursi()) { this.kirim(ws, { t: 'penuh', cap: m.cap }); try { ws.close(4029, 'Kelas penuh'); } catch { } return; }
      this.names[p] = m.anon ? '' : m.df ? cariMurid(this.daftar, d.k, d.n)!.nama : teks(d.n, 40);
      this.dirtyN = true;
      await this.tulis('n', this.names);
    } else if (!m.anon && !m.df) {
      const n = teks(d.n, 40);
      if (n && n !== this.names[p]) { this.names[p] = n; this.dirtyN = true; await this.tulis('n', this.names); }
    }
    ws.serializeAttachment({ r: 'm', ok: 1, p, d: alat } satisfies Att);
    this.pergi.delete(p);
    this.kirim(ws, this.paketMurid());
    this.kirim(ws, { t: 'me', v: this.milik(p) });
    this.tandai(true, false);
  }

  milik(p: string): Record<string, { c?: number[]; a?: string[] }> {
    const o: Record<string, { c?: number[]; a?: string[] }> = {};
    for (const [q, v] of this.votes) if (v[p]) o[q] = { c: v[p] };
    for (const [q, l] of this.ans) { const x = l.filter(y => y.p === p).map(y => y.x); if (x.length) o[q] = { ...(o[q] || {}), a: x }; }
    return o;
  }

  terbuka(q: string): boolean { const c = this.meta!.c[q]; return !!c && c.o === 1 && (!c.u || Date.now() < c.u); }

  async murid(ws: WebSocket, a: Att, d: Row): Promise<void> {
    const m = this.meta!, p = a.p!, qid = String(d.q || ''), q = m.qs.find(x => x.id === qid);
    if (!q) return;
    if (m.ro) { this.kirim(ws, { t: 'tolak', q: qid, s: 'Guru sedang memakai mode hanya lihat. Ikuti hasilnya di layar.' }); return; }
    if (m.jeda) { this.kirim(ws, { t: 'tolak', q: qid, s: 'Guru sedang menjeda layar. Tunggu sebentar.' }); return; }
    if (!this.terbuka(qid)) { this.kirim(ws, { t: 'tolak', q: qid, s: 'Jawaban untuk pertanyaan ini sudah ditutup.' }); return; }
    if (d.t === 'v' && q.t === 'j') {
      const c = Array.isArray(d.c) ? [...new Set((d.c as unknown[]).filter((i): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < q.o.length))].sort((x, y) => x - y) : [];
      if (!c.length || (!q.m && c.length !== 1)) return;
      const v = this.votes.get(qid) || {};
      v[p] = c; this.votes.set(qid, v);
      await this.simpanV(ws, qid, p, v, c);
      return;
    }
    if (d.t === 'v' && q.t === 'p') {
      const c = Array.isArray(d.c) ? d.c as unknown[] : [];
      if (c.length !== q.o.length || !c.every(i => Number.isInteger(i) && (i as number) >= 0 && (i as number) < q.o.length) || new Set(c).size !== c.length) return;
      const v = this.votes.get(qid) || {};
      v[p] = c as number[]; this.votes.set(qid, v);
      await this.simpanV(ws, qid, p, v, c as number[]);
      return;
    }
    if (d.t === 'a' && (q.t === 'b' || q.t === 'c')) {
      const x = teks(d.x, q.s ? MAX_LEN_SOAL : MAX_LEN);
      if (!x) return;
      const l = this.ans.get(qid) || [];
      if (l.filter(y => y.p === p).length >= batasMurid(q)) { this.kirim(ws, { t: 'tolak', q: qid, s: `Batas ${batasMurid(q)} jawaban per murid untuk pertanyaan ini sudah tercapai.` }); return; }
      if (l.length >= MAX_ANS_Q) { this.kirim(ws, { t: 'tolak', q: qid, s: 'Jumlah jawaban untuk pertanyaan ini sudah penuh.' }); return; }
      const y: Ans = { i: l.length ? l[l.length - 1].i + 1 : 1, p, n: m.anon ? '' : (this.names[p] || ''), x, h: m.mod, s: 0, w: Date.now() };
      l.push(y); this.ans.set(qid, l);
      await this.tulis(`a:${qid}:${y.i}`, y);
      this.ubah(qid, y.i);
      this.kirim(ws, { t: 'ok', q: qid, a: x, h: y.h });
      this.tandai(true, false);
    }
  }

  async simpanV(ws: WebSocket, qid: string, p: string, v: Record<string, number[]>, c: number[]): Promise<void> {
    await this.tulis('v:' + qid, v);
    const s = this.ubahV.get(qid) || new Set<string>(); s.add(p); this.ubahV.set(qid, s);
    this.kirim(ws, { t: 'ok', q: qid, c });
    this.tandai(true, this.meta?.c[qid]?.r === 1);
  }

  ubah(q: string, i: number): void { const s = this.ubahA.get(q) || new Set<number>(); s.add(i); this.ubahA.set(q, s); }

  async kendali(d: Row): Promise<void> {
    const m = this.meta!, qid = String(d.q || ''), c = Object.hasOwn(m.c, qid) ? m.c[qid] : undefined, v = d.v ? 1 : 0, soal = !!m.qs.find(x => x.id === qid)?.s;
    switch (d.t) {
      case 'g': {
        const ids = Array.isArray(d.q) ? (d.q as unknown[]).map(String).filter(x => Object.hasOwn(m.c, x)).slice(0, MAX_AKT) : [];
        const pos = Number.isInteger(d.p) ? Math.min(MAX_POS, Math.max(0, d.p as number)) : (m.pos || 0);
        if (ids.join() === m.akt.join() && pos === (m.pos || 0)) return;
        m.akt = ids; m.pos = pos; m.mx = Math.max(m.mx || 0, pos); break;
      }
      case 'o': if (!c) return; c.o = v; if (v && c.u && Date.now() >= c.u) c.u = 0; if (v && soal) c.kk = 0; break;
      case 'r': if (!c) return; c.r = v; break;
      case 'kk': if (!c) return; c.kk = v; if (v && soal) c.o = 0; break;
      case 'gr': if (!c) return; c.g = d.v === 'l' ? 'l' : 'b'; break;
      case 'w': { if (!c) return; const s = Math.round(Number(d.s) || 0); if (s && (s < 10 || s > 900)) return; c.u = s ? Date.now() + s * 1000 : 0; if (s) { c.o = 1; if (soal) c.kk = 0; } break; }
      case 'l': if (!c) return; c.l = v; break;
      case 'sr': if (!c) return; c.sr = v; break;
      case 'n': m.sn = v; break;
      case 'b': m.bebas = v; break;
      case 'z': m.jeda = v; break;
      case 'qr': m.qr = v; break;
      case 'm': m.mod = v; break;
      case 'ro': m.ro = v; break;
      case 'ku': m.ku = v; break;
      case 'kick': await this.keluarkan(d.u, d.n); return;
      case 'x': case 's': {
        const l = this.ans.get(qid), y = l?.find(z => z.i === Number(d.a));
        if (!y) return;
        if (d.t === 'x') y.h = v; else y.s = v;
        await this.tulis(`a:${qid}:${y.i}`, y);
        this.ubah(qid, y.i);
        this.tandai(true, y.s === 1 || d.t === 's');
        return;
      }
      case 'e': await this.akhiri(); return;
      default: return;
    }
    await this.tulis('m', m);
    this.tandai(true, true, 150);
  }

  tandai(g: boolean, mu: boolean, jeda = 1000): void {
    this.dirtyG = this.dirtyG || g; this.dirtyM = this.dirtyM || mu;
    if (this.tm && jeda >= 1000) return;
    if (this.tm) clearTimeout(this.tm);
    this.tm = setTimeout(() => { this.tm = 0; this.siar(); }, Math.max(0, this.lastB + jeda - Date.now()));
  }

  peserta(): number {
    const s = new Set<string>();
    for (const w of this.ctx.getWebSockets('m')) { const a = w.deserializeAttachment() as Att | null; if (a?.ok && a.p) s.add(a.p); }
    return s.size;
  }

  hitung(q: LiveQ): { h: number[]; n: number; tepat: number } {
    const h = q.o.map(() => 0), v = this.votes.get(q.id) || {};
    let n = 0, tepat = 0;
    for (const c of Object.values(v)) { n++; if (q.k.length && nilaiPilihan(q, c)) tepat++; for (const i of c) if (i < h.length) h[i]++; }
    return { h, n, tepat };
  }

  tepatIsian(q: LiveQ, l: Ans[]): number {
    const akhir = new Map(l.map(y => [y.p, y.x]));
    return [...akhir.values()].filter(x => nilaiIsian(q, x)).length;
  }

  hitungP(q: LiveQ): { b: number[]; n: number; tepat: number } {
    const b = q.k.map(() => 0);
    let n = 0, tepat = 0;
    for (const c of Object.values(this.votes.get(q.id) || {})) { n++; let j = 0; c.forEach((v, i) => { if (q.o[v] === q.o[q.k[i]]) { b[i]++; j++; } }); if (j === q.k.length) tepat++; }
    return { b, n, tepat };
  }

  paketGuru(penuh: boolean): string {
    const m = this.meta!, n = this.peserta();
    if (n > this.st.pk) this.st.pk = n;
    const q: Record<string, unknown> = {};
    for (const x of m.qs) {
      const c = m.c[x.id], l = this.ans.get(x.id) || [];
      q[x.id] = { ...c, sisa: c.u ? Math.max(0, c.u - Date.now()) : 0, ...(x.t === 'j' ? this.hitung(x) : x.t === 'p' ? this.hitungP(x) : { n: l.length, mr: new Set(l.map(y => y.p)).size, ...(adaKunci(x) ? { tepat: this.tepatIsian(x, l) } : {}) }) };
    }
    const no = new Map(Object.keys(this.names).map((p, i) => [p, i]));
    const a: Record<string, unknown[]> = {}, v: Record<string, Record<string, number[]>> = {};
    const kirimA = (qid: string, l: Ans[]) => { if (l.length) a[qid] = l.map(({ p, ...y }) => (m.anon ? y : { ...y, u: no.get(p) })); };
    if (penuh) for (const [qid, l] of this.ans) kirimA(qid, l);
    else for (const [qid, s] of this.ubahA) kirimA(qid, (this.ans.get(qid) || []).filter(y => s.has(y.i)));
    if (!m.anon) for (const [qid, w] of this.votes) {
      const s = penuh ? Object.keys(w) : [...(this.ubahV.get(qid) || [])];
      for (const p of s) if (w[p] && no.has(p)) (v[qid] ||= {})[no.get(p)!] = w[p];
    }
    const on: number[] = [];
    if (!m.anon) for (const w of this.ctx.getWebSockets('m')) { const t = w.deserializeAttachment() as Att | null; const i = t?.ok && t.p ? no.get(t.p) : undefined; if (i !== undefined && !on.includes(i)) on.push(i); }
    return JSON.stringify({ t: 'sg', full: penuh ? 1 : 0, kode: m.code, judul: m.judul, exp: Math.max(0, m.exp - Date.now()), n, cap: m.cap, anon: m.anon, mod: m.mod, ro: m.ro ? 1 : 0, sn: m.sn ? 1 : 0, dk: m.dk ? 1 : 0, pos: m.pos || 0, mx: m.mx || 0, bebas: m.bebas ? 1 : 0, jeda: m.jeda ? 1 : 0, qr: m.qr ? 1 : 0, ku: m.ku ? 1 : 0, akt: m.akt, q, a, v, on, ...(penuh ? { qs: m.qs } : {}), ...(!m.anon && (penuh || this.dirtyN) ? { nm: Object.keys(this.names).map(x => this.tampil(x)) } : {}) });
  }

  paketMurid(): string {
    const m = this.meta!;
    const akt = m.akt.map(id => m.qs.find(x => x.id === id)).filter((x): x is LiveQ => !!x).map(x => {
      const c = m.c[x.id], r = x.t === 'j' && (c.r || m.ro) ? this.hitung(x) : null;
      const pin = x.t === 'j' || x.t === 'p' ? undefined : (this.ans.get(x.id) || []).filter(y => y.s && !y.h).slice(-12).map(y => ({ x: y.x, n: m.anon || m.sn ? '' : y.n }));
      return { id: x.id, t: x.t, x: x.x, o: x.o, m: x.m, buka: this.terbuka(x.id) ? 1 : 0, sisa: c.u ? Math.max(0, c.u - Date.now()) : 0, batas: x.t === 'j' || x.t === 'p' ? 0 : batasMurid(x), ...(x.s ? { s: 1 } : {}), ...(r ? { hasil: { h: r.h, n: r.n }, k: c.kk ? x.k : [] } : {}), ...(x.l ? { l: x.l } : {}), ...(c.kk ? { k: x.k, ...(x.kj ? { kj: x.kj } : {}) } : {}), ...(pin && pin.length ? { pin } : {}) };
    });
    return JSON.stringify({ t: 'st', judul: m.judul, anon: m.anon, lihat: m.ro ? 1 : 0, dk: m.dk ? 1 : 0, pos: m.pos || 0, mx: m.mx || 0, bebas: m.bebas ? 1 : 0, jeda: m.jeda ? 1 : 0, akt });
  }

  async siar(): Promise<void> {
    if (!this.meta) return;
    this.lastB = Date.now(); this.st.bc++;
    if (this.dirtyG) {
      const s = this.paketGuru(this.segar);
      this.segar = false;
      for (const w of this.ctx.getWebSockets('g')) if ((w.deserializeAttachment() as Att | null)?.ok) this.kirim(w, s);
      this.ubahA.clear(); this.ubahV.clear(); this.dirtyN = false; this.dirtyG = false;
    }
    if (this.dirtyM) {
      const s = this.paketMurid();
      for (const w of this.ctx.getWebSockets('m')) if ((w.deserializeAttachment() as Att | null)?.ok) this.kirim(w, s);
      this.dirtyM = false;
    }
    if (Date.now() - this.lastS > 15_000) { this.lastS = Date.now(); this.sentuh(); await this.tulis('s', this.st); }
  }

  async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { }
    this.laju.delete(ws);
    const p = (ws.deserializeAttachment() as Att | null)?.p;
    if (p) this.pergi.set(p, Date.now());
    if (this.meta) this.tandai(true, false);
  }

  async webSocketError(ws: WebSocket): Promise<void> { this.laju.delete(ws); if (this.meta) this.tandai(true, false); }

  ringkas(m: Meta): { sum: string; resp: number } {
    let resp = 0;
    const q = m.qs.map(x => {
      const base = { id: x.id, t: x.t, x: x.x, o: x.o, m: x.m, k: x.k, ...(x.s ? { s: 1 } : {}), ...(x.l ? { l: x.l } : {}), ...(x.kj ? { kj: x.kj } : {}) };
      if (x.t === 'p') {
        const v = this.votes.get(x.id) || {}, r = this.hitungP(x);
        resp += r.n;
        return { ...base, hit: r.b, tot: r.n, tepat: r.tepat, pilih: Object.entries(v).map(([p, c]) => ({ n: this.names[p] || '', c })) };
      }
      if (x.t === 'j') {
        const v = this.votes.get(x.id) || {}, r = this.hitung(x);
        resp += r.n;
        return { ...base, hit: r.h, tot: r.n, ...(x.k.length ? { tepat: r.tepat } : {}), pilih: Object.entries(v).map(([p, c]) => ({ n: this.names[p] || '', c })) };
      }
      const l = this.ans.get(x.id) || [];
      resp += l.length;
      return { ...base, jawab: l.map(y => ({ n: y.n, x: y.x, h: y.h, s: y.s, w: y.w })) };
    });
    const kunci = m.qs.filter(adaKunci);
    const nilai = Object.entries(this.names).map(([p, n]) => {
      let j = 0, b = 0;
      for (const x of m.qs) {
        const c = this.votes.get(x.id)?.[p], l = (this.ans.get(x.id) || []).filter(y => y.p === p);
        if (!c && !l.length) continue;
        j++;
        if (adaKunci(x) && (c ? nilaiPilihan(x, c) : nilaiIsian(x, l[l.length - 1].x))) b++;
      }
      return { n, j, b, ...(this.daftar.length ? { c: this.kelasDari(p) } : {}) };
    });
    const o = { v: 2, judul: m.judul, kode: m.code, puncak: this.st.pk, peserta: Object.keys(this.names).length, soal: m.qs.length, berkunci: kunci.length, ...(this.daftar.length ? { kelas: this.daftar.map(x => x.k) } : {}), nilai, q };
    let sum = JSON.stringify(o);
    if (sum.length > 900_000) { for (const y of o.q as Row[]) delete y.pilih; sum = JSON.stringify(o); }
    if (sum.length > 900_000) { for (const y of o.q as Row[]) if (Array.isArray(y.jawab)) y.jawab = y.jawab.slice(0, 150); sum = JSON.stringify(o); }
    return { sum, resp };
  }

  async catat(t: Tunda): Promise<boolean> {
    try {
      await this.env.DB.prepare('UPDATE edu_live SET ended_at = ?, peak = ?, responses = ?, stats = ?, summary = ? WHERE id = ? AND summary IS NULL').bind(t.now, t.pk, t.resp, t.stats, t.sum, t.id).run();
      return true;
    } catch (e) { console.error('live end', e instanceof Error ? e.message : 'x'); return false; }
  }

  async akhiri(): Promise<Row> {
    const m = this.meta;
    if (!m) return this.tunda ? { ok: true, tunda: 1 } : { ok: false };
    if (this.tm) { clearTimeout(this.tm); this.tm = 0; }
    this.st.pk = Math.max(this.st.pk, this.peserta());
    const now = Date.now();
    this.st.aw += Math.max(0, now - this.st.wa); this.st.wa = 0; this.st.la = 0;
    const { sum, resp } = this.ringkas(m);
    const stats = JSON.stringify({ ...this.st, biaya: biayaSesi(this.st) });
    this.meta = null;
    const hasil: Tunda = { id: m.id, now, pk: this.st.pk, resp, stats, sum, n: 0 };
    this.tunda = hasil;
    await this.ctx.storage.put(KUNCI_TUNDA, hasil);
    const aman = await this.catat(hasil) || await this.catat(hasil);
    for (const w of this.ctx.getWebSockets()) { try { w.send(aman ? '{"t":"end"}' : '{"t":"end","tunda":1}'); w.close(1000, 'Sesi selesai'); } catch { } }
    this.votes.clear(); this.ans.clear(); this.names = {}; this.alat = {}; this.daftar = []; this.ubahA.clear(); this.ubahV.clear(); this.laju.clear(); this.pergi.clear();
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
    if (aman) this.tunda = null;
    else { await this.ctx.storage.put(KUNCI_TUNDA, hasil); await this.ctx.storage.setAlarm(Date.now() + 60_000); }
    return { ok: true, peak: this.st.pk, responses: resp, ...(aman ? {} : { tunda: 1 }) };
  }
}

const stubLive = (env: Env, code: string) => env.LIVE_ROOM!.get(env.LIVE_ROOM!.idFromName('live:' + code));

export async function handleLiveWs(req: Request, env: Env, jalur: string): Promise<Response> {
  const [code, sub] = jalur.split('/');
  if (!env.LIVE_ROOM) return json({ error: 'unconfigured', detail: 'Interaksi Kelas belum aktif di server.' }, 503);
  if (missBlocked(req)) return missResponse();
  if (!LIVE_CODE_RE.test(code)) { await noteMiss(env, req); return json({ error: 'notfound', detail: 'Kode tidak dikenal.' }, 404); }
  if (env.RATE_LIMITER_LIVE && !(await env.RATE_LIMITER_LIVE.limit({ key: 'live:' + clientIp(req) })).success) return json({ error: 'rate', detail: 'Terlalu banyak sambungan dari jaringan ini. Tunggu sebentar.' }, 429);
  if (sub === 'DECK') {
    const r = await stubLive(env, code).fetch('https://live/deck');
    if (r.status === 404) await noteMiss(env, req);
    if (!r.ok) return json({ error: 'notfound', detail: 'Slide kelas tidak tersedia.' }, r.status);
    return new Response(r.body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' } });
  }
  if (sub === 'DAFTAR') {
    const r = await stubLive(env, code).fetch('https://live/daftar');
    if (r.status === 404) await noteMiss(env, req);
    if (!r.ok) return json({ error: 'notfound', detail: 'Kode tidak ditemukan atau sesi sudah berakhir.' }, 404);
    return json(await r.json());
  }
  if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') return json({ error: 'upgrade', detail: 'Gunakan halaman edu.rutusdev.com/ikut untuk bergabung.' }, 426);
  const t = new URL('https://live/ws');
  if (new URL(req.url).searchParams.get('peran') === 'guru') t.searchParams.set('peran', 'guru');
  const r = await stubLive(env, code).fetch(new Request(t.toString(), req));
  if (r.status === 404) await noteMiss(env, req);
  return r;
}

let liveReady = false;
export async function ensureLive(env: Env): Promise<void> {
  if (liveReady) return;
  await env.DB.batch([
    env.DB.prepare("CREATE TABLE IF NOT EXISTS edu_live (id TEXT PRIMARY KEY, uid TEXT NOT NULL, code TEXT NOT NULL, title TEXT NOT NULL DEFAULT '', qn INTEGER NOT NULL DEFAULT 0, cap INTEGER NOT NULL DEFAULT 40, created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, ended_at INTEGER, peak INTEGER NOT NULL DEFAULT 0, responses INTEGER NOT NULL DEFAULT 0, stats TEXT, summary TEXT)"),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS edu_live_uid_idx ON edu_live (uid, created_at)'),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS edu_live_code_idx ON edu_live (code) WHERE ended_at IS NULL'),
  ]);
  liveReady = true;
}

const bolehLive = (e: Ent) => e.status === 'active' && APPS.some(a => e.features.includes(a));
const kuota = (e: Ent) => (e.trial ? KUOTA.coba : KUOTA.bayar);
const tolak = (detail: string, s = 400) => json({ error: 'invalid', detail }, s);
const ID_RE = /^[a-z0-9]{20}$/;

async function bacaJson(req: Request, max: number): Promise<Row | null> {
  const t = await readText(req, max * 3);
  if (!t || t.length > max) return null;
  try { const d = JSON.parse(t); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}

async function akhiriRoom(env: Env, code: string): Promise<Row> {
  try { return await (await stubLive(env, code).fetch('https://live/end', { method: 'POST' })).json() as Row; } catch { return { ok: false }; }
}

export async function handleLive(req: Request, env: Env, uid: string, e: Ent, seg: string[]): Promise<Response> {
  if (!env.LIVE_ROOM) return json({ error: 'unconfigured', detail: 'Interaksi Kelas belum aktif di server.' }, 503);
  await ensureLive(env);
  const m = req.method, id = seg[0] || '', now = Date.now();
  if (m === 'GET' && !id) {
    const r = await env.DB.prepare('SELECT id, code, title, qn, cap, created_at, expires_at, ended_at, peak, responses FROM edu_live WHERE uid = ? ORDER BY created_at DESC LIMIT 30').bind(uid).all<Row>();
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_live WHERE uid = ? AND created_at >= ?').bind(uid, awalBulan()).first<Row>();
    const k = kuota(e);
    return json({ items: (r.results || []).map(x => ({ ...x, aktif: !x.ended_at && Number(x.expires_at) > now })), bulan: Number(n?.n) || 0, batas: k.bulan, murid: k.murid, boleh: bolehLive(e) });
  }
  if (m === 'POST' && !id) {
    if (!bolehLive(e)) return json({ error: 'plan', detail: 'Interaksi Kelas bagian dari PRO untuk Learning Media Studio atau Lesson Planner. Aktifkan paket di halaman Akun.' }, 402);
    const d = await bacaJson(req, 2_200_000);
    if (!d) return tolak('Data sesi tidak terbaca atau slide terlalu besar.');
    const deck = typeof d.deck === 'string' && /^<!doctype html>/i.test(d.deck) ? d.deck : '';
    if (deck && enc.encode(deck).byteLength > MAX_DECK) return tolak('Slide terlalu besar untuk dikirim ke ponsel murid. Kurangi isi atau bagi menjadi dua materi.', 413);
    const qs = deck && Array.isArray(d.qs) && !d.qs.length ? [] : bersihQ(d.qs);
    if (!qs) return tolak('Daftar pertanyaan tidak valid. Paling banyak 60 pertanyaan per sesi; pilihan ganda minimal dua pilihan.');
    const k = kuota(e);
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM edu_live WHERE uid = ? AND created_at >= ?').bind(uid, awalBulan()).first<Row>();
    if (Number(n?.n) >= k.bulan) return tolak(`Jatah ${k.bulan} sesi Interaksi Kelas bulan ini sudah habis. Jatah baru mulai tanggal 1.`, 429);
    const lama = await env.DB.prepare('SELECT id, code FROM edu_live WHERE uid = ? AND ended_at IS NULL AND expires_at > ? LIMIT 3').bind(uid, now).all<Row>();
    for (const x of lama.results || []) await akhiriRoom(env, String(x.code));
    const kunci = acak(32, 'abcdefghijklmnopqrstuvwxyz0123456789'), hh = await sha(kunci), exp = now + UMUR_MS, judul = teks(d.judul, 120) || 'Interaksi Kelas';
    for (let i = 0; i < 6; i++) {
      const code = acak(1, ABJAD_AWAL) + acak(5, ABJAD), rid = acak(20, 'abcdefghijklmnopqrstuvwxyz0123456789');
      const ada = await env.DB.prepare('SELECT 1 AS x FROM edu_live WHERE code = ? AND ended_at IS NULL AND expires_at > ?').bind(code, now - 300_000).first<Row>();
      if (ada) continue;
      const catat = await env.DB.prepare('INSERT INTO edu_live (id, uid, code, title, qn, cap, created_at, expires_at) SELECT ?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM edu_live WHERE uid = ? AND created_at >= ?) < ?').bind(rid, uid, code, judul, qs.length, k.murid, now, exp, uid, awalBulan(), k.bulan + i).run();
      if (!catat.meta.changes) return tolak(`Jatah ${k.bulan} sesi Interaksi Kelas bulan ini sudah habis. Jatah baru mulai tanggal 1.`, 429);
      const r = await stubLive(env, code).fetch('https://live/init', { method: 'POST', body: JSON.stringify({ id: rid, code, hh, exp, judul, cap: k.murid, qs, deck, anon: !!d.anon, lihat: !!d.lihat, daftar: d.anon ? [] : rapikanDaftar(d.daftar) }) });
      if (r.ok) {
        const o = (env.ALLOWED_ORIGIN || new URL(req.url).origin).replace(/\/$/, '');
        return json({ ok: true, id: rid, kode: code, kunci, exp, cap: k.murid, gabung: `${o}/ikut/?k=${code}`, ws: `${o.replace(/^http/, 'ws')}/api/live/${code}`, lama: (lama.results || []).length });
      }
      await env.DB.prepare('UPDATE edu_live SET ended_at = ? WHERE id = ?').bind(now, rid).run();
      if (r.status !== 409) return json({ error: 'server', detail: 'Ruang Interaksi Kelas gagal disiapkan. Coba lagi.' }, 502);
    }
    return json({ error: 'server', detail: 'Kode ruang belum tersedia. Coba lagi.' }, 503);
  }
  if (!ID_RE.test(id)) return json({ error: 'notfound' }, 404);
  const row = await env.DB.prepare('SELECT * FROM edu_live WHERE id = ? AND uid = ?').bind(id, uid).first<Row>();
  if (!row) return json({ error: 'notfound', detail: 'Sesi tidak ditemukan.' }, 404);
  const aktif = !row.ended_at && Number(row.expires_at) > now;
  if (m === 'GET' && !seg[1]) {
    let summary: unknown = null;
    try { summary = row.summary ? JSON.parse(String(row.summary)) : null; } catch { summary = null; }
    return json({ id: row.id, kode: row.code, judul: row.title, created_at: row.created_at, ended_at: row.ended_at, peak: row.peak, responses: row.responses, aktif, summary });
  }
  if (m === 'POST' && seg[1] === 'akhiri') {
    if (!aktif) return json({ ok: true, sudah: true });
    const r = await akhiriRoom(env, String(row.code));
    if (!r.ok) await env.DB.prepare('UPDATE edu_live SET ended_at = ? WHERE id = ? AND ended_at IS NULL').bind(now, id).run();
    return json({ ok: true, ...(r.tunda ? { tunda: 1 } : {}) });
  }
  if (m === 'DELETE' && !seg[1]) {
    if (aktif) return tolak('Akhiri sesi dulu sebelum menghapus riwayatnya.', 409);
    await env.DB.prepare('DELETE FROM edu_live WHERE id = ? AND uid = ?').bind(id, uid).run();
    return json({ ok: true });
  }
  return json({ error: 'notfound' }, 404);
}

export async function liveCleanup(env: Env): Promise<void> {
  await ensureLive(env);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('UPDATE edu_live SET ended_at = expires_at WHERE ended_at IS NULL AND expires_at < ?').bind(now - 3600_000),
    env.DB.prepare('DELETE FROM edu_live WHERE id IN (SELECT id FROM edu_live WHERE created_at < ? LIMIT 5000)').bind(now - 365 * 864e5),
  ]);
}

export async function purgeLive(env: Env, uid: string): Promise<void> {
  if (!env.LIVE_ROOM) return;
  await ensureLive(env);
  const r = await env.DB.prepare('SELECT code FROM edu_live WHERE uid = ? AND ended_at IS NULL AND expires_at > ?').bind(uid, Date.now()).all<Row>();
  for (const x of r.results || []) await akhiriRoom(env, String(x.code));
  await env.DB.prepare('DELETE FROM edu_live WHERE uid = ?').bind(uid).run();
}

export async function liveCosts(env: Env, since: number): Promise<Row> {
  await ensureLive(env);
  const r = await env.DB.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(peak),0) AS murid, COALESCE(SUM(responses),0) AS resp FROM edu_live WHERE created_at >= ?').bind(since).first<Row>();
  const s = await env.DB.prepare('SELECT stats FROM edu_live WHERE created_at >= ? AND stats IS NOT NULL ORDER BY created_at DESC LIMIT 2000').bind(since).all<Row>();
  let gbs = 0, req = 0;
  for (const x of s.results || []) { try { const b = biayaSesi(JSON.parse(String(x.stats))); gbs += b.gbs; req += b.req; } catch { } }
  return { sesi: Number(r?.n) || 0, murid: Number(r?.murid) || 0, respons: Number(r?.resp) || 0, gbs: +gbs.toFixed(1), req };
}
