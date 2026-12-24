export class SimpanDitolak extends Error {}

const BATAS_MS = 20_000;

export const batasWaktu = (): AbortSignal => {
  if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(BATAS_MS);
  const c = new AbortController();
  setTimeout(() => c.abort(), BATAS_MS);
  return c.signal;
};

export function galatSimpan(error: { code?: string; message?: string }, status: number, pesan: string): Error {
  const kode = error.code || '';
  if (kode === 'P0001') return new SimpanDitolak(error.message || pesan);
  if (/^2[23]/.test(kode) || (kode === '42501' && status === 403)) return new SimpanDitolak(pesan);
  return new Error(pesan);
}
