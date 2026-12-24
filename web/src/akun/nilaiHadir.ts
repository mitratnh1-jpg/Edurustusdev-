import type { SupabaseClient } from '@supabase/supabase-js';

export type Link = { kind: string; ref: string; collector: string; title: string; class_id: string; class_name: string; kolom: string; auto: number; synced_at: string };
export type Kelas = { id: string; nama: string; formatif: number; tp: Record<string, string> };
export type Murid = { id: string; nama: string; no: number };
export type Kiriman = { id: string; kind: string; quiz_id: string; title: string; name: string; cls: string; num: string; created_at: string; result: Record<string, any> | null; kembar?: boolean };
export type Nilai = { id: string; student_id: string; formatif: (number | null)[]; sts: number | null; sas: number | null };
export type Api = <T>(path: string, init?: RequestInit) => Promise<T>;

export const norm = (s: string) => (s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

export const skor = (r: Kiriman): number | null => {
  const v = r.result?.score;
  if (v === '' || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n * 100) / 100)) : null;
};

export function kolomList(k: Kelas): { v: string; t: string }[] {
  const out: { v: string; t: string }[] = [];
  for (let i = 0; i < Math.max(1, Math.min(15, k.formatif || 5)); i++) { const tp = k.tp[String(i + 1)]; out.push({ v: 'f' + i, t: `Formatif ${i + 1}${tp ? ' · ' + tp : ''}` }); }
  out.push({ v: 'sts', t: 'Sumatif tengah semester (STS)' }, { v: 'sas', t: 'Sumatif akhir semester (SAS)' });
  return out;
}

export async function kelasHadir(sb: SupabaseClient): Promise<Kelas[]> {
  const { data, error } = await sb.from('classes').select('id,nama_kelas,formatif_count,tp_titles').order('nama_kelas');
  if (error) throw new Error('Data kelas Hadir belum bisa dibuka.');
  return (data || []).map(r => ({ id: r.id, nama: r.nama_kelas || '', formatif: Number(r.formatif_count) || 5, tp: (r.tp_titles as Record<string, string>) || {} }));
}

export async function muridHadir(sb: SupabaseClient, classId: string): Promise<Murid[]> {
  const { data, error } = await sb.from('students').select('id,nama,no_urut').eq('class_id', classId).order('no_urut');
  if (error) throw new Error('Daftar murid Hadir belum bisa dibuka.');
  return (data || []).map(r => ({ id: r.id, nama: r.nama || '', no: Number(r.no_urut) || 0 }));
}

export async function nilaiHadir(sb: SupabaseClient, classId: string): Promise<Nilai[]> {
  const { data, error } = await sb.from('grades').select('id,student_id,formatif,sts,sas').eq('class_id', classId);
  if (error) throw new Error('Nilai Hadir belum bisa dibuka.');
  return (data || []).map(r => ({ id: r.id, student_id: r.student_id, formatif: Array.isArray(r.formatif) ? r.formatif : [], sts: r.sts == null ? null : Number(r.sts), sas: r.sas == null ? null : Number(r.sas) }));
}

export function cocokkan(rows: Kiriman[], murid: Murid[], longgar = true): Record<string, string> {
  const out: Record<string, string> = {}, used = new Set<string>();
  const mm = murid.map(m => ({ id: m.id, n: norm(m.nama) }));
  for (const r of rows) {
    const n = norm(r.name); if (!n) continue;
    let hit = mm.find(m => m.n === n && !used.has(m.id));
    if (!hit && longgar && n.length >= 3) { const c = mm.filter(m => !used.has(m.id) && (m.n.startsWith(n + ' ') || n.startsWith(m.n + ' '))); if (c.length === 1) hit = c[0]; }
    if (hit) { out[r.id] = hit.id; used.add(hit.id); }
  }
  return out;
}

export const nilaiDi = (g: Nilai | undefined, kolom: string): number | null => !g ? null : kolom === 'sts' ? g.sts : kolom === 'sas' ? g.sas : g.formatif[Number(kolom.slice(1))] ?? null;

export function terapkan(nilai: Nilai[], pasang: [string, number][], kolom: string, timpa: boolean): Nilai[] {
  const by = new Map(nilai.map(g => [g.student_id, g])), out: Nilai[] = [];
  for (const [sid, v] of pasang) {
    const g = by.get(sid) || { id: crypto.randomUUID(), student_id: sid, formatif: [], sts: null, sas: null };
    if (!timpa && nilaiDi(g, kolom) != null) continue;
    if (nilaiDi(g, kolom) === v) continue;
    const n: Nilai = { ...g, formatif: [...g.formatif] };
    if (kolom === 'sts') n.sts = v; else if (kolom === 'sas') n.sas = v;
    else { const i = Number(kolom.slice(1)); while (n.formatif.length <= i) n.formatif.push(null); n.formatif[i] = v; }
    out.push(n);
  }
  return out;
}

