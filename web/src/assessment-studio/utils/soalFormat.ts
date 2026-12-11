import { DataMasterItem, DataSoalItem, DeepLearningDimension, LevelKognitif, MediaType, TipePilihanGanda } from '../types';

/**
 * Format teks soal yang dibaca aplikasi. Format yang sama dipakai untuk Markdown (.md / .txt)
 * dan Word (.docx): setiap soal diawali judul "Soal N", lalu satu baris untuk setiap isian.
 */

export interface HasilParseSoal {
  soal: DataSoalItem[];
  /** Kisi-kisi (CP, ATP, materi, dst.) yang ditulis di tiap soal; nomornya sama dengan nomor soal. */
  masterList: DataMasterItem[];
  /** Baris sebelum soal pertama (tempat bagian IDENTITAS). */
  pembuka: string[];
  peringatan: string[];
}

type KunciField =
  | 'tipe' | 'kunci' | 'skor' | 'soal' | 'pembahasan' | 'media' | 'link' | 'keterangan' | 'label' | 'nomor'
  | 'elemen' | 'cp' | 'ipk' | 'materi' | 'indikator' | 'level' | 'dimensi' | 'kesukaran';

const ALIAS: Record<KunciField, string[]> = {
  tipe: ['tipe', 'tipe soal', 'bentuk', 'bentuk soal', 'jenis', 'jenis soal'],
  kunci: ['kunci', 'kunci jawaban', 'jawaban benar', 'jawaban'],
  skor: ['skor', 'bobot', 'poin'],
  soal: ['soal', 'pertanyaan', 'rumusan', 'rumusan soal', 'butir soal', 'teks soal', 'stimulus'],
  pembahasan: ['pembahasan', 'penjelasan'],
  media: ['media', 'jenis media', 'tipe media'],
  link: ['link', 'url', 'tautan', 'url media', 'alamat media'],
  keterangan: ['keterangan', 'keterangan media', 'caption', 'judul media'],
  label: ['label', 'label kategori', 'kategori'],
  nomor: ['nomor'],
  elemen: ['elemen', 'elemen capaian'],
  cp: ['cp', 'capaian pembelajaran', 'capaian'],
  ipk: ['atp', 'ipk', 'alur tujuan', 'tujuan pembelajaran', 'alur tujuan pembelajaran'],
  materi: ['materi', 'materi pokok'],
  indikator: ['indikator', 'indikator soal'],
  level: ['level', 'level kognitif'],
  dimensi: ['dimensi', 'dimensi deep learning', 'deep learning'],
  kesukaran: ['kesukaran', 'tingkat kesukaran'],
};

const PETA_ALIAS = new Map<string, KunciField>();
(Object.keys(ALIAS) as KunciField[]).forEach((k) => ALIAS[k].forEach((a) => PETA_ALIAS.set(a, k)));
const SEMUA_ALIAS = [...PETA_ALIAS.keys()].sort((a, b) => b.length - a.length).map((a) => a.replace(/\s+/g, '\\s+'));

