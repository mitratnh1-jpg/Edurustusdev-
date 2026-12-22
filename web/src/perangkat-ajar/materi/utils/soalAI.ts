import { barisSoal, JENIS_SOAL, parseSoalBaris, type JenisSoal } from './soalLatihan';
import type { Slide } from './materiHtml';

export const MAKS_SOAL_AI = 30;
export const SOAL_PER_SLIDE = 3;
const MAKS_PANJANG_BARIS = 1500;
const JUDUL_SLIDE_SOAL = 'Quiz: Soal Latihan';

export type ModeSoal = 'tambah' | 'ganti';

export interface OpsiSoalAI {
  jenis: JenisSoal[];
  jumlah: number;
  dengar?: string;
}

export const OPSI_SOAL_AWAL: OpsiSoalAI = { jenis: ['pg'], jumlah: 5 };

export const batasiJumlahSoal = (nilai: string | number): number => {
  const n = Math.round(Number(nilai));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAKS_SOAL_AI);
};

const LABEL = (id: JenisSoal): string => JENIS_SOAL.find((j) => j.id === id)?.label ?? id;

const PETUNJUK_JENIS: Record<JenisSoal, string> = {
  pg: 'Pilihan Ganda: tepat satu kunci, 4 opsi (A-D).',
  pgk: 'Pilihan Ganda Kompleks: 4 sampai 5 opsi, dua atau lebih kunci benar, pisahkan huruf kunci dengan koma.',
  bs: 'Benar / Salah: satu pernyataan, kunci hanya Benar atau Salah.',
  jodoh: 'Menjodohkan: instruksi lalu 3 sampai 5 pasangan "kiri = kanan"; jangan memakai tanda = di dalam isi pasangan.',
  isian: 'Isian Singkat: jawaban singkat; alternatif jawaban dipisah titik koma.',
  uraian: 'Uraian: pertanyaan terbuka diikuti "=>" dan pedoman jawaban singkat.',
};

const CONTOH_AUDIO: Record<JenisSoal, string> = {
  pg: 'Simak audio. Di mana Ana tinggal? | A. Dekat sekolah | B. Dekat pasar | C. Dekat stasiun | D. Dekat pantai | Kunci: B',
  pgk: 'Simak audio. Pilih semua informasi yang disebut. | A. Nama Ana | B. Tempat tinggal Ana | C. Umur Ana | D. Hobi Ana | Kunci: A, B',
  bs: 'Simak audio. Ana tinggal dekat pasar. | Kunci: Benar',
  jodoh: 'Simak audio, lalu pasangkan. | Nama = Ana | Tempat tinggal = dekat pasar',
  isian: 'Simak audio. Ana tinggal dekat ... | Isian: pasar; market',
  uraian: 'Simak audio, lalu ceritakan kembali isinya dengan kalimatmu. => Menyebut nama dan tempat tinggal Ana',
};

export function petunjukSoalAI(opsi: OpsiSoalAI, luarJson = false): string {
  const jenis = JENIS_SOAL.filter((j) => opsi.jenis.includes(j.id));
  if (jenis.length === 0) return '';
  const jumlah = batasiJumlahSoal(opsi.jumlah);
  return [
    'LATIHAN SOAL (WAJIB, ikut dimuat ke slide):',
    luarJson
      ? `Pengecualian dari aturan "HANYA JSON": setelah JSON selesai, di luar JSON, tulis tepat ${jumlah} soal latihan. Pakai jenis soal berikut dan bagi jumlahnya serata mungkin: ${jenis.map((j) => j.label).join(', ')}.`
      : `Setelah seluruh slide, tulis tepat ${jumlah} soal latihan di dalam blok kode yang sama. Pakai jenis soal berikut dan bagi jumlahnya serata mungkin: ${jenis.map((j) => j.label).join(', ')}.`,
    'Satu soal = satu baris yang diawali penanda [Soal] (jangan diawali nomor atau tanda lain). Format tiap jenis:',
    ...jenis.map((j) => `[Soal] ${j.format}`),
    ...jenis.map((j) => `- ${PETUNJUK_JENIS[j.id]}`),
    'Aturan soal:',
    '- Soal harus dapat dijawab dari materi pada slide di atas dan sesuai jenjang serta kelas; kunci jawaban harus benar.',
    '- Setiap soal wajib muat dalam SATU baris tanpa enter. Garis tegak "|" hanya sebagai pemisah bagian, jangan dipakai di dalam kalimat.',
    ...(opsi.dengar
      ? [
          `- Soal listening: buat ${Math.max(1, Math.round(jumlah / 3))} dari ${jumlah} soal bersuara. Tambahkan di akhir baris itu "| Audio: teks yang dibacakan | Bahasa: ${opsi.dengar}". Contoh: [Soal] ${CONTOH_AUDIO[jenis[0].id]} | Audio: ${opsi.dengar.startsWith('en') ? 'Hello, my name is Ana. I live near the market.' : opsi.dengar.startsWith('id') ? 'Halo, namaku Ana. Aku tinggal dekat pasar.' : 'teks simakan 1 sampai 4 kalimat dalam bahasa yang dipelajari'} | Bahasa: ${opsi.dengar}`,
          '- Teks Audio tidak tampil ke murid, jadi pertanyaan harus meminta murid menyimak dan tidak boleh membocorkan isi audio.',
        ]
      : []),
    '- Pengecoh harus masuk akal dan berasal dari kesalahan yang umum dilakukan murid; sebarkan letak kunci. Dilarang memakai pilihan "semua benar" atau "semua salah".',
    '- Jangan menaruh soal di dalam baris slide lain, dan jangan menulis soal tanpa penanda [Soal].',
  ].join('\n');
}

