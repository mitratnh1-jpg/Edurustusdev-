export class SimpanDitolak extends Error {}

const BATAS_MS = 20_000;

export const sementara = (status: number): boolean => !status || status === 408 || status === 429 || status >= 500;

export const batasWaktu = (ms = BATAS_MS): AbortSignal => {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
  const c = new AbortController();
  setTimeout(() => c.abort(), ms);
  return c.signal;
};

export function galatSimpan(error: { code?: string; message?: string }, status: number, pesan: string): Error {
  const kode = error.code || '';
  if (kode === 'P0001') return new SimpanDitolak(error.message || pesan);
  if (/^2[23]/.test(kode) || (kode === '42501' && status === 403)) return new SimpanDitolak(pesan);
  return new Error(pesan);
}