const RE_FIELD = new RegExp(
  `^\\s*(?:[-*•]\\s+)?(?:\\*\\*|__)?\\s*(${SEMUA_ALIAS.join('|')})\\s*(?:\\*\\*|__)?\\s*[:：]\\s*(?:\\*\\*|__)?\\s*(.*)$`,
  'i'
);
const RE_OPSI = /^\s*(?:[-*•]\s+)?(?:\*\*|__)?\(?([A-E])[.)]\)?(?:\*\*|__)?\s+(.*)$/;
const RE_HEADER_ANGKA = /^\s*(?:#{1,6}\s*)?(?:\*\*|__)?\s*(?:soal|butir\s+soal)\s*(?:no\.?|nomor)?\s*\.?\s*(\d+)[^:：]*$/i;
const RE_HEADER_JUDUL = /^\s*#{1,6}\s*(?:soal|butir\s+soal)[^:：]*$/i;
const RE_PEMISAH = /^\s*([-*_=])\1{2,}\s*$/;
const RE_KOMENTAR = /^\s*(?:>|<!--)/;

interface Blok {
  no?: number;
  field: Partial<Record<KunciField, string[]>>;
  opsi: Partial<Record<'A' | 'B' | 'C' | 'D' | 'E', string[]>>;
}

type Aktif = { jenis: 'field'; kunci: KunciField } | { jenis: 'opsi'; huruf: 'A' | 'B' | 'C' | 'D' | 'E' } | null;

const gabungBaris = (b?: string[]) =>
  (b || [])
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

const POSITIF = ['b', 'benar', 'sesuai', 'ya', 'true', 'betul'];
const NEGATIF = ['s', 'salah', 'tidak', 'tidak sesuai', 'tidak benar', 'bukan', 'false', 'tidak betul'];

function tebakMedia(url: string): MediaType {
  if (/\.(jpg|jpeg|png|gif|webp|svg)(\?|$)/i.test(url)) return 'image';
  if (/\.(mp3|wav|ogg|m4a)(\?|$)/i.test(url)) return 'audio';
  if (/youtube\.com|youtu\.be|\.(mp4|webm)(\?|$)/i.test(url)) return 'video';
  return 'image';
}

function bacaTipeMedia(raw: string): MediaType {
  const t = raw.toLowerCase();
  if (!t || t === '-' || /^(tidak|none|kosong)/.test(t)) return 'none';
  if (/gambar|image|foto/.test(t)) return 'image';
  if (/audio|suara|mp3|listening/.test(t)) return 'audio';
  if (/video|youtube/.test(t)) return 'video';
  if (/embed|iframe|html/.test(t)) return 'embed';
  return 'none';
}

function tebakTipe(tipeRaw: string, kunciRaw: string): TipePilihanGanda {
  const t = tipeRaw.toLowerCase();
  if (t) {
    if (/kategori|benar\s*\/\s*salah|\bb\s*\/\s*s\b|3\s*pernyataan|tiga/.test(t)) return 'PGK_KATEGORI';
    if (/mcma|kompleks|multiple|lebih dari satu|5\s*pernyataan|lima/.test(t)) return 'PGK_MCMA';
    return 'PG_SEDERHANA';
  }
  const k = kunciRaw.toLowerCase();
  if (/benar|salah|sesuai/.test(k) || /^[bs](\s*[-,/]\s*[bs]){2}$/.test(k)) return 'PGK_KATEGORI';
  if (/[a-e]\s*(,|;|dan|&)\s*[a-e]/i.test(kunciRaw) || /[1-5]\s*(,|;|dan)\s*[1-5]/.test(k)) return 'PGK_MCMA';
  return 'PG_SEDERHANA';
}

function bacaLevel(raw: string): LevelKognitif {
  const t = raw.toLowerCase();
  if (t.includes('l1') || t.includes('lots') || t.includes('rendah')) return 'L1 (LOTS)';
  if (t.includes('l3') || t.includes('hots') || t.includes('tinggi')) return 'L3 (HOTS)';
  return 'L2 (MOTS)';
}

function bacaDimensi(raw: string): DeepLearningDimension {
  const t = raw.toLowerCase();
  if (t.includes('meaning') || t.includes('makna')) return 'Meaningful Learning';
  if (t.includes('joy') || t.includes('senang')) return 'Joyful Learning';
  return 'Mindful Learning';
}

function bacaKesukaran(raw: string): 'Mudah' | 'Sedang' | 'HOTS / Sukar' {
  const t = raw.toLowerCase();
  if (t.includes('mudah')) return 'Mudah';
  if (t.includes('sukar') || t.includes('hots') || t.includes('sulit')) return 'HOTS / Sukar';
  return 'Sedang';
}

function bacaKunciMcma(raw: string): string[] {
  const hurufDariAngka = ['A', 'B', 'C', 'D', 'E'];
  const set = new Set<string>();
  raw.split(/[,;/&\s]+|\bdan\b/i).forEach((tok) => {
    const t = tok.trim();
    if (/^[A-Ea-e]$/.test(t)) set.add(t.toUpperCase());
    else if (/^[1-5]$/.test(t)) set.add(hurufDariAngka[Number(t) - 1]);
  });
  return [...set].sort();
}

function bacaKunciKategori(raw: string, label1: string, label2: string): string[] {
  return raw
    .split(/[,;/\-–]|\bdan\b/i)
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean)
    .map((tok) => {
      if (tok === label1.toLowerCase()) return label1;
      if (tok === label2.toLowerCase()) return label2;
      if (NEGATIF.includes(tok)) return label2;
      if (POSITIF.includes(tok)) return label1;
      return '';
    });
}

