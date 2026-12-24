import type { Row } from './api';

export type Draf = { v: Row; versi: string; at: number };
const AWALAN = 'adm.draf.', UMUR = 30 * 864e5;
let kotor = false, adaDraf = false;

export const kunciDraf = (ent: string, id: string | null) => AWALAN + ent + '.' + (id || 'baru');
export const setKotor = (x: boolean, draf = false) => { kotor = x; adaDraf = draf; };

export function bolehPergi(): boolean {
  if (!kotor) return true;
  if (!confirm('Perubahan di formulir ini belum disimpan. ' + (adaDraf ? 'Drafnya disimpan di peramban ini dan dapat dipulihkan nanti. ' : '') + 'Tetap keluar?')) return false;
  kotor = false;
  return true;
}

export function bacaDraf(kunci: string): Draf | null {
  try {
    const d = JSON.parse(localStorage.getItem(kunci) || 'null') as Draf | null;
    if (!d || typeof d !== 'object' || !d.v || typeof d.v !== 'object') return null;
    if (Date.now() - Number(d.at) > UMUR) { localStorage.removeItem(kunci); return null; }
    return { v: d.v, versi: String(d.versi || ''), at: Number(d.at) };
  } catch { return null; }
}

export function tulisDraf(kunci: string, v: Row, versi: string): boolean {
  try { localStorage.setItem(kunci, JSON.stringify({ v, versi, at: Date.now() })); return true; } catch { return false; }
}

export const hapusDraf = (kunci: string) => { try { localStorage.removeItem(kunci); } catch { return; } };