const RE_SOAL = /^\s*(?:[-•*–—▪●]\s+|\d{1,2}[.)]\s+)?\*{0,2}\[\s*soal\s*\]\*{0,2}\s*[:\-–—]?\s*(.*)$/i;

export interface HasilPisahSoal {
  sisa: string;
  soal: string[];
  temuan: string[];
}

const bersihBaris = (t: string): string =>
  t.replace(/\*\*/g, '').replace(/\s+/g, ' ').replace(/^\s*\d{1,2}\s*[.)]\s+/, '').trim();

export function pisahSoalAI(teks: string, diminta: JenisSoal[] = []): HasilPisahSoal {
  const sisa: string[] = [];
  const soal: string[] = [];
  const temuan: string[] = [];
  let terpotong = 0;
  let terlaluPanjang = 0;
  String(teks ?? '').split(/\r?\n/).forEach((baris) => {
    const m = RE_SOAL.exec(baris);
    if (!m) {
      sisa.push(baris);
      return;
    }
    const isi = bersihBaris(m[1]);
    if (!isi) return;
    if (isi.length > MAKS_PANJANG_BARIS) {
      terlaluPanjang++;
      return;
    }
    if (soal.length >= MAKS_SOAL_AI) {
      terpotong++;
      return;
    }
    soal.push(isi);
  });

  soal.forEach((baris, i) => {
    const s = parseSoalBaris(baris);
    if (s.tipe === 'uraian' && baris.includes('|') && !baris.includes('=>')) {
      temuan.push(`Soal ${i + 1}: formatnya tidak dikenali (mis. kunci atau pemisah kurang), sehingga dibaca sebagai uraian. Periksa dan sunting setelah diterapkan.`);
    } else if (diminta.length > 0 && !diminta.includes(s.tipe)) {
      temuan.push(`Soal ${i + 1}: berjenis ${LABEL(s.tipe)}, di luar jenis yang Anda pilih.`);
    }
  });
  if (terpotong > 0) temuan.push(`${terpotong} soal melewati batas ${MAKS_SOAL_AI} soal dan tidak dimuat.`);
  if (terlaluPanjang > 0) temuan.push(`${terlaluPanjang} baris soal terlalu panjang dan tidak dimuat.`);
  return { sisa: sisa.join('\n'), soal, temuan: temuan.slice(0, 20) };
}

export function hitungJenisSoal(baris: string[]): { id: JenisSoal; label: string; jumlah: number }[] {
  const hitung = new Map<JenisSoal, number>();
  baris.forEach((b) => {
    const t = parseSoalBaris(b).tipe;
    hitung.set(t, (hitung.get(t) ?? 0) + 1);
  });
  return JENIS_SOAL.filter((j) => hitung.has(j.id)).map((j) => ({ id: j.id, label: j.label, jumlah: hitung.get(j.id) ?? 0 }));
}

const adalahSoal = (s: Slide): boolean => s.kind === 'soal' || s.bagian === 'soal';

export interface HasilTerapSoal {
  slides: Slide[];
  jumlah: number;
}

export function terapkanSoalKeSlide(slides: Slide[], baris: string[], mode: ModeSoal): HasilTerapSoal {
  const bersih = baris.map((b) => b.trim()).filter(Boolean);
  if (bersih.length === 0) return { slides, jumlah: 0 };

  const stamp = Date.now().toString(36);
  const lama = slides.filter(adalahSoal);
  const nomorAwal = mode === 'tambah' ? lama.reduce((n, s) => n + barisSoal(s.isi).length, 0) : 0;

  const slideAwal = mode === 'tambah' ? lama.length : 0;
  const baru: Slide[] = [];
  for (let i = 0; i < bersih.length; i += SOAL_PER_SLIDE) {
    const urutan = slideAwal + i / SOAL_PER_SLIDE;
    baru.push({
      id: `q${stamp}${i}`,
      bagian: 'soal',
      kind: 'soal',
      no: nomorAwal + i + 1,
      judul: urutan === 0 ? JUDUL_SLIDE_SOAL : `${JUDUL_SLIDE_SOAL} (${urutan + 1})`,
      isi: bersih.slice(i, i + SOAL_PER_SLIDE).join('\n'),
    });
  }

  if (mode === 'ganti' && lama.length > 0) {
    const pos = slides.findIndex(adalahSoal);
    const tanpaSoal = slides.filter((s) => !adalahSoal(s));
    return { slides: [...tanpaSoal.slice(0, pos), ...baru, ...tanpaSoal.slice(pos)], jumlah: bersih.length };
  }

  let sisip = slides.length;
  if (lama.length > 0) {
    sisip = slides.map(adalahSoal).lastIndexOf(true) + 1;
  } else {
    const terakhir = slides.reduce((idx, s, i) => (s.bagian ? i : idx), -1);
    if (terakhir >= 0) sisip = terakhir + 1;
  }
  return { slides: [...slides.slice(0, sisip), ...baru, ...slides.slice(sisip)], jumlah: bersih.length };
}