/** Membaca teks Markdown / hasil ekstrak Word menjadi daftar soal + daftar peringatan. */
export function parseSoalTeks(teks: string): HasilParseSoal {
  const baris = teks.replace(/\r\n?/g, '\n').split('\n');
  const punyaHeader = baris.some((l) => RE_HEADER_ANGKA.test(l) || RE_HEADER_JUDUL.test(l));

  const blokList: Blok[] = [];
  const pembuka: string[] = [];
  let mulai = false;
  let cur: Blok | null = null;
  let aktif: Aktif = null;

  const mulaiBlok = (no?: number) => {
    mulai = true;
    cur = { no, field: {}, opsi: {} };
    blokList.push(cur);
    aktif = null;
  };

  for (const mentah of baris) {
    if (RE_KOMENTAR.test(mentah)) continue;
    if (!mulai) pembuka.push(mentah);

    if (RE_PEMISAH.test(mentah)) {
      cur = null;
      aktif = null;
      continue;
    }

    const h = mentah.match(RE_HEADER_ANGKA);
    if (h || RE_HEADER_JUDUL.test(mentah)) {
      mulaiBlok(h ? Number(h[1]) : undefined);
      continue;
    }

    const f = mentah.match(RE_FIELD);
    if (f) {
      const kunci = PETA_ALIAS.get(f[1].toLowerCase().replace(/\s+/g, ' '))!;
      if (!cur) {
        // Teks sebelum judul soal pertama dianggap petunjuk dan diabaikan
        if (punyaHeader && blokList.length === 0) continue;
        mulaiBlok();
      } else if (cur.field[kunci]) {
        mulaiBlok();
      }
      cur!.field[kunci] = [f[2]];
      aktif = { jenis: 'field', kunci };
      continue;
    }

    const o = mentah.match(RE_OPSI);
    if (o && cur && (cur.field.soal || Object.keys(cur.opsi).length > 0 || o[1] === 'A')) {
      const huruf = o[1] as 'A' | 'B' | 'C' | 'D' | 'E';
      if (cur.opsi[huruf]) {
        mulaiBlok();
      }
      cur!.opsi[huruf] = [o[2]];
      aktif = { jenis: 'opsi', huruf };
      continue;
    }

    // Baris lanjutan
    if (!cur || !aktif) continue;
    const isi = mentah.replace(/\s+$/, '');
    if (aktif.jenis === 'field') (cur.field[aktif.kunci] ||= []).push(isi);
    else (cur.opsi[aktif.huruf] ||= []).push(isi);
  }

  const soal: DataSoalItem[] = [];
  const masterList: DataMasterItem[] = [];
  const peringatan: string[] = [];

  blokList.forEach((b, idx) => {
    const adaIsi = b.field.soal || Object.keys(b.opsi).length > 0;
    if (!adaIsi) return;
    const nama = `Soal ${b.no ?? idx + 1}`;

    const rumusan = gabungBaris(b.field.soal);
    const opsiTeks = (['A', 'B', 'C', 'D', 'E'] as const).map((h) => gabungBaris(b.opsi[h]));
    const jumlahOpsi = opsiTeks.filter(Boolean).length;
    const tipeRaw = gabungBaris(b.field.tipe);
    const kunciRaw = gabungBaris(b.field.kunci);
    const tipe = tebakTipe(tipeRaw, kunciRaw);

    if (!rumusan) {
      peringatan.push(`${nama} dilewati: isian "Soal:" kosong.`);
      return;
    }
    if (jumlahOpsi < 2) {
      peringatan.push(`${nama} dilewati: pilihan jawaban (A., B., ...) kurang dari 2.`);
      return;
    }

    let kunci = '';
    let label1 = 'Benar';
    let label2 = 'Salah';

    if (tipe === 'PGK_KATEGORI') {
      const labelRaw = gabungBaris(b.field.label);
      if (labelRaw.includes('/')) {
        const [a, c] = labelRaw.split('/');
        label1 = a.trim() || label1;
        label2 = c.trim() || label2;
      } else if (/sesuai/i.test(kunciRaw)) {
        label1 = 'Sesuai';
        label2 = 'Tidak Sesuai';
      } else if (/\bya\b/i.test(kunciRaw)) {
        label1 = 'Ya';
        label2 = 'Tidak';
      }
      if (jumlahOpsi !== 3) peringatan.push(`${nama}: tipe Benar/Salah sebaiknya 3 pernyataan (A, B, C), terbaca ${jumlahOpsi}.`);
      const hasil = bacaKunciKategori(kunciRaw, label1, label2);
      const tiga = [0, 1, 2].map((i) => hasil[i] || '');
      if (tiga.some((x) => !x)) {
        peringatan.push(`${nama}: kunci Benar/Salah belum lengkap (butuh 3 jawaban, contoh: Benar, Salah, Benar). Periksa lewat tombol Edit.`);
      }
      kunci = tiga.map((x) => x || label1).join(', ');
    } else if (tipe === 'PGK_MCMA') {
      const huruf = bacaKunciMcma(kunciRaw);
      if (huruf.length === 0) peringatan.push(`${nama}: kunci belum terbaca (contoh: A, C, E). Diisi A, periksa lewat tombol Edit.`);
      if (jumlahOpsi !== 5) peringatan.push(`${nama}: tipe MCMA sebaiknya 5 pernyataan (A-E), terbaca ${jumlahOpsi}.`);
      kunci = (huruf.length ? huruf : ['A']).join(', ');
    } else {
      const m = kunciRaw.match(/[A-Ea-e]/);
      if (!m) peringatan.push(`${nama}: kunci belum terbaca (tulis satu huruf A-E). Diisi A, periksa lewat tombol Edit.`);
      kunci = m ? m[0].toUpperCase() : 'A';
      if (jumlahOpsi < 5) peringatan.push(`${nama}: hanya ${jumlahOpsi} pilihan terbaca (standar A-E).`);
    }

    const skorRaw = parseInt(gabungBaris(b.field.skor), 10);
    const skor = !isNaN(skorRaw) && skorRaw > 0 ? skorRaw : tipe === 'PG_SEDERHANA' ? 2 : 3;

    // Media
    const mediaRaw = gabungBaris(b.field.media);
    const linkRaw = gabungBaris(b.field.link);
    const caption = gabungBaris(b.field.keterangan) || undefined;
    let mediaType: MediaType = bacaTipeMedia(mediaRaw);
    let mediaUrl: string | undefined;
    let embedCode: string | undefined;
    if (linkRaw && linkRaw !== '-') {
      if (/^<\s*(iframe|img|audio|video|embed|div)\b/i.test(linkRaw)) {
        embedCode = linkRaw;
        if (mediaType === 'none') mediaType = /<img/i.test(linkRaw) ? 'image' : /<audio/i.test(linkRaw) ? 'audio' : /<video|youtube|<iframe/i.test(linkRaw) ? 'video' : 'embed';
      } else {
        const u = linkRaw.match(/https?:\/\/[^\s)>\]]+/);
        if (u) {
          mediaUrl = u[0];
          if (mediaType === 'none') mediaType = tebakMedia(u[0]);
        } else {
          peringatan.push(`${nama}: link media tidak dikenali (harus diawali https://), media diabaikan.`);
          mediaType = 'none';
        }
      }
    } else if (mediaType !== 'none') {
      peringatan.push(`${nama}: jenis media diisi tetapi Link kosong, media diabaikan. Tambahkan gambar lewat tombol Edit.`);
      mediaType = 'none';
    }

    soal.push({
      no: soal.length + 1,
      tipeSoal: tipe,
      kunci,
      rumusanSoal: rumusan,
      pilihanA: opsiTeks[0],
      pilihanB: opsiTeks[1],
      pilihanC: opsiTeks[2],
      pilihanD: tipe === 'PGK_KATEGORI' ? opsiTeks[3] || '-' : opsiTeks[3],
      pilihanE: tipe === 'PGK_KATEGORI' ? opsiTeks[4] || '-' : opsiTeks[4] || undefined,
      kategoriLabel1: tipe === 'PGK_KATEGORI' ? label1 : undefined,
      kategoriLabel2: tipe === 'PGK_KATEGORI' ? label2 : undefined,
      skor,
      pembahasan: gabungBaris(b.field.pembahasan) || undefined,
      mediaType: mediaType !== 'none' ? mediaType : undefined,
      mediaUrl,
      embedCode,
      mediaCaption: mediaType !== 'none' ? caption : undefined,
    });

    // Kisi-kisi (CP, ATP, dst.) yang ditulis di soal yang sama
    const cp = gabungBaris(b.field.cp);
    const ipk = gabungBaris(b.field.ipk);
    const materi = gabungBaris(b.field.materi);
    const indikator = gabungBaris(b.field.indikator);
    const elemen = gabungBaris(b.field.elemen);
    if (cp || ipk || materi || indikator || elemen) {
      masterList.push({
        no: soal.length,
        elemen,
        capaianPembelajaran: cp,
        ipk,
        materi,
        indikatorSoal: indikator,
        bentukTes: tipe === 'PG_SEDERHANA' ? 'Pilihan Ganda' : 'Pilihan Ganda Kompleks',
        levelKognitif: bacaLevel(gabungBaris(b.field.level)),
        deepLearningDimension: bacaDimensi(gabungBaris(b.field.dimensi)),
        tingkatKesukaran: bacaKesukaran(gabungBaris(b.field.kesukaran)),
      });
    }
  });

  if (masterList.length > 0 && masterList.length < soal.length) {
    peringatan.push(`${soal.length - masterList.length} dari ${soal.length} soal belum punya CP / ATP / materi, sehingga tidak muncul di kisi-kisi.`);
  }

  return { soal, masterList, pembuka, peringatan };
}

