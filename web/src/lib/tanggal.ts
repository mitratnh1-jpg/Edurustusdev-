const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function bagian(v?: string | null): { y: number; m: number; d: number } | null {
  if (!v) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
  if (m) return { y: +m[1], m: +m[2], d: +m[3] };
  const t = new Date(v);
  if (Number.isNaN(t.getTime())) return null;
  const w = new Date(t.getTime() + 7 * 3600_000);
  return { y: w.getUTCFullYear(), m: w.getUTCMonth() + 1, d: w.getUTCDate() };
}

export function tglPanjang(v?: string | null, hari = false): string {
  const p = bagian(v); if (!p) return v || '-';
  const s = `${p.d} ${BULAN[p.m - 1]} ${p.y}`;
  return hari ? `${HARI[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()]}, ${s}` : s;
}

export function tglPendek(v?: string | null): string {
  const p = bagian(v); if (!p) return v || '-';
  return `${p.d} ${BULAN[p.m - 1].slice(0, 3)} ${p.y}`;
}

export function tglAngka(v?: string | null): string {
  const p = bagian(v); if (!p) return v || '-';
  return `${String(p.d).padStart(2, '0')}-${String(p.m).padStart(2, '0')}-${p.y}`;
}

export function hariIniIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
