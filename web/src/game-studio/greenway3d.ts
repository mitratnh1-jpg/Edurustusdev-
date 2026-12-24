import type { LinkResult } from './api';
import { ringkasAturan, type AturanGuru } from './aturanGuru';
import { bukaData, clip, kemasData, rapikanKirim, rapikanMisi, type HasilMurid, type KirimGame } from './kirimNilai';
import { MISI_NUSANTARA, namaMisi, rapikanMisiNusantara, type IdMisi } from './misiNusantara';
import { rapikanRemedial } from './remedial';
import type { GameGenre, GameRecord, Mission, SoalBantu } from './types';

export const KUNCI_GREENWAY = 'edu.greenway.kuis';
export const KUNCI_TUGAS_GREENWAY = 'edu.greenway.tugas';
export const KUNCI_KIRIM_GREENWAY = 'edu.greenway.kirim';
export const KUNCI_HASIL_GREENWAY = 'edu.greenway.hasil';
export const HASH_EKSPEDISI = '#ekspedisi';
export const JUDUL_EKSPEDISI = 'Ekspedisi Nusantara';
export const PETUNJUK_EKSPEDISI = 'Selesaikan delapan bab Ekspedisi Nusantara dan jawab soal di sepanjang jalan.';
export const MAKS_SOAL_GREENWAY = 40;
export const MAKS_SOAL_TAUTAN = 20;
export const POLA_TUGAS = /^#tugas=([a-z0-9]{32})(&versi=3d)?$/;

export const genreGreenway = (genre: GameGenre | string) => genre === 'kart-racing' || genre === 'quiz-racing';

export interface SoalGreenway {
  tanya: string;
  pilihan: string[];
  benar: number;
  penjelasan: string;
  konsep?: string;
  prasyarat?: SoalBantuGreenway;
  penguatan?: SoalBantuGreenway;
}

export interface KuisGreenway {
  judul: string;
  missions: Mission[];
  aturan?: Partial<AturanGuru>;
}

export interface SoalBantuGreenway {
  tanya: string;
  pilihan: string[];
  benar: number;
}

const bantuGreenway = (s: SoalBantu): SoalBantuGreenway => ({ tanya: s.prompt, pilihan: s.options, benar: s.correctIndex });

export function bantuanGreenway(mentah: unknown): Pick<SoalGreenway, 'konsep' | 'prasyarat' | 'penguatan'> {
  const r = rapikanRemedial(mentah);
  return {
    ...(r.penjelasan ? { konsep: r.penjelasan } : {}),
    ...(r.prasyarat ? { prasyarat: bantuGreenway(r.prasyarat) } : {}),
    ...(r.penguatan ? { penguatan: bantuGreenway(r.penguatan) } : {}),
  };
}

export function soalGreenway(missions: Mission[]): SoalGreenway[] {
  return missions
    .filter(m => Array.isArray(m.options) && m.options.length >= 2 && typeof m.correctIndex === 'number' && m.correctIndex >= 0 && m.correctIndex < Math.min(4, m.options.length))
    .slice(0, MAKS_SOAL_GREENWAY)
    .map(m => ({
      tanya: (m.prompt || m.title || '').slice(0, 300),
      pilihan: m.options.slice(0, 4).map(o => String(o).slice(0, 120)),
      benar: m.correctIndex as number,
      penjelasan: (m.explanation || '').slice(0, 300),
      ...bantuanGreenway(m),
    }));
}

export function pasangSoalGreenway(kuis: KuisGreenway | null): boolean {
  const soal = kuis ? soalGreenway(kuis.missions) : [];
  try {
    if (kuis && soal.length) localStorage.setItem(KUNCI_GREENWAY, JSON.stringify({ judul: kuis.judul.slice(0, 80), soal, aturan: ringkasAturan(kuis.aturan) || {}, at: Date.now() }));
    else localStorage.removeItem(KUNCI_GREENWAY);
  } catch {
    return false;
  }
  return true;
}

export function bukaGreenway(judul: string, missions: Mission[], aturan?: Partial<AturanGuru>): boolean {
  if (soalGreenway(missions).length === 0 || !pasangSoalGreenway({ judul, missions, aturan })) return false;
  window.open('/game/greenway-3d/', '_blank', 'noopener');
  return true;
}