/** Mengubah daftar soal menjadi teks Markdown sesuai format aplikasi. */
export function soalToMarkdown(daftar: DataSoalItem[], master: DataMasterItem[] = []): string {
  return daftar
    .map((s, i) => {
      const tipe = s.tipeSoal === 'PGK_MCMA' ? 'MCMA' : s.tipeSoal === 'PGK_KATEGORI' ? 'KATEGORI' : 'PG';
      const out: string[] = [`## Soal ${i + 1}`, `Tipe: ${tipe}`, `Kunci: ${s.kunci}`, `Skor: ${s.skor}`];
      if (s.tipeSoal === 'PGK_KATEGORI') out.push(`Label: ${s.kategoriLabel1 || 'Benar'} / ${s.kategoriLabel2 || 'Salah'}`);
      out.push(`Soal: ${s.rumusanSoal}`);
      (
        [
          ['A', s.pilihanA],
          ['B', s.pilihanB],
          ['C', s.pilihanC],
          ['D', s.pilihanD],
          ['E', s.pilihanE],
        ] as const
      ).forEach(([h, t]) => {
        if (t && t !== '-') out.push(`${h}. ${t}`);
      });
      if (s.pembahasan) out.push(`Pembahasan: ${s.pembahasan}`);
      const m = master.find((x) => x.no === s.no);
      if (m) {
        const satuBaris = (t: string) => (t || '').replace(/\s*\n\s*/g, ' ').trim();
        out.push(
          `Elemen: ${satuBaris(m.elemen)}`,
          `CP: ${satuBaris(m.capaianPembelajaran)}`,
          `ATP: ${satuBaris(m.ipk)}`,
          `Materi: ${satuBaris(m.materi)}`,
          `Indikator: ${satuBaris(m.indikatorSoal)}`,
          `Level: ${m.levelKognitif}`,
          `Dimensi: ${m.deepLearningDimension}`,
          `Kesukaran: ${m.tingkatKesukaran}`
        );
      }
      if (s.mediaType && s.mediaType !== 'none' && (s.mediaUrl || s.embedCode) && !(s.mediaUrl || '').startsWith('data:')) {
        out.push(`Media: ${s.mediaType === 'image' ? 'gambar' : s.mediaType === 'audio' ? 'audio' : s.mediaType === 'video' ? 'video' : 'embed'}`);
        out.push(`Link: ${s.embedCode || s.mediaUrl}`);
        if (s.mediaCaption) out.push(`Keterangan: ${s.mediaCaption}`);
      }
      return out.join('\n');
    })
    .join('\n\n---\n\n');
}

