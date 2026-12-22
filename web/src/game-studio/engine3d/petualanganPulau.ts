import type { IslandZoneStage } from '../contentAdapter';
import { CERMIN, KAWASAN, LAMPU, PELAT, babPadaZ } from './islandWorld';

export type Arah = 'timur' | 'utara' | 'barat' | 'selatan';
export const URUTAN_ARAH: Arah[] = ['selatan', 'timur', 'utara', 'barat'];
export const SUDUT_ARAH: Record<Arah, number> = { selatan: 0, timur: Math.PI / 2, utara: Math.PI, barat: -Math.PI / 2 };
export const PETUNJUK_ARAH: Record<Arah, string> = {
  timur: 'menyambut matahari terbit',
  barat: 'mengantar matahari terbenam',
  utara: 'menatap mercusuar di ujung utara',
  selatan: 'menatap desa dan pantai di selatan',
};

export const TANDA_TUAS = ['Ikan', 'Burung', 'Daun'] as const;
export const ARTEFAK = [
  { nama: 'Peta Pelaut Lama', cerita: 'Tiga pecahan peta menyatu. Garisnya menunjukkan lima kawasan dan satu mercusuar.' },
  { nama: 'Kentongan Hutan', cerita: 'Kentongan kayu dipakai warga untuk memberi tanda bahaya dan memanggil warga berkumpul.' },
  { nama: 'Kendi Penjaga Sungai', cerita: 'Kendi tanah liat menjaga air tetap sejuk karena sebagian kecil air merembes dan menguap.' },
  { nama: 'Arca Penunjuk Arah', cerita: 'Arca kecil ini dibuat pembuat candi untuk menandai empat mata angin.' },
  { nama: 'Lensa Mercusuar', cerita: 'Lensa mengumpulkan cahaya agar terlihat dari laut yang jauh.' },
] as const;
export const HARTA_RAHASIA = [
  { nama: 'Sarang di Akar Beringin', cerita: 'Akar gantung beringin yang mencapai tanah dapat menebal dan ikut menopang dahan.' },
  { nama: 'Ceruk di Balik Air Terjun', cerita: 'Percikan air membuat dinding ceruk ini selalu lembap, tempat yang disukai lumut.' },
  { nama: 'Puncak Candi', cerita: 'Dari teras teratas, seluruh pelataran terlihat. Penjaga lama berjaga di sini.' },
] as const;
export const SATWA = [
  { nama: 'Penyu Hijau', cerita: 'Penyu betina naik ke pantai untuk bertelur di pasir, lalu kembali ke laut.' },
  { nama: 'Kancil', cerita: 'Kancil termasuk hewan berkuku terkecil di dunia. Ia pemalu dan aktif mencari buah serta daun.' },
  { nama: 'Kalong', cerita: 'Kalong adalah kelelawar besar pemakan buah. Ia membantu menyebarkan biji pohon hutan.' },
  { nama: 'Merak Hijau', cerita: 'Merak jantan mengembangkan ekor hiasnya untuk menarik perhatian betina.' },
  { nama: 'Elang Jawa', cerita: 'Elang jawa adalah hewan endemik Pulau Jawa dan sering dikaitkan dengan lambang Garuda.' },
] as const;

export interface Lencana { id: string; nama: string; syarat: string; }
export const LENCANA: Lencana[] = [
  { id: 'peta', nama: 'Pembaca Peta', syarat: 'Satukan tiga pecahan peta' },
  { id: 'mekanik', nama: 'Ahli Mekanik', syarat: 'Selesaikan lima teka-teki pulau' },
  { id: 'satwa', nama: 'Sahabat Satwa', syarat: 'Amati lima satwa' },
  { id: 'rahasia', nama: 'Pencari Rahasia', syarat: 'Temukan tiga tempat rahasia' },
  { id: 'ulas', nama: 'Pantang Menyerah', syarat: 'Kuasai lagi soal yang pernah keliru' },
  { id: 'tuntas', nama: 'Penjaga Mercusuar', syarat: 'Buka peti harta di puncak' },
];

export interface KeadaanPetualangan {
  benih: number;
  pecahan: boolean[];
  pelat: boolean[];
  tarikan: number[];
  salahTuas: number;
  arca: number[];
  cermin: number[];
  teka: boolean[];
  satwa: boolean[];
  rahasia: boolean[];
  bicara: boolean[];
  masuk: boolean[];
  ulasan: { id: string; bab: number; tuntas: boolean }[];
  xp: number;
}

