import { buatKerangkaContohAI } from './formatTerpadu';
import { LABEL_IDENTITAS } from './identitasFormat';
import { KOLOM_MASTER, KOLOM_SOAL } from './excelHelper';

export type FormatKeluaranAI = 'word' | 'excel' | 'markdown';

export interface OpsiPromptSoal {
  mapel: string;
  jenjang?: string;
  kelas: string;
  fase?: string;
  kurikulum?: string;
  topik: string;
  jumlahPG: number;
  jumlahMcma: number;
  jumlahKategori: number;
  format: FormatKeluaranAI;
  denganTemplate: boolean;
}

/**
 * Menyusun prompt siap salin untuk AI (disarankan: Claude AI). Hasilnya memuat IDENTITAS, kisi-kisi
 * (CP, ATP, materi, indikator, level) dan soal sekaligus, jadi bisa langsung diimpor lewat satu tombol.
 */
export function buatPromptSoalAI(o: OpsiPromptSoal): string {
  const total = o.jumlahPG + o.jumlahMcma + o.jumlahKategori;
  const jenjangKelas = [o.jenjang, o.kelas ? `Kelas ${o.kelas}` : ''].filter(Boolean).join(' ') || '(isi jenjang dan kelas)';

  const komposisi: string[] = [];
  if (o.jumlahPG > 0) komposisi.push(`- ${o.jumlahPG} soal Pilihan Ganda (Tipe: PG): pilihan A sampai E, hanya 1 jawaban benar.`);
  if (o.jumlahMcma > 0) komposisi.push(`- ${o.jumlahMcma} soal Pilihan Ganda Kompleks (Tipe: MCMA): 5 pernyataan A sampai E, jawaban benar boleh lebih dari satu (minimal 2).`);
  if (o.jumlahKategori > 0) komposisi.push(`- ${o.jumlahKategori} soal Benar/Salah (Tipe: KATEGORI): 3 pernyataan A, B, C; setiap pernyataan dinilai Benar atau Salah.`);

  const bentukTes = [
    o.jumlahPG > 0 ? 'Pilihan Ganda' : '',
    o.jumlahMcma + o.jumlahKategori > 0 ? 'Pilihan Ganda Kompleks' : '',
  ].filter(Boolean);
  const infoIdentitas = [
    o.mapel && `Mata Pelajaran: ${o.mapel}`,
    o.jenjang && `Jenjang Sekolah: ${o.jenjang}`,
    o.kelas && `Kelas: ${o.kelas}`,
    o.fase && `Fase: ${o.fase}`,
    o.kurikulum && `Kurikulum: ${o.kurikulum}`,
    bentukTes.length === 2 ? 'Bentuk Tes: Campuran (Pilihan Ganda dan Pilihan Ganda Kompleks)' : bentukTes[0] ? `Bentuk Tes: ${bentukTes[0]}` : '',
    total > 0 && `Jumlah Soal: ${total}`,
  ].filter(Boolean) as string[];

  const bantuTemplate = o.denganTemplate
    ? 'Saya melampirkan file template. Ikuti struktur file template itu persis, lalu ganti isinya dengan data baru (hapus soal contoh).'
    : '';

  let format = '';
  if (o.format === 'markdown') {
    format = `Balas dengan SATU blok kode Markdown saja: baris pertama \`\`\`markdown, lalu isi sesuai struktur di bawah, baris terakhir \`\`\`. Seluruh jawabanmu adalah blok kode itu, agar guru bisa menyalinnya utuh dengan tombol Salin.
Jangan menulis apa pun sebelum atau sesudah blok kode (tanpa salam, pengantar, penutup, catatan, saran, atau pertanyaan balik) dan jangan menaruh penjelasan di dalam blok kode. Langsung mulai dengan "# IDENTITAS".
Urutan: bagian "# IDENTITAS" lebih dulu, lalu "# DATA SOAL" berisi semua soal. Tiap soal memuat isian soal DAN isian kisi-kisinya (Elemen sampai Kesukaran).

Struktur (ikuti persis, satu soal dipisah baris kosong dan garis ---):`;
  } else if (o.format === 'word') {
    format = `Buat hasilnya sebagai FILE WORD (.docx) yang bisa saya unduh. ${bantuTemplate}
Gunakan teks biasa saja: tanpa tabel, tanpa kotak teks, tanpa gambar, tanpa tanda # atau **. Mulai dengan bagian IDENTITAS (satu baris untuk satu isian, ditulis "Nama isian: isinya"), lalu setiap soal diawali judul "Soal 1", "Soal 2", dan seterusnya. Tiap soal memuat isian soal DAN isian kisi-kisinya (Elemen sampai Kesukaran), satu baris untuk setiap isian.
Jika kamu tidak bisa membuat file, tuliskan hasilnya sebagai teks Markdown dengan struktur yang sama.

Struktur (ikuti persis; baris "# ..." dan "## ..." di bawah ini hanya penanda bagian, tulis di Word sebagai judul biasa tanpa tanda #):`;
  } else {
    format = `Buat hasilnya sebagai FILE EXCEL (.xlsx) yang bisa saya unduh. ${bantuTemplate}
Gunakan tiga sheet dengan nama persis seperti ini:

1. Sheet "IDENTITAS": dua kolom (nama isian di kolom A, isinya di kolom B), dimulai dari baris kedua. Nama isian berurutan: ${LABEL_IDENTITAS.join('; ')}.
2. Sheet "DATA MASTER": baris pertama judul kolom persis berurutan: ${KOLOM_MASTER.join(' | ')}. Satu baris untuk satu soal; kolom "No" sama dengan nomor soal.
3. Sheet "DATA SOAL": baris pertama judul kolom persis berurutan: ${KOLOM_SOAL.join(' | ')}. Satu baris untuk satu soal.

Kolom "Bentuk Soal" diisi teks persis salah satu dari: PG Sederhana (Option A-E) / PG Kompleks MCMA (5 Pernyataan) / PG Kompleks Kategori (3 Pernyataan).
Kolom "Kategori Respon" diisi "Benar / Salah" untuk soal kategori, selain itu tulis "-". Kolom media boleh dikosongkan. Pada soal kategori, kolom Pilihan D dan E dikosongkan.
Kolom "Level Kognitif" diisi L1 (LOTS), L2 (MOTS), atau L3 (HOTS). "Dimensi Deep Learning" diisi Mindful Learning, Meaningful Learning, atau Joyful Learning. "Tingkat Kesukaran" diisi Mudah, Sedang, atau HOTS / Sukar.
Jika kamu tidak bisa membuat file, tuliskan hasilnya sebagai teks Markdown dengan struktur di bawah ini.

Struktur isi sebagai acuan (isi kolom di Excel mengikuti isian yang sama):`;
  }

  return `Kamu adalah guru ahli asesmen Kurikulum Merdeka yang berpengalaman menyusun soal dan kisi-kisi.

TUGAS
Buatkan ${total} butir soal beserta kisi-kisinya untuk murid ${jenjangKelas}.
Mata pelajaran: ${o.mapel || '(isi mata pelajaran)'}
Materi / topik: ${o.topik || '(isi materi atau topik)'}

Komposisi soal:
${komposisi.join('\n') || '- (tentukan jumlah soal)'}

ATURAN ISI SOAL
1. Sesuaikan bahasa, konteks, dan tingkat kesulitan dengan usia murid. Campurkan tingkat mudah, sedang, dan HOTS (kira-kira 30%, 50%, 20%).
2. Gunakan stimulus kontekstual (cerita singkat, dialog, data, kasus sehari-hari) bila cocok.
3. Pengecoh harus masuk akal. Jangan memakai pilihan "semua benar" atau "semua salah". Panjang tiap pilihan dibuat seimbang.
4. Sebarkan kunci jawaban PG agar tidak menumpuk di satu huruf.
5. Setiap soal wajib punya Pembahasan singkat.
6. Jangan membuat gambar, audio, atau video, dan jangan menulis tautan gambar. Foto pendukung akan saya unggah sendiri lewat tombol Edit di aplikasi.
7. Langsung kerjakan tanpa bertanya balik. Bila ada data yang kurang, buat asumsi yang wajar.
8. Ikon dan emoji: DILARANG memakai ikon sparkles (✨ ⭐ 🌟 💫 dan sejenisnya) dan jangan menambah ikon atau emoji yang tidak perlu. Pakai hanya bila benar-benar membantu pemahaman, dan seperlunya. Isi soal, pilihan, dan pembahasan ditulis sebagai teks biasa.

ATURAN KISI-KISI (WAJIB DIISI DI SETIAP SOAL)
- Elemen: elemen capaian mata pelajaran ini.
- CP: capaian pembelajaran sesuai fase atau kelas. Tulis dengan bahasa resmi Kurikulum Merdeka sedekat yang kamu ketahui, jangan dikarang sembarangan.
- ATP: tujuan pembelajaran (alur tujuan pembelajaran) yang diukur soal itu.
- Materi: materi pokok. Indikator: rumusan indikator soal ("Disajikan ..., murid dapat ...").
- Level: L1 (LOTS), L2 (MOTS), atau L3 (HOTS). Dimensi: Mindful Learning, Meaningful Learning, atau Joyful Learning. Kesukaran: Mudah, Sedang, atau HOTS / Sukar.
- Soal yang materinya sama sebaiknya memakai Elemen, CP, dan ATP yang sama persis.

ATURAN IDENTITAS
Isi bagian IDENTITAS hanya dari informasi di bawah ini. Isian lain (nama sekolah, kepala sekolah, penyusun, NIP, tanggal, dan sejenisnya) KOSONGKAN, jangan mengarang nama orang atau sekolah.
${infoIdentitas.map((x) => `- ${x}`).join('\n') || '- (belum ada informasi)'}

FORMAT KELUARAN (WAJIB, supaya bisa dibaca aplikasi saya)
${format}

${buatKerangkaContohAI()}

ATURAN ISIAN
- Tipe: tulis PG, MCMA, atau KATEGORI.
- Kunci: PG satu huruf (contoh B). MCMA beberapa huruf (contoh A, C, E). KATEGORI urut per pernyataan (contoh Benar, Salah, Benar).
- Skor: PG = 2, MCMA dan KATEGORI = 3.
- Soal KATEGORI: hanya pernyataan A, B, C dan tambahkan baris "Label: Benar / Salah".
- Nomor soal berurutan mulai dari 1.${o.format === 'markdown' ? `

PERIKSA SEBELUM MEMBALAS (jangan tulis hasil pemeriksaan)
- Jawabanmu hanya satu blok kode Markdown, tanpa teks lain di luarnya.
- Jumlah soal tepat ${total}, bernomor 1 sampai ${total}, dan setiap soal punya Pembahasan serta semua isian kisi-kisi.
- Kunci PG tersebar, jawaban MCMA minimal 2 huruf, KATEGORI punya 3 pernyataan.
- Tidak ada huruf tebal (**), emoji, tabel, atau tautan gambar.` : ''}`;
}

export const URL_CLAUDE_AI = 'https://claude.ai/new';