/* ------------------------------------------------------------------ */
/* Contoh & petunjuk (dipakai tampilan, template Word/Markdown, prompt AI) */
/* ------------------------------------------------------------------ */

export const CONTOH_SOAL: DataSoalItem[] = [
  {
    no: 1,
    tipeSoal: 'PG_SEDERHANA',
    kunci: 'B',
    skor: 2,
    rumusanSoal: 'Ibu kota Provinsi Jawa Tengah adalah ...',
    pilihanA: 'Surabaya',
    pilihanB: 'Semarang',
    pilihanC: 'Bandung',
    pilihanD: 'Yogyakarta',
    pilihanE: 'Serang',
    pembahasan: 'Semarang adalah ibu kota Provinsi Jawa Tengah.',
  },
  {
    no: 2,
    tipeSoal: 'PGK_MCMA',
    kunci: 'A, C, E',
    skor: 3,
    rumusanSoal: 'Pilihlah semua pernyataan yang benar tentang bilangan prima!',
    pilihanA: '2 adalah bilangan prima',
    pilihanB: '9 adalah bilangan prima',
    pilihanC: '11 adalah bilangan prima',
    pilihanD: '15 adalah bilangan prima',
    pilihanE: '13 adalah bilangan prima',
    pembahasan: 'Bilangan prima hanya habis dibagi 1 dan dirinya sendiri: 2, 11, dan 13.',
  },
  {
    no: 3,
    tipeSoal: 'PGK_KATEGORI',
    kunci: 'Benar, Salah, Benar',
    skor: 3,
    kategoriLabel1: 'Benar',
    kategoriLabel2: 'Salah',
    rumusanSoal: 'Perhatikan proses daur air. Tentukan Benar atau Salah untuk setiap pernyataan berikut!',
    pilihanA: 'Penguapan terjadi karena air dipanaskan oleh matahari.',
    pilihanB: 'Air hujan terbentuk sebelum terjadi pengembunan.',
    pilihanC: 'Awan terbentuk dari uap air yang mengembun.',
    pilihanD: '-',
    pilihanE: '-',
    pembahasan: 'Urutan: penguapan, pengembunan (awan), hujan.',
  },
];