function benihDari(teks: string): number {
  let h = 7;
  for (let i = 0; i < teks.length; i++) h = (h * 31 + teks.charCodeAt(i)) >>> 0;
  return h;
}

const URUTAN_TUAS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
export function kunciTuas(benih: number): number[] {
  return URUTAN_TUAS[benih % 6];
}

export function kunciArca(benih: number): Arah[] {
  const pilihan: Arah[] = ['timur', 'utara', 'barat'];
  return URUTAN_TUAS[Math.floor(benih / 6) % 6].map(i => pilihan[i]);
}

export function keadaanAwal(idGame: string): KeadaanPetualangan {
  const benih = benihDari(idGame);
  return {
    benih,
    pecahan: [false, false, false],
    pelat: PELAT.map(() => false),
    tarikan: [],
    salahTuas: 0,
    arca: [0, 0, 0],
    cermin: [0, 2, 0],
    teka: KAWASAN.map(() => false),
    satwa: SATWA.map(() => false),
    rahasia: HARTA_RAHASIA.map(() => false),
    bicara: KAWASAN.map(() => false),
    masuk: KAWASAN.map(() => false),
    ulasan: [],
    xp: 0,
  };
}

export function babTerbuka(zona: IslandZoneStage[], selesai: Record<string, boolean>, teka: boolean[]): number {
  let buka = 1;
  for (let i = 0; i < zona.length - 1; i++) {
    if (!teka[i] || !zona[i].missions.every(m => selesai[m.id])) break;
    buka = i + 2;
  }
  return buka;
}

export function pulihkanTeka(zona: IslandZoneStage[], selesai: Record<string, boolean>, tersimpan: boolean[]): boolean[] {
  return zona.map((_, i) => Boolean(tersimpan[i]) || zona.slice(i + 1).some(z => z.missions.some(m => selesai[m.id])));
}

export function tuntaskanTeka(k: KeadaanPetualangan, bab: number): void {
  k.teka[bab] = true;
  if (bab === 0) k.pecahan = [true, true, true];
  if (bab === 1) k.pelat = k.pelat.map(() => true);
  if (bab === 2) k.tarikan = [...kunciTuas(k.benih)];
  if (bab === 3) k.arca = kunciArca(k.benih).map(a => URUTAN_ARAH.indexOf(a));
  if (bab === 4) k.cermin = [1, 3, 3];
}

export function tarikTuas(k: KeadaanPetualangan, tuas: number): 'maju' | 'salah' | 'terbuka' | 'diam' {
  if (k.teka[2] || k.tarikan.includes(tuas)) return 'diam';
  const kunci = kunciTuas(k.benih);
  if (kunci[k.tarikan.length] !== tuas) {
    k.tarikan = [];
    k.salahTuas++;
    return 'salah';
  }
  k.tarikan = [...k.tarikan, tuas];
  return k.tarikan.length === kunci.length ? 'terbuka' : 'maju';
}

export function arcaTepat(k: KeadaanPetualangan, i: number): boolean {
  return URUTAN_ARAH[k.arca[i]] === kunciArca(k.benih)[i];
}

export function putarArca(k: KeadaanPetualangan, i: number): boolean {
  if (!k.teka[3]) k.arca = k.arca.map((a, n) => (n === i ? (a + 1) % 4 : a));
  return k.arca.every((_, n) => arcaTepat(k, n));
}

export interface Jejak { titik: { x: number; z: number }[]; sampai: boolean; }

export function jejakCahaya(cermin: number[], tujuan: { x: number; z: number }): Jejak {
  const titik = [{ x: LAMPU.x, z: LAMPU.z }];
  let x = LAMPU.x;
  let z = LAMPU.z;
  let dx = 1;
  let dz = 0;
  for (let langkah = 0; langkah < 6; langkah++) {
    const pada = (p: { x: number; z: number }) => {
      const maju = (p.x - x) * dx + (p.z - z) * dz;
      const samping = Math.abs((p.x - x) * dz - (p.z - z) * dx);
      return maju > 0.5 && samping < 0.3 ? maju : Infinity;
    };
    let dekat = Infinity;
    let kena = -1;
    CERMIN.forEach((c, i) => { const j = pada(c); if (j < dekat) { dekat = j; kena = i; } });
    const target = pada(tujuan);
    if (target < dekat) {
      titik.push({ x: tujuan.x, z: tujuan.z });
      return { titik, sampai: true };
    }
    if (kena < 0) {
      titik.push({ x: x + dx * 12, z: z + dz * 12 });
      return { titik, sampai: false };
    }
    x = CERMIN[kena].x;
    z = CERMIN[kena].z;
    titik.push({ x, z });
    const sudut = (cermin[kena] % 4) * (Math.PI / 4);
    const nx = Math.cos(sudut);
    const nz = Math.sin(sudut);
    const d = dx * nx + dz * nz;
    if (Math.abs(d) > 0.99) return { titik, sampai: false };
    dx = Math.round(dx - 2 * d * nx);
    dz = Math.round(dz - 2 * d * nz);
  }
  return { titik, sampai: false };
}

