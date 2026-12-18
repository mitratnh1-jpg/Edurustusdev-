import type { SupabaseClient } from '@supabase/supabase-js';

export type Jadwal = { id: string; classId: string | null; hari: number; mulai: string; selesai: string; kelas: string; mapel: string; ruang: string; catatan: string };
export type JadwalDraft = Omit<Jadwal, 'id'> & { baris: number; catatanBaca: string[] };
export type KelasRef = { id: string; nama: string; mapel?: string };
export type JamRef = { label: string; start: string; end: string };
export type HasilBaca = { rows: JadwalDraft[]; lewat: { baris: number; teks: string; alasan: string }[] };

export const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
export const MAKS_JADWAL = 100;
const TABEL = 'teaching_schedules';
const KOLOM = 'id,class_id,hari,jam_mulai,jam_selesai,kelas,mapel,ruang,catatan';

export const normal = (s: string) => (s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const hariDari = (d = new Date()) => ((d.getDay() + 6) % 7) + 1;
export const menit = (hhmm: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
export const jamTitik = (hhmm: string) => (hhmm || '').slice(0, 5).replace(':', '.');
export const rentang = (j: Pick<Jadwal, 'mulai' | 'selesai'>) => `${jamTitik(j.mulai)} - ${jamTitik(j.selesai)}`;

function jam(h: string | number, m: string | number): string {
  const hh = Number(h), mm = Number(m);
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

export function urut(list: Jadwal[]): Jadwal[] {
  return [...list].sort((a, b) => a.hari - b.hari || menit(a.mulai) - menit(b.mulai) || a.kelas.localeCompare(b.kelas, 'id'));
}

export const jadwalHari = (list: Jadwal[], hari = hariDari()) => urut(list.filter(j => j.hari === hari));

export type Status = 'selesai' | 'berlangsung' | 'nanti';
export function status(j: Pick<Jadwal, 'mulai' | 'selesai'>, now = new Date()): Status {
  const t = now.getHours() * 60 + now.getMinutes();
  return t >= menit(j.selesai) ? 'selesai' : t >= menit(j.mulai) ? 'berlangsung' : 'nanti';
}

export function berikutnya(list: Jadwal[], now = new Date()): Jadwal | null {
  const hari = jadwalHari(list, hariDari(now));
  return hari.find(j => status(j, now) === 'berlangsung') || hari.find(j => status(j, now) === 'nanti') || null;
}

export function cocokKelas(teks: string, kelas: KelasRef[]): KelasRef | null {
  const n = normal(teks);
  if (!n) return null;
  return kelas.find(k => normal(k.nama) === n) || kelas.find(k => normal(k.nama).replace(/ /g, '') === n.replace(/ /g, '')) || null;
}

export function untukKelas(list: Jadwal[], kelas: KelasRef): Jadwal[] {
  const n = normal(kelas.nama).replace(/ /g, '');
  return list.filter(j => j.classId ? j.classId === kelas.id : !!n && normal(j.kelas).replace(/ /g, '') === n);
}

export function jamTeks(j: Pick<Jadwal, 'mulai' | 'selesai'>, presets: JamRef[] = []): string {
  const a = presets.findIndex(p => p.start === j.mulai), b = presets.findIndex(p => p.end === j.selesai);
  const waktu = rentang(j) + ' WIB';
  if (a < 0 || b < a) return waktu;
  const la = presets[a].label.trim(), lb = presets[b].label.trim();
  if (!la) return waktu;
  return a === b ? `${la} (${waktu})` : `${la} s.d. ${lb} (${waktu})`;
}

const NAMA_HARI: [RegExp, number][] = [
  [/^sen(in)?$/, 1], [/^sel(asa)?$/, 2], [/^rab(u)?$/, 3], [/^kam(is)?$/, 4],
  [/^jum(at|'at|’at)?$/, 5], [/^sab(tu)?$/, 6], [/^ming(gu)?$|^ahad$/, 7], [/^monday$/, 1], [/^tuesday$/, 2], [/^wednesday$/, 3], [/^thursday$/, 4], [/^friday$/, 5], [/^saturday$/, 6], [/^sunday$/, 7],
];
export function bacaHari(t: string): number {
  const w = (t || '').toLowerCase().trim().replace(/[.,:;]+$/, '');
  for (const [r, n] of NAMA_HARI) if (r.test(w)) return n;
  return 0;
}

const RE_JAM = /(\d{1,2})[.:](\d{2})\s*(?:-|–|—|~|s\.?\s?d\.?|sampai|hingga|to)\s*(\d{1,2})[.:](\d{2})/i;
const RE_JP = /\b(?:jam(?:\s*ke)?|jp|jam pelajaran)\s*[-.:]?\s*(\d{1,2})(?:\s*(?:-|–|—|s\.?\s?d\.?|sampai|hingga|,)\s*(\d{1,2}))?/i;
const RE_KELAS = /(?:^|[\s,;|/])(?:kelas\s+)?((?:XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)(?:[\s.-]+[A-Z]{1,5}(?:[\s.-]*\d{1,2})?|[\s.-]+\d{1,2})?|(?:1[0-2]|[1-9])(?:[\s.-]*[A-Z]{1,5}(?:[\s.-]*\d{1,2})?)?)(?=$|[\s,;|/])/;
const RE_RUANG = /(?:^|[\s,;|])((?:r\.|ruang(?:an)?|lab(?:oratorium)?)\s*[A-Za-z0-9.-]{0,20})(?=$|[\s,;|])/i;

type Kolom = { hari: number; jam: number; mulai: number; selesai: number; kelas: number; mapel: number; ruang: number; catatan: number };
function kepala(sel: string[]): Kolom | null {
  const n = sel.map(s => normal(s));
  const cari = (...k: string[]) => n.findIndex(x => k.some(y => x === y || x.startsWith(y + ' ')));
  const c: Kolom = { hari: cari('hari'), jam: cari('jam', 'waktu', 'jam pelajaran'), mulai: cari('mulai', 'jam mulai'), selesai: cari('selesai', 'jam selesai', 'akhir'), kelas: cari('kelas', 'rombel', 'rombongan belajar'), mapel: cari('mapel', 'mata pelajaran', 'pelajaran'), ruang: cari('ruang', 'ruangan', 'lokasi'), catatan: cari('catatan', 'keterangan', 'ket') };
  return c.hari >= 0 && (c.jam >= 0 || c.mulai >= 0) ? c : null;
}

function waktu(t: string, presets: JamRef[]): { mulai: string; selesai: string; sisa: string; pesan?: string } | null {
  const m = RE_JAM.exec(t);
  if (m) return { mulai: jam(m[1], m[2]), selesai: jam(m[3], m[4]), sisa: t.replace(m[0], ' ') };
  const p = RE_JP.exec(t);
  if (p) {
    const a = Number(p[1]), b = Number(p[2] || p[1]);
    if (!presets.length) return { mulai: '', selesai: '', sisa: t.replace(p[0], ' '), pesan: 'Jam pelajaran ke-' + a + ' belum diatur di preset jam.' };
    const pa = presets[a - 1], pb = presets[b - 1];
    if (!pa || !pb || b < a) return { mulai: '', selesai: '', sisa: t.replace(p[0], ' '), pesan: 'Preset jam ke-' + a + (b !== a ? ' s.d. ' + b : '') + ' tidak ada.' };
    return { mulai: pa.start, selesai: pb.end, sisa: t.replace(p[0], ' ') };
  }
  return null;
}

function rapikan(s: string) { return s.replace(/[\t|;]+/g, ' ').replace(/\s*,\s*/g, ' ').replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:.]+|[\s\-–—:,.]+$/g, '').trim(); }

function pisahKelas(t: string, kelas: KelasRef[]): { kelas: string; ref: KelasRef | null; sisa: string } {
  const n = ' ' + normal(t) + ' ';
  let best: KelasRef | null = null;
  for (const k of kelas) { const kn = normal(k.nama); if (kn && n.includes(' ' + kn + ' ') && (!best || kn.length > normal(best.nama).length)) best = k; }
  if (best) {
    const parts = normal(best.nama).split(' ').map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const re = new RegExp('(?:kelas\\s+)?' + parts.join('[\\s.-]*'), 'i');
    return { kelas: best.nama, ref: best, sisa: t.replace(re, ' ') };
  }
  const m = RE_KELAS.exec(t);
  if (m) return { kelas: m[1].replace(/\s{2,}/g, ' ').trim(), ref: cocokKelas(m[1], kelas), sisa: t.replace(m[0], ' ') };
  return { kelas: '', ref: null, sisa: t };
}

export function bacaJadwal(teks: string, opsi: { kelas?: KelasRef[]; presets?: JamRef[]; mapelBawaan?: string } = {}): HasilBaca {
  const kelas = opsi.kelas || [], presets = opsi.presets || [];
  const rows: JadwalDraft[] = [], lewat: HasilBaca['lewat'] = [];
  const lines = String(teks || '').replace(/\r\n?/g, '\n').split('\n').slice(0, 400);
  let hari = 0, kol: Kolom | null = null;
  lines.forEach((raw, i) => {
    const baris = i + 1, line = raw.replace(/\u00a0/g, ' ').trim();
    if (!line) return;
    const sel = raw.includes('\t') ? raw.split('\t').map(s => s.trim()) : line.split(/\s*[;|]\s*/);
    const k = kepala(sel);
    if (k) { kol = k; return; }
    let t = line, h = 0, mulai = '', selesai = '', kls = '', ref: KelasRef | null = null, mapel = '', ruang = '', cat = '';
    const catatanBaca: string[] = [];
    if (kol && sel.length > 1) {
      const c: Kolom = kol, ambil = (x: number) => (x >= 0 ? sel[x] || '' : '');
      h = bacaHari(ambil(c.hari)) || (ambil(c.hari) ? 0 : hari);
      if (c.jam >= 0) { const w = waktu(ambil(c.jam), presets); if (w) { mulai = w.mulai; selesai = w.selesai; if (w.pesan) catatanBaca.push(w.pesan); } }
      if (!mulai && c.mulai >= 0) { const a = /(\d{1,2})[.:](\d{2})/.exec(ambil(c.mulai)), b = /(\d{1,2})[.:](\d{2})/.exec(ambil(c.selesai)); if (a && b) { mulai = jam(a[1], a[2]); selesai = jam(b[1], b[2]); } }
      kls = ambil(c.kelas).trim(); ref = cocokKelas(kls, kelas);
      mapel = ambil(c.mapel).trim(); ruang = ambil(c.ruang).trim(); cat = ambil(c.catatan).trim();
      if (!h && !mulai && !kls && !mapel) return;
      if (h) hari = h; else h = hari;
    } else {
      const words = t.split(/[\s,;|\t]+/).filter(Boolean);
      const d0 = bacaHari(words[0] || '');
      if (d0) { hari = d0; t = t.slice(t.toLowerCase().indexOf(words[0].toLowerCase()) + words[0].length); }
      const w = waktu(t, presets);
      if (!w) {
        if (d0 && !rapikan(t)) return;
        lewat.push({ baris, teks: line.slice(0, 120), alasan: 'Jam tidak terbaca. Tulis seperti 07.00 - 08.20 atau Jam ke-1-2.' });
        return;
      }
      mulai = w.mulai; selesai = w.selesai; if (w.pesan) catatanBaca.push(w.pesan);
      t = w.sisa;
      const r = RE_RUANG.exec(t);
      if (r) { ruang = r[1].trim(); t = t.replace(r[0], ' '); }
      const pk = pisahKelas(t, kelas);
      kls = pk.kelas; ref = pk.ref; t = pk.sisa;
      mapel = rapikan(t);
      h = hari;
    }
    if (!h) { lewat.push({ baris, teks: line.slice(0, 120), alasan: 'Hari belum ditulis. Awali dengan nama hari, misalnya Senin.' }); return; }
    if (ref) kls = ref.nama;
    if (!mapel) mapel = ref?.mapel || opsi.mapelBawaan || '';
    if (!kls) catatanBaca.push('Kelas belum terbaca.');
    else if (kelas.length && !ref) catatanBaca.push('Kelas belum ada di Hadir.');
    if (mulai && selesai && menit(selesai) <= menit(mulai)) { catatanBaca.push('Jam selesai harus setelah jam mulai.'); }
    rows.push({ baris, classId: ref?.id || null, hari: h, mulai, selesai, kelas: kls.slice(0, 60), mapel: mapel.slice(0, 120), ruang: ruang.slice(0, 60), catatan: cat.slice(0, 200), catatanBaca });
  });
  const seen = new Set<string>();
  const unik = rows.filter(r => { const key = [r.hari, r.mulai, normal(r.kelas)].join('|'); if (seen.has(key)) return false; seen.add(key); return true; });
  return { rows: unik, lewat };
}

export const sahJadwal = (j: Pick<Jadwal, 'hari' | 'mulai' | 'selesai'>) => j.hari >= 1 && j.hari <= 7 && !!jam(j.mulai.slice(0, 2), j.mulai.slice(3, 5)) && !!jam(j.selesai.slice(0, 2), j.selesai.slice(3, 5)) && menit(j.selesai) > menit(j.mulai);

type Baris = { id: string; class_id: string | null; hari: number; jam_mulai: string; jam_selesai: string; kelas: string | null; mapel: string | null; ruang: string | null; catatan: string | null };
export const dariBaris = (r: Baris): Jadwal => ({ id: r.id, classId: r.class_id || null, hari: Number(r.hari), mulai: String(r.jam_mulai || '').slice(0, 5), selesai: String(r.jam_selesai || '').slice(0, 5), kelas: r.kelas || '', mapel: r.mapel || '', ruang: r.ruang || '', catatan: r.catatan || '' });
const keBaris = (j: Omit<Jadwal, 'id'> & { id?: string }) => ({ ...(j.id ? { id: j.id } : {}), class_id: j.classId || null, hari: j.hari, jam_mulai: j.mulai, jam_selesai: j.selesai, kelas: j.kelas.trim().slice(0, 60), mapel: j.mapel.trim().slice(0, 120), ruang: j.ruang.trim().slice(0, 60), catatan: j.catatan.trim().slice(0, 200) });

function gagal(e: { message?: string; code?: string } | null, teks: string): never {
  if (e?.code === 'P0001' && e.message) throw new Error(e.message);
  if (e?.code === '42P01' || /teaching_schedules/.test(e?.message || '')) throw new Error('Fitur jadwal belum aktif di database cloud.');
  throw new Error(teks);
}

export async function muatJadwal(sb: SupabaseClient): Promise<Jadwal[]> {
  const { data, error } = await sb.from(TABEL).select(KOLOM).order('hari').order('jam_mulai').limit(MAKS_JADWAL);
  if (error) gagal(error, 'Jadwal mengajar belum bisa dimuat.');
  return urut((data || []).map(r => dariBaris(r as Baris)));
}

export async function simpanJadwal(sb: SupabaseClient, j: Omit<Jadwal, 'id'> & { id?: string }): Promise<Jadwal> {
  const row = keBaris(j);
  const q = j.id ? sb.from(TABEL).update(row).eq('id', j.id) : sb.from(TABEL).insert(row);
  const { data, error } = await q.select(KOLOM).single();
  if (error || !data) gagal(error, 'Jadwal belum tersimpan.');
  return dariBaris(data as Baris);
}

export async function tambahJadwal(sb: SupabaseClient, list: Omit<Jadwal, 'id'>[]): Promise<Jadwal[]> {
  if (!list.length) return [];
  const { data, error } = await sb.from(TABEL).insert(list.map(keBaris)).select(KOLOM);
  if (error) gagal(error, 'Jadwal belum tersimpan.');
  return (data || []).map(r => dariBaris(r as Baris));
}

export async function hapusJadwal(sb: SupabaseClient, ids: string[]): Promise<void> {
  if (!ids.length) return;
  const { error } = await sb.from(TABEL).delete().in('id', ids);
  if (error) gagal(error, 'Jadwal belum terhapus.');
}

export function hariIso(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? hariDari(new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))) : 0;
}

export function saranUntuk(list: Jadwal[], kelas: KelasRef, tanggalIso: string, presets: JamRef[] = [], now = new Date()): { jadwal: Jadwal; mapel: string; jam: string } | null {
  const h = hariIso(tanggalIso);
  if (!h) return null;
  const hari = urut(untukKelas(list, kelas).filter(j => j.hari === h));
  if (!hari.length) return null;
  const isToday = h === hariDari(now) && tanggalIso === [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
  const j = (isToday && (hari.find(x => status(x, now) === 'berlangsung') || hari.find(x => status(x, now) === 'nanti'))) || hari[0];
  return { jadwal: j, mapel: j.mapel || kelas.mapel || '', jam: jamTeks(j, presets) };
}