/** Kisi-kisi untuk tiga soal contoh di atas (nomor sama dengan nomor soal contoh). */
export const CONTOH_MASTER: DataMasterItem[] = [
  {
    no: 1,
    elemen: 'Pengetahuan Wilayah',
    capaianPembelajaran: 'Murid mengenali wilayah dan ibu kota provinsi di Indonesia.',
    ipk: 'Menyebutkan ibu kota provinsi di Pulau Jawa.',
    materi: 'Ibu kota provinsi',
    indikatorSoal: 'Disajikan pertanyaan, murid dapat menentukan ibu kota Provinsi Jawa Tengah.',
    bentukTes: 'Pilihan Ganda',
    levelKognitif: 'L1 (LOTS)',
    deepLearningDimension: 'Mindful Learning',
    tingkatKesukaran: 'Mudah',
  },
  {
    no: 2,
    elemen: 'Bilangan',
    capaianPembelajaran: 'Murid memahami sifat-sifat bilangan bulat dan bilangan prima.',
    ipk: 'Menentukan bilangan prima dari sekumpulan bilangan.',
    materi: 'Bilangan prima',
    indikatorSoal: 'Disajikan lima bilangan, murid dapat memilih semua yang termasuk bilangan prima.',
    bentukTes: 'Pilihan Ganda Kompleks',
    levelKognitif: 'L2 (MOTS)',
    deepLearningDimension: 'Meaningful Learning',
    tingkatKesukaran: 'Sedang',
  },
  {
    no: 3,
    elemen: 'Siklus Air',
    capaianPembelajaran: 'Murid menjelaskan proses daur air dan dampaknya bagi kehidupan.',
    ipk: 'Menjelaskan urutan proses daur air.',
    materi: 'Daur air',
    indikatorSoal: 'Disajikan tiga pernyataan tentang daur air, murid dapat menentukan benar atau salahnya.',
    bentukTes: 'Pilihan Ganda Kompleks',
    levelKognitif: 'L3 (HOTS)',
    deepLearningDimension: 'Mindful Learning',
    tingkatKesukaran: 'HOTS / Sukar',
  },
];

