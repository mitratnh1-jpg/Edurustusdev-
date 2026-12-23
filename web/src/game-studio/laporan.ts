export interface SoalLaporan {
  id: string;
  topik: string;
  soal: string;
  pilihan: string[];
  kunci: number;
}

export interface BarisLaporan {
  nama: string;
  kelas: string;
  selesai: boolean;
  skor: number;
  dijawab: number;
  soal: number;
  detik: number;
  jawaban: Record<string, [number, 0 | 1, number]>;
}

export interface RincianSoal {
  id: string;
  topik: string;
  soal: string;
  dijawab: number;
  tepat: number;
  persen: number;
  bantuan: number;
  pengecoh: { teks: string; jumlah: number } | null;
}

export interface LaporanBelajar {
  murid: number;
  selesai: number;
  persenTepat: number;
  bantuan: number;
  rataDetik: number;
  soal: RincianSoal[];
  topik: { nama: string; bantuan: number; persen: number }[];
  dampingi: { nama: string; kelas: string; alasan: string }[];
}

export const BATAS_DAMPINGI = 60;
const MIN_JAWABAN = 3;
const persenDari = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function susunLaporan(soal: SoalLaporan[], baris: BarisLaporan[]): LaporanBelajar {
  const kenal = new Set(soal.map(s => s.id));
  const isi = baris.map(b => ({ ...b, daftar: Object.entries(b.jawaban).filter(([id]) => kenal.has(id)) }));
  const rinci: RincianSoal[] = soal.map(s => {
    const jawab = isi.flatMap(b => (b.jawaban[s.id] ? [b.jawaban[s.id]] : []));
    const tepat = jawab.filter(j => j[1] === 1).length;
    const salah = new Map<number, number>();
    for (const j of jawab) if (j[1] === 0) salah.set(j[0], (salah.get(j[0]) || 0) + 1);
    const [pilihan, jumlah] = [...salah.entries()].sort((a, b) => b[1] - a[1])[0] || [-1, 0];
    return {
      id: s.id,
      topik: s.topik,
      soal: s.soal,
      dijawab: jawab.length,
      tepat,
      persen: persenDari(tepat, jawab.length),
      bantuan: jawab.reduce((n, j) => n + j[2], 0),
      pengecoh: jumlah > 0 && s.pilihan[pilihan] ? { teks: s.pilihan[pilihan], jumlah } : null,
    };
  });
  const perTopik = new Map<string, { bantuan: number; tepat: number; dijawab: number }>();
  for (const r of rinci) {
    const t = perTopik.get(r.topik) || { bantuan: 0, tepat: 0, dijawab: 0 };
    perTopik.set(r.topik, { bantuan: t.bantuan + r.bantuan, tepat: t.tepat + r.tepat, dijawab: t.dijawab + r.dijawab });
  }
  const dampingi = isi.flatMap(b => {
    const n = b.daftar.length;
    const tepat = b.daftar.filter(([, j]) => j[1] === 1).length;
    const bantuan = b.daftar.reduce((x, [, j]) => x + j[2], 0);
    if (n < Math.max(1, Math.min(MIN_JAWABAN, soal.length)) || persenDari(tepat, n) >= BATAS_DAMPINGI) return [];
    return [{ nama: b.nama, kelas: b.kelas, persen: persenDari(tepat, n), alasan: `Tepat pada jawaban pertama ${tepat} dari ${n} soal, bantuan belajar ${bantuan} kali` }];
  }).sort((a, b) => a.persen - b.persen).map(({ nama, kelas, alasan }) => ({ nama, kelas, alasan }));
  const lamanya = isi.filter(b => b.selesai && b.detik > 0);
  const dijawab = rinci.reduce((n, r) => n + r.dijawab, 0);
  return {
    murid: baris.length,
    selesai: baris.filter(b => b.selesai).length,
    persenTepat: persenDari(rinci.reduce((n, r) => n + r.tepat, 0), dijawab),
    bantuan: rinci.reduce((n, r) => n + r.bantuan, 0),
    rataDetik: lamanya.length ? Math.round(lamanya.reduce((n, b) => n + b.detik, 0) / lamanya.length) : 0,
    soal: rinci.filter(r => r.dijawab > 0).sort((a, b) => a.persen - b.persen || b.bantuan - a.bantuan),
    topik: [...perTopik.entries()].filter(([, t]) => t.bantuan > 0).map(([nama, t]) => ({ nama, bantuan: t.bantuan, persen: persenDari(t.tepat, t.dijawab) })).sort((a, b) => b.bantuan - a.bantuan).slice(0, 5),
    dampingi,
  };
}

export function lembarLaporan(l: LaporanBelajar): { nama: string; baris: Record<string, string | number>[] }[] {
  return [
    {
      nama: 'Per Soal',
      baris: l.soal.map(s => ({ Topik: s.topik, Soal: s.soal, Dijawab: s.dijawab, 'Tepat Pertama': s.tepat, 'Persen Tepat': s.persen, 'Bantuan Belajar': s.bantuan, 'Jawaban Keliru Terbanyak': s.pengecoh ? `${s.pengecoh.teks} (${s.pengecoh.jumlah})` : '' })),
    },
    { nama: 'Perlu Didampingi', baris: l.dampingi.map(d => ({ Nama: d.nama, Kelas: d.kelas, Alasan: d.alasan })) },
  ].filter(x => x.baris.length > 0);
}

export const POIN_PERINGKAT = [10, 8, 6, 5, 4, 3, 2, 1];

export interface PosisiTurnamen {
  nama: string;
  poin: number;
  menang: number;
  ronde: (number | null)[];
  skor: number;
}

export function susunTurnamen(ronde: { nama: string; skor: number; selesai: boolean }[][]): PosisiTurnamen[] {
  const semua = new Map<string, PosisiTurnamen>();
  ronde.forEach((peserta, i) => {
    const terbaik = new Map<string, { nama: string; skor: number }>();
    for (const p of peserta) {
      if (!p.selesai) continue;
      const kunci = p.nama.trim().toLowerCase();
      const lama = terbaik.get(kunci);
      if (kunci && (!lama || p.skor > lama.skor)) terbaik.set(kunci, { nama: p.nama.trim(), skor: p.skor });
    }
    const urut = [...terbaik.entries()].sort((a, b) => b[1].skor - a[1].skor);
    let peringkat = 0;
    urut.forEach(([kunci, p], n) => {
      if (n === 0 || p.skor < urut[n - 1][1].skor) peringkat = n + 1;
      const posisi = semua.get(kunci) || { nama: p.nama, poin: 0, menang: 0, ronde: ronde.map(() => null), skor: 0 };
      posisi.poin += POIN_PERINGKAT[peringkat - 1] || 0;
      posisi.menang += peringkat === 1 ? 1 : 0;
      posisi.skor += p.skor;
      posisi.ronde[i] = peringkat;
      semua.set(kunci, posisi);
    });
  });
  return [...semua.values()].sort((a, b) => b.poin - a.poin || b.menang - a.menang || b.skor - a.skor || a.nama.localeCompare(b.nama, 'id'));
}
