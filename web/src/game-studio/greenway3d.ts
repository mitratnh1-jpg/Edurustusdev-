import type { LinkResult } from './api';
import { ringkasAturan, type AturanGuru } from './aturanGuru';
import { bukaData, kemasData, rapikanKirim, type HasilMurid, type KirimGame } from './kirimNilai';
import { rapikanRemedial } from './remedial';
import type { GameGenre, Mission, SoalBantu } from './types';

export const KUNCI_GREENWAY = 'edu.greenway.kuis';
export const KUNCI_TUGAS_GREENWAY = 'edu.greenway.tugas';
export const KUNCI_KIRIM_GREENWAY = 'edu.greenway.kirim';
export const KUNCI_HASIL_GREENWAY = 'edu.greenway.hasil';
export const HASH_EKSPEDISI = '#ekspedisi';
export const JUDUL_EKSPEDISI = 'Ekspedisi Nusantara';
export const MAKS_SOAL_GREENWAY = 40;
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

export function bukaGreenway(judul: string, missions: Mission[], aturan?: Partial<AturanGuru>): boolean {
  const soal = soalGreenway(missions);
  if (soal.length === 0) return false;
  try {
    localStorage.setItem(KUNCI_GREENWAY, JSON.stringify({ judul: judul.slice(0, 80), soal, aturan: ringkasAturan(aturan) || {}, at: Date.now() }));
  } catch {
    return false;
  }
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
}

export interface MulaiTugasGreenway {
  linkToken: string;
  sessionToken: string;
  title: string;
  nama: string;
  kelas: string;
  missions: { id: string; prompt: string; title: string; options: string[] }[];
  answeredIds: string[];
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

const POLA_KEMBALI = /^#ekspedisi=(z\.)?[A-Za-z0-9_-]{1,2000}$/;
const POIN_TEPAT = 10;
const POIN_DIBANTU = 5;
const MAKS_JAWABAN = 1000;
const JUMLAH_BAB = 8;

const bulat = (v: unknown, maks: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(maks, Math.max(0, n)) : 0;
};

export async function buatTautanEkspedisi(kirim: KirimGame): Promise<string> {
  return `${window.location.origin}/tools/game-studio/${HASH_EKSPEDISI}=${await kemasData({ v: 1, c: kirim })}`;
}

export function bacaTautanEkspedisi(hash: string): KirimGame | null {
  if (hash === HASH_EKSPEDISI) return rapikanKirim(null);
  if (!POLA_KEMBALI.test(hash)) return null;
  const d = bukaData(hash.slice(HASH_EKSPEDISI.length + 1)) as { v?: unknown; c?: unknown } | null;
  return d && d.v === 1 && d.c && typeof d.c === 'object' ? rapikanKirim(d.c as Partial<KirimGame>) : null;
}

export function pemainEkspedisi(): { nama: string; kelas: string } {
  try {
    const d = JSON.parse(sessionStorage.getItem(KUNCI_KIRIM_GREENWAY) || 'null') as { nama?: unknown; kelas?: unknown } | null;
    return { nama: String(d?.nama ?? '').slice(0, 60), kelas: String(d?.kelas ?? '').slice(0, 30) };
  } catch {
    return { nama: '', kelas: '' };
  }
}

export function mainEkspedisi(hash: string, nama: string, kelas: string): boolean {
  try {
    sessionStorage.removeItem(KUNCI_TUGAS_GREENWAY);
    sessionStorage.setItem(KUNCI_KIRIM_GREENWAY, JSON.stringify({ nama: nama.slice(0, 60), kelas: kelas.slice(0, 30), kembali: `/tools/game-studio/${POLA_KEMBALI.test(hash) ? hash : HASH_EKSPEDISI}` }));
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
  return {
    skor: benar * POIN_TEPAT + salah * POIN_DIBANTU,
    skorMaks: soal * POIN_TEPAT,
    benar,
    salah,
    soal,
    detik: bulat(d?.detik, 86_400),
    percobaan: 0,
    catatan: `Sampai Bab ${Math.max(1, bulat(d?.bab, JUMLAH_BAB))} dari ${JUMLAH_BAB}. Soal yang dijawab setelah petunjuk dihitung salah pada percobaan pertama.`,
  };
}