export function putarCermin(k: KeadaanPetualangan, i: number, tujuan: { x: number; z: number }): boolean {
  if (!k.teka[4]) k.cermin = k.cermin.map((c, n) => (n === i ? (c + 1) % 4 : c));
  return jejakCahaya(k.cermin, tujuan).sampai;
}

export function pelatTertekan(peti: { x: number; z: number }[]): boolean[] {
  return PELAT.map(p => peti.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.72));
}

export function isiPrasasti(k: KeadaanPetualangan, nomor: number): string[] {
  if (nomor === 0) {
    const [a, b, c] = kunciTuas(k.benih).map(i => TANDA_TUAS[i]);
    return ['Tulisan di batu:', `"${a} berenang lebih dulu. ${b} menyusul. ${c} datang paling akhir."`];
  }
  const [a, b, c] = kunciArca(k.benih).map(x => PETUNJUK_ARAH[x]);
  return ['Tulisan di prasasti:', `"Arca di barat pelataran ${a}. Arca di timur pelataran ${b}. Arca di belakang candi ${c}."`];
}

export function dialogWarga(k: KeadaanPetualangan, bab: number): string[] {
  const sudah = k.teka[bab];
  switch (bab) {
    case 0:
      return sudah
        ? ['Petanya utuh lagi! Selesaikan pos misi di pantai, lalu gerbang hutan akan terbuka.']
        : ['Selamat datang di pulau kami. Badai semalam merobek peta tua milik desa.', 'Ada tiga pecahan: satu di ujung dermaga, satu di antara dua rumah di barat, satu lagi di dekat bakau di timur.', 'Kalau sudah lengkap, buka Jurnal untuk melihat petanya.'];
    case 1:
      return sudah
        ? ['Dengar bunyi batunya? Kedua pelat sudah tertekan. Tinggal pos misi di hutan ini.']
        : ['Gerbang hutan ditahan dua batu pijak bundar.', 'Dorong satu peti ke tiap batu pijak. Peti hanya bisa didorong, tidak bisa ditarik.', 'Kalau peti tersangkut, dekati lalu pilih "Kembalikan peti".'];
    case 2:
      return sudah
        ? ['Jembatannya sudah naik. Seberangi sungai, lalu masuk ke gua karst.']
        : ['Jembatan kami tenggelam. Tiga tuas di tepi sungai bisa mengangkatnya.', 'Urutannya tertulis di prasasti batu dekat sini. Salah satu saja, semua tuas kembali ke awal.', k.salahTuas >= 2 ? `Coba mulai dari tuas ${TANDA_TUAS[kunciTuas(k.benih)[0]]}.` : 'Baca prasastinya pelan-pelan.'];
    case 3:
      return sudah
        ? ['Ketiga arca sudah benar arahnya. Candi ini tenang lagi.']
        : ['Dulu ketiga arca ini menjaga tiga arah. Sekarang semuanya terputar.', 'Baca prasasti, lalu putar arca. Matahari terbit di timur dan terbenam di barat.', 'Kompas di atas layar membantumu.'];
    default:
      return sudah
        ? ['Mercusuar menyala! Kapal-kapal bisa pulang dengan selamat.', 'Selesaikan semua pos misi, lalu buka peti harta di depan mercusuar.']
        : ['Lampu mercusuar mati. Sumber cahayanya masih ada di sisi barat.', 'Putar tiga cermin supaya cahayanya berbelok sampai ke mercusuar.', 'Perhatikan arah pantulannya setiap kali cermin diputar.'];
  }
}

export const JUDUL_TEKA = ['Satukan pecahan peta', 'Tekan dua batu pijak', 'Angkat jembatan', 'Putar tiga arca', 'Nyalakan mercusuar'];

