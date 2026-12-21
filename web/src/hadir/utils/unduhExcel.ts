export type Sel = string | number;
export interface SheetExcel {
  nama: string;
  baris: Sel[][];
  lebar?: number[];
}

const namaBerkas = (s: string) => (s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '_').slice(0, 80) || 'Hadir';
const namaSheet = (s: string) => (s || '').replace(/[\\/?*[\]:]+/g, ' ').trim().slice(0, 31) || 'Data';

export async function unduhExcel(nama: string, sheets: SheetExcel[]): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    const ws = XLSX.utils.aoa_to_sheet(s.baris);
    if (s.lebar) ws['!cols'] = s.lebar.map((wch) => ({ wch }));
    XLSX.utils.book_append_sheet(wb, ws, namaSheet(s.nama));
  });
  XLSX.writeFile(wb, namaBerkas(nama) + '.xlsx');
}

export function lebarKolom(baris: Sel[][], min = 6, maks = 60): number[] {
  const n = baris.reduce((m, r) => Math.max(m, r.length), 0);
  return Array.from({ length: n }, (_, c) => Math.min(maks, Math.max(min, ...baris.map((r) => String(r[c] ?? '').length + 2))));
}
