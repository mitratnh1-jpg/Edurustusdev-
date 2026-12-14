/**
 * Jalur pengumpulan nilai tanpa server: WhatsApp grup, WhatsApp guru, dan email guru.
 * Aturan validasinya sama dengan Quiz Studio (QS.phone, QS.email, QS.group) agar perilakunya seragam.
 * Dipakai oleh HTML materi instan, form pengaturan asesmen, dan prompt AI manual.
 */
import type { QuizSettings } from '../types';
import { normalizeScriptUrl } from './appsScript';

export interface KirimOpsi {
  /** Nama guru penerima laporan (tampil di panel kirim). */
  namaGuru: string;
  /** Nomor WhatsApp guru, format internasional tanpa plus (628...). Kosong = jalur tidak dipakai. */
  wa: string;
  /** Tautan undangan grup WhatsApp (https://chat.whatsapp.com/KODE). Kosong = jalur tidak dipakai. */
  grup: string;
  /** Email guru. Kosong = jalur tidak dipakai. */
  email: string;
  /** URL aplikasi web Apps Script (/exec) penerima nilai ke Google Spreadsheet guru. Kosong = tidak dipakai. */
  skrip?: string;
}

export const KIRIM_KOSONG: KirimOpsi = { namaGuru: '', wa: '', grup: '', email: '' };

export function normWa(v?: string): string {
  const s = String(v || '').trim();
  if (!/^\+?[\d\s().-]+$/.test(s)) return '';
  let d = s.replace(/\D/g, '');
  if (d.charAt(0) === '0') d = '62' + d.slice(1);
  else if (s.charAt(0) !== '+' && d.indexOf('62') !== 0) return '';
  return /^[1-9]\d{8,14}$/.test(d) ? d : '';
}

export function normEmail(v?: string): string {
  const s = String(v || '').trim();
  return s.length <= 120 && /^[^\s@?&#,;]+@[^\s@?&#,;]+\.[^\s@?&#,;]+$/.test(s) ? s : '';
}

export function normGrup(v?: string): string {
  const m = /^https:\/\/chat\.whatsapp\.com\/([A-Za-z0-9]{10,40})\/?(\?[\w=&.-]*)?$/.exec(String(v || '').trim());
  return m ? 'https://chat.whatsapp.com/' + m[1] : '';
}

/** Hanya URL /exec yang bisa dipakai murid (/dev hanya untuk pemilik skrip). */
export function urlExec(v?: string): string {
  const u = normalizeScriptUrl(v || '');
  return u && u.endsWith('/exec') ? u : '';
}

/** Ambil jalur kirim yang sah dari pengaturan kuis. Isian yang tidak valid dianggap kosong. */
export function kirimDariQuiz(q: Partial<QuizSettings> | undefined, namaGuruCadangan = ''): KirimOpsi {
  return {
    namaGuru: (q?.namaGuru || namaGuruCadangan || '').trim(),
    wa: normWa(q?.waGuru),
    grup: normGrup(q?.waGrup),
    email: normEmail(q?.emailGuru),
    skrip: urlExec(q?.appScriptUrl),
  };
}

export const adaJalurKirim = (k: KirimOpsi): boolean => Boolean(k.wa || k.grup || k.email || k.skrip);