export function kemajuanTeka(k: KeadaanPetualangan, bab: number): string {
  if (k.teka[bab]) return 'Selesai';
  if (bab === 0) return `${k.pecahan.filter(Boolean).length} dari 3 pecahan`;
  if (bab === 1) return `${k.pelat.filter(Boolean).length} dari 2 batu pijak`;
  if (bab === 2) return `${k.tarikan.length} dari 3 tuas`;
  if (bab === 3) return `${k.arca.filter((_, i) => arcaTepat(k, i)).length} dari 3 arca`;
  return `${Math.max(0, jejakCahaya(k.cermin, { x: 0, z: -60.2 }).titik.length - 2)} dari 3 cermin tersinari`;
}

export function catatKeliru(k: KeadaanPetualangan, id: string, z: number): void {
  if (!k.ulasan.some(u => u.id === id)) k.ulasan.push({ id, bab: babPadaZ(z), tuntas: false });
}

export function ulasanUntukBab(k: KeadaanPetualangan, bab: number): string | null {
  return k.ulasan.find(u => !u.tuntas && u.bab < bab)?.id || null;
}

export function acakPilihan(jumlah: number, benih: number): number[] {
  const urut = Array.from({ length: jumlah }, (_, i) => i);
  let s = (benih % 2147483646) + 1;
  for (let i = jumlah - 1; i > 0; i--) {
    s = (s * 48271) % 2147483647;
    const j = s % (i + 1);
    [urut[i], urut[j]] = [urut[j], urut[i]];
  }
  return urut;
}

const AMBANG = [0, 120, 300, 560, 900, 1350, 1900, 2600, 3500, 4600];
const GELAR = ['Penjelajah Baru', 'Pengamat Pantai', 'Perintis Hutan', 'Pembaca Jejak', 'Juru Peta', 'Penjaga Sungai', 'Sahabat Rimba', 'Penjaga Candi', 'Kapten Ekspedisi', 'Legenda Pulau'];
export function levelDari(xp: number): { level: number; gelar: string; kini: number; perlu: number } {
  let i = 0;
  while (i < AMBANG.length - 1 && xp >= AMBANG[i + 1]) i++;
  const atas = AMBANG[i + 1] ?? AMBANG[i];
  return { level: i + 1, gelar: GELAR[i], kini: xp - AMBANG[i], perlu: Math.max(0, atas - AMBANG[i]) };
}

export interface KoleksiPulau {
  xp: number;
  lencana: string[];
  satwa: boolean[];
  rahasia: boolean[];
  artefak: boolean[];
  sesi: { game: string; teka: boolean[] } | null;
}

const KUNCI = 'rutusdev.game-studio.pulau-koleksi.v1';
const KOLEKSI_KOSONG = (): KoleksiPulau => ({ xp: 0, lencana: [], satwa: SATWA.map(() => false), rahasia: HARTA_RAHASIA.map(() => false), artefak: ARTEFAK.map(() => false), sesi: null });

export function bersihkanKoleksi(mentah: unknown): KoleksiPulau {
  const k = KOLEKSI_KOSONG();
  if (!mentah || typeof mentah !== 'object') return k;
  const m = mentah as Record<string, unknown>;
  const daftar = (v: unknown, n: number) => Array.from({ length: n }, (_, i) => Array.isArray(v) && v[i] === true);
  const xp = Number(m.xp);
  k.xp = Number.isFinite(xp) ? Math.max(0, Math.min(999999, Math.floor(xp))) : 0;
  k.lencana = Array.isArray(m.lencana) ? LENCANA.map(l => l.id).filter(id => (m.lencana as unknown[]).includes(id)) : [];
  k.satwa = daftar(m.satwa, SATWA.length);
  k.rahasia = daftar(m.rahasia, HARTA_RAHASIA.length);
  k.artefak = daftar(m.artefak, ARTEFAK.length);
  const s = m.sesi as { game?: unknown; teka?: unknown } | null | undefined;
  if (s && typeof s === 'object' && typeof s.game === 'string') k.sesi = { game: s.game.slice(0, 120), teka: daftar(s.teka, KAWASAN.length) };
  return k;
}

export function bacaKoleksi(): KoleksiPulau {
  try {
    return bersihkanKoleksi(JSON.parse(localStorage.getItem(KUNCI) || 'null'));
  } catch {
    return KOLEKSI_KOSONG();
  }
}

export function simpanKoleksi(k: KoleksiPulau): void {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(k));
  } catch {
    return;
  }
}