export async function simpan(sb: SupabaseClient, uid: string, classId: string, rows: Nilai[]): Promise<void> {
  if (!rows.length) return;
  const t = new Date().toISOString();
  const { error } = await sb.from('grades').upsert(rows.map(g => ({ id: g.id, user_id: uid, class_id: classId, student_id: g.student_id, formatif: g.formatif, sts: g.sts, sas: g.sas, updated_at: t })), { onConflict: 'class_id,student_id' });
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'Nilai belum tersimpan di Hadir. Coba lagi.');
}

export type SesiGame = { player_name: string; class_name: string; status: string; score: number; max_score: number; started_at: string; finished_at: string | null };

export type KonversiXp = { min: number; target: number };

export const KONVERSI_AWAL: KonversiXp = { min: 1, target: 100 };

const KONV = 'edu.game.konversi.';

export function muatKonversi(linkId: string): KonversiXp {
  try {
    const j = JSON.parse(localStorage.getItem(KONV + linkId) || '{}') as Partial<KonversiXp>;
    return rapikanKonversi({ min: Number(j.min ?? KONVERSI_AWAL.min), target: Number(j.target ?? KONVERSI_AWAL.target) });
  } catch { return KONVERSI_AWAL; }
}

export function simpanKonversi(linkId: string, k: KonversiXp): void {
  try { localStorage.setItem(KONV + linkId, JSON.stringify(rapikanKonversi(k))); } catch { }
}

export function rapikanKonversi(k: KonversiXp): KonversiXp {
  const min = Math.round(Math.max(0, Math.min(90, Number.isFinite(k.min) ? k.min : 1)));
  const target = Math.round(Math.max(10, Math.min(100, Number.isFinite(k.target) ? k.target : 100)));
  return { min, target };
}

export function xpKeNilai(xp: number, maxXp: number, k: KonversiXp = KONVERSI_AWAL): number {
  const { min, target } = rapikanKonversi(k);
  const rasio = Math.max(0, Math.min(1, (Number(xp) / Number(maxXp)) / (target / 100)));
  return Math.max(Math.max(1, min), Math.min(100, Math.round(min + (100 - min) * rasio)));
}

export function kirimanGame(linkId: string, sesi: SesiGame[], k: KonversiXp = muatKonversi(linkId)): Kiriman[] {
  const best = new Map<string, Kiriman>();
  for (const s of sesi) {
    if (s.status !== 'completed' || !(Number(s.max_score) > 0)) continue;
    const nilai = xpKeNilai(Number(s.score), Number(s.max_score), k);
    const key = `${norm(s.player_name)}|${norm(s.class_name)}`;
    const cur = best.get(key);
    if (cur && (skor(cur) ?? 0) >= nilai) continue;
    best.set(key, { id: `${linkId}:${key}`, kind: 'game', quiz_id: linkId, title: '', name: s.player_name, cls: s.class_name, num: '', created_at: s.finished_at || s.started_at, result: { score: nilai, xp: Number(s.score), xp_max: Number(s.max_score) } });
  }
  return [...best.values()];
}

export async function laporanGame(sb: SupabaseClient, linkId: string): Promise<SesiGame[]> {
  const { data } = await sb.auth.getSession();
  const r = await fetch(`/api/game/links/${encodeURIComponent(linkId)}/report`, { headers: { Authorization: 'Bearer ' + (data.session?.access_token || '') } });
  if (!r.ok) throw new Error('Laporan game belum bisa dibuka.');
  const j = await r.json() as { sessions?: SesiGame[] };
  return Array.isArray(j.sessions) ? j.sessions : [];
}

const SYNC = 'edu.nilai.sync';

export async function sinkronOtomatis(sb: SupabaseClient, uid: string, api: Api, paksa = false): Promise<number> {
  try { if (!paksa && Date.now() - Number(localStorage.getItem(SYNC) || 0) < 5 * 60_000) return 0; localStorage.setItem(SYNC, String(Date.now())); } catch { }
  const { links } = await api<{ links: Link[] }>('links');
  let total = 0;
  for (const l of links.filter(x => x.auto)) {
    try {
      const results = l.kind === 'game'
        ? kirimanGame(l.ref, await laporanGame(sb, l.ref))
        : (await api<{ results: Kiriman[] }>(`collectors/${l.collector}/results?ref=${encodeURIComponent(l.ref)}`)).results;
      const rows = results.filter(r => r.kind === l.kind && !r.kembar && skor(r) != null && (l.kind === 'game' || !r.cls || norm(r.cls) === norm(l.class_name)));
      if (!rows.length) continue;
      const [murid, nilai] = await Promise.all([muridHadir(sb, l.class_id), nilaiHadir(sb, l.class_id)]);
      const m = cocokkan(rows, murid, false);
      const ubah = terapkan(nilai, rows.filter(r => m[r.id]).map(r => [m[r.id], skor(r) as number]), l.kolom, false);
      await simpan(sb, uid, l.class_id, ubah);
      total += ubah.length;
      await api('links', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...l, auto: true, synced_at: new Date().toISOString() }) });
    } catch { }
  }
  return total;
}