interface TugasGreenway {
  judul: string;
  nama: string;
  kelas: string;
  token: string;
  kembali: string;
  soal: { id: string; tanya: string; pilihan: string[] }[];
  aturan: Partial<AturanGuru>;
  dijawab: Record<string, { benar?: number; penjelasan?: string }>;
  hasil: LinkResult | null;
  misi: IdMisi[];
}

export interface MulaiTugasGreenway {
  linkToken: string;
  sessionToken: string;
  title: string;
  nama: string;
  kelas: string;
  missions: { id: string; prompt: string; title: string; options: string[] }[];
  answeredIds: string[];
  misi?: IdMisi[];
  aturan?: Partial<AturanGuru>;
}

const alamatTugas = (linkToken: string) => `/tools/game-studio/#tugas=${linkToken}&versi=3d`;

function catatanTugas(linkToken: string): TugasGreenway | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(KUNCI_TUGAS_GREENWAY) || 'null') as TugasGreenway | null;
    return d && d.kembali === alamatTugas(linkToken) ? d : null;
  } catch {
    return null;
  }
}

export function mulaiTugasGreenway(t: MulaiTugasGreenway): boolean {
  const lama = catatanTugas(t.linkToken)?.dijawab || {};
  const isi: TugasGreenway = {
    judul: t.title.slice(0, 80),
    nama: t.nama,
    kelas: t.kelas,
    token: t.sessionToken,
    kembali: alamatTugas(t.linkToken),
    soal: t.missions.slice(0, MAKS_SOAL_GREENWAY).map(m => ({
      id: m.id,
      tanya: (m.prompt || m.title || '').slice(0, 320),
      pilihan: m.options.slice(0, 4).map(o => String(o).slice(0, 120)),
    })),
    aturan: ringkasAturan(t.aturan) || {},
    dijawab: Object.fromEntries(t.answeredIds.map(id => [id, lama[id] || {}])),
    hasil: null,
    misi: rapikanMisiNusantara(t.misi),
  };
  try {
    sessionStorage.removeItem(KUNCI_KIRIM_GREENWAY);
    sessionStorage.setItem(KUNCI_TUGAS_GREENWAY, JSON.stringify(isi));
  } catch {
    return false;
  }
  window.location.assign('/game/greenway-3d/');
  return true;
}

export function riwayatTugasGreenway(linkToken: string): { nama: string; kelas: string; hasil: LinkResult | null } {
  const d = catatanTugas(linkToken);
  return { nama: String(d?.nama || ''), kelas: String(d?.kelas || ''), hasil: d?.hasil || null };
}

const POLA_TAUTAN = /^#ekspedisi=(z\.)?[A-Za-z0-9_-]{1,60000}$/;
const HALAMAN_STUDIO = '/tools/game-studio/';
const POIN_TEPAT = 10;
const POIN_DIBANTU = 5;
const MAKS_JAWABAN = 1000;

const bulat = (v: unknown, maks: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(maks, Math.max(0, n)) : 0;
};

const hashEkspedisi = async (kirim: KirimGame, k?: unknown, misi: IdMisi[] = []) => `${HASH_EKSPEDISI}=${await kemasData({ v: 1, c: kirim, ...(misi.length ? { l: misi } : {}), ...(k ? { k } : {}) })}`;

export async function buatTautanEkspedisi(kirim: KirimGame, game?: GameRecord, misi: IdMisi[] = []): Promise<string> {
  const aturan = ringkasAturan(game?.config.aturan);
  const kuis = game && {
    t: game.title,
    ...(aturan ? { at: aturan } : {}),
    m: game.config.missions.slice(0, MAKS_SOAL_TAUTAN).map(m => ({
      ...(m.kind === 'tf' ? { kind: 'tf' } : { options: m.options }),
      prompt: m.prompt,
      correctIndex: m.correctIndex ?? 0,
      explanation: m.explanation || '',
      ...rapikanRemedial(m),
    })),
  };
  return `${window.location.origin}${HALAMAN_STUDIO}${await hashEkspedisi(kirim, kuis, misi)}`;
}

