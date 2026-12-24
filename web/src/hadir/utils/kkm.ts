export function kkmSah(isi: string): boolean {
  const n = Number(isi);
  return isi.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= 100;
}
