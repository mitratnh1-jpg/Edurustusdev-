import { GalatBerkas } from './berkas';

export type PustakaExcel = typeof import('xlsx');

export async function muatExcel(): Promise<PustakaExcel> {
  try {
    return await import('xlsx');
  } catch {
    throw new GalatBerkas('Bagian pengolah Excel belum bisa dimuat. Periksa sambungan internet, lalu coba lagi.');
  }
}

export const siapkanExcel = (): void => { void import('xlsx').catch(() => undefined); };