export interface PetunjukBaris {
  isian: string;
  aturan: string;
}

/** Petunjuk isian. Sengaja tanpa titik dua agar baris petunjuk di file Word tidak terbaca sebagai isian. */
export const PETUNJUK_ISIAN: PetunjukBaris[] = [
  { isian: 'IDENTITAS', aturan: 'Bagian awal file, satu baris untuk satu isian (nama isian, titik dua, isinya). Baris yang dikosongkan tidak mengubah isi aplikasi.' },
  { isian: 'Judul soal', aturan: 'Tulis "Soal 1", "Soal 2", dan seterusnya di baris sendiri (di teks Markdown boleh diawali ##). Nomor disusun ulang otomatis.' },
  { isian: 'Tipe', aturan: 'PG = pilihan ganda A-E, MCMA = 5 pernyataan dengan jawaban benar boleh lebih dari satu, KATEGORI = 3 pernyataan Benar atau Salah.' },
  { isian: 'Kunci', aturan: 'PG satu huruf (B). MCMA beberapa huruf (A, C, E). KATEGORI urut per pernyataan (Benar, Salah, Benar).' },
  { isian: 'Skor', aturan: 'Angka. Boleh dikosongkan, PG otomatis 2 dan tipe lain 3.' },
  { isian: 'Soal', aturan: 'Teks soal atau stimulus. Boleh beberapa baris, lanjutkan saja di baris berikutnya.' },
  { isian: 'A. sampai E.', aturan: 'Pilihan jawaban atau pernyataan. PG dan MCMA memakai A sampai E, KATEGORI cukup A, B, C.' },
  { isian: 'Pembahasan', aturan: 'Opsional. Penjelasan kunci jawaban.' },
  { isian: 'Elemen, CP, ATP, Materi, Indikator', aturan: 'Opsional. Mengisi Data Master (kisi-kisi) untuk soal itu. ATP sama dengan IPK atau Alur Tujuan Pembelajaran.' },
  { isian: 'Level, Dimensi, Kesukaran', aturan: 'Opsional. Level diisi L1 (LOTS), L2 (MOTS), atau L3 (HOTS). Dimensi diisi Mindful, Meaningful, atau Joyful Learning. Kesukaran diisi Mudah, Sedang, atau HOTS / Sukar.' },
  { isian: 'Media, Link, Keterangan', aturan: 'Opsional. Media berisi gambar, audio, atau video. Link berisi alamat https. Keterangan berisi teks di bawah media.' },
];