export interface TautanEkspedisi {
  kirim: KirimGame;
  kuis: KuisGreenway | null;
  misi?: IdMisi[];
}

function rapikanKuis(raw: unknown): KuisGreenway | null {
  if (!raw || typeof raw !== 'object') return null;
  const k = raw as { t?: unknown; m?: unknown; at?: unknown };
  const missions = (Array.isArray(k.m) ? k.m : []).slice(0, MAKS_SOAL_TAUTAN).map(rapikanMisi).filter((m): m is Mission => Boolean(m));
  if (!missions.length) return null;
  return { judul: clip(k.t, 80) || 'Soal guru', missions, aturan: ringkasAturan(k.at) };
}

export function bacaTautanEkspedisi(hash: string): TautanEkspedisi | null {
  if (hash === HASH_EKSPEDISI) return { kirim: rapikanKirim(null), kuis: null };
  if (!POLA_TAUTAN.test(hash)) return null;
  const d = bukaData(hash.slice(HASH_EKSPEDISI.length + 1)) as { v?: unknown; c?: unknown; k?: unknown; l?: unknown } | null;
  if (!d || d.v !== 1 || !d.c || typeof d.c !== 'object') return null;
  const kuis = rapikanKuis(d.k);
  const misi = rapikanMisiNusantara(d.l);
  return d.k !== undefined && !kuis ? null : { kirim: rapikanKirim(d.c as Partial<KirimGame>), kuis, ...(misi.length ? { misi } : {}) };
}

function catatanMurid(): Record<string, unknown> {
  try {
    const d = JSON.parse(sessionStorage.getItem(KUNCI_KIRIM_GREENWAY) || 'null') as unknown;
    return d && typeof d === 'object' ? d as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function hashLengkap(hash: string): string {
  const d = catatanMurid();
  return d.kembali === `${HALAMAN_STUDIO}${hash}` && POLA_TAUTAN.test(String(d.penuh)) ? String(d.penuh) : hash;
}

export function pemainEkspedisi(): { nama: string; kelas: string } {
  const d = catatanMurid();
  return { nama: String(d.nama ?? '').slice(0, 60), kelas: String(d.kelas ?? '').slice(0, 30) };
}

export async function mainEkspedisi(hash: string, nama: string, kelas: string): Promise<boolean> {
  const isi = bacaTautanEkspedisi(hash);
  if (!isi) return false;
  const kembali = isi.kuis ? await hashEkspedisi(isi.kirim, 1, isi.misi) : hash;
  if (!pasangSoalGreenway(isi.kuis)) return false;
  try {
    sessionStorage.removeItem(KUNCI_TUGAS_GREENWAY);
    sessionStorage.setItem(KUNCI_KIRIM_GREENWAY, JSON.stringify({ nama: nama.slice(0, 60), kelas: kelas.slice(0, 30), kembali: `${HALAMAN_STUDIO}${kembali}`, penuh: hash, misi: isi.misi || [] }));
  } catch {
    return false;
  }
  window.location.assign('/game/greenway-3d/');
  return true;
}

export function hasilEkspedisi(): Omit<HasilMurid, 'nama' | 'kelas'> | null {
  let d: Record<string, unknown> | null = null;
  try {
    d = JSON.parse(sessionStorage.getItem(KUNCI_HASIL_GREENWAY) || 'null') as Record<string, unknown> | null;
  } catch {
    d = null;
  }
  const benar = bulat(d?.tepat, MAKS_JAWABAN);
  const salah = bulat(d?.dibantu, MAKS_JAWABAN);
  const soal = benar + salah;
  if (!soal) return null;
  const misi = rapikanMisiNusantara(catatanMurid().misi);
  return {
    skor: benar * POIN_TEPAT + salah * POIN_DIBANTU,
    skorMaks: soal * POIN_TEPAT,
    benar,
    salah,
    soal,
    detik: bulat(d?.detik, 86_400),
    percobaan: 0,
    catatan: `${misi.length ? `Misi: ${namaMisi(misi)}` : `Sampai Bab ${Math.max(1, bulat(d?.bab, MISI_NUSANTARA.length))} dari ${MISI_NUSANTARA.length}`}. Soal yang dijawab setelah petunjuk dihitung salah pada percobaan pertama.`,
  };
}
