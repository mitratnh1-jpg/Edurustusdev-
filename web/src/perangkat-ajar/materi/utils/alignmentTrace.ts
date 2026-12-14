/**
 * Alignment Tracing (Wave 5C): tujuan → konsep → aktivitas → bukti → asesmen.
 *
 * Menghasilkan temuan terstruktur (lokasi, alasan, dampak, prioritas, tindakan) dan TIDAK PERNAH satu skor tunggal.
 * Sistem tidak menyatakan alignment sempurna: bila tidak ada temuan, hasilnya "tidak ada celah terdeteksi" dan
 * kesesuaian substansi tetap harus ditinjau guru. Melengkapi `auditAlignment` lama (yang tetap dipertahankan).
 */
import type { ButirAsesmen, PromptFormData, TujuanTerukur } from '../types';

export type PrioritasTemuan = 'kritis' | 'penting' | 'peningkatan';

export interface TemuanAlignment {
  id: string;
  prioritas: PrioritasTemuan;
  /** Objek bermasalah, mis. `Tujuan "Murid menyusun…"` atau `Aktivitas "studi kasus"`. */
  lokasi: string;
  alasan: string;
  dampak: string;
  tindakan: string;
}

const KATA_TAK_TERAMATI = /^(memahami|mengetahui|mengerti|menyadari|menghayati|mengenal|menghargai|menyukai|meyakini|mengetahui)\b/i;
const KATA_PRAKTIK = /\b(praktik|mengoperasikan|memasang|membongkar|memeriksa|mengukur|merakit|memperbaiki|menyetel|mendemonstrasikan|menggunakan alat|melakukan prosedur|menyusun lembar|membuat produk)\b/i;
const KATA_KOMUNIKASI = /\b(menulis|berbicara|menyajikan|mempresentasikan|mendeskripsikan|menceritakan|menyampaikan|berargumentasi|mendiskusikan)\b/i;
const JENIS_OBJEKTIF = new Set<ButirAsesmen['jenis']>(['pilihan-ganda', 'pilihan-ganda-kompleks', 'benar-salah', 'isian']);

const ringkas = (s: string, n = 70) => { const t = (s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const namaTujuan = (t: TujuanTerukur) => `Tujuan "${ringkas(t.pernyataan || t.id)}"`;
const adaTeks = (s: string | undefined) => !!(s && s.trim());

export function tujuanPraktik(t: TujuanTerukur): boolean {
  return KATA_PRAKTIK.test(`${t.pernyataan} ${t.tindakanTeramati}`);
}
export function tujuanKomunikasi(t: TujuanTerukur): boolean {
  return KATA_KOMUNIKASI.test(`${t.pernyataan} ${t.tindakanTeramati}`);
}

export function telusuriAlignment(data: PromptFormData): TemuanAlignment[] {
  const out: TemuanAlignment[] = [];
  const peta = data.petaKonsep;
  const tujuan = peta?.tujuan || []; const konsep = peta?.konsep || [];
  const aktivitas = data.aktivitasTerpilih || []; const peta2 = data.pemetaanAktivitas || []; const butir = data.butirAsesmen || [];
  const idT = new Set(tujuan.map((t) => t.id)); const idK = new Set(konsep.map((k) => k.id));
  const push = (t: TemuanAlignment) => out.push(t);

  if (tujuan.length === 0) {
    push({
      id: 'tujuan-kosong', prioritas: adaTeks(data.cpTpAtp) ? 'penting' : 'kritis', lokasi: 'Peta konsep › Tujuan terukur',
      alasan: adaTeks(data.cpTpAtp) ? 'Tujuan hanya ada sebagai teks bebas (CP/TP/ATP), belum dirumuskan sebagai tujuan terukur dengan ID.' : 'Belum ada tujuan pembelajaran sama sekali.',
      dampak: 'Konsep, aktivitas, dan asesmen tidak dapat ditelusuri ke target yang dapat diamati.',
      tindakan: 'Rumuskan tujuan dengan kata kerja operasional dan bukti belajar pada peta konsep.',
    });
    return out;
  }

  tujuan.forEach((t) => {
    const lok = namaTujuan(t); const praktik = tujuanPraktik(t); const komunikasi = tujuanKomunikasi(t);
    if (!adaTeks(t.tindakanTeramati) || KATA_TAK_TERAMATI.test(t.pernyataan.replace(/^(murid|siswa|peserta didik)\s+(mampu\s+)?/i, '').trim())) {
      push({ id: `verba-${t.id}`, prioritas: 'penting', lokasi: lok, alasan: 'Kata kerja tujuan belum dapat diamati atau dibuktikan (mis. "memahami").', dampak: 'Asesmen tidak punya patokan bukti sehingga ketuntasan sulit dinilai.', tindakan: 'Ganti dengan kata kerja yang menghasilkan bukti, mis. menjelaskan, menyusun, memeriksa, membandingkan.' });
    }
    if (!adaTeks(t.buktiBelajar)) {
      push({ id: `bukti-${t.id}`, prioritas: praktik ? 'kritis' : 'penting', lokasi: lok, alasan: 'Bukti belajar yang harus dihasilkan murid belum ditulis.', dampak: 'Aktivitas dan asesmen tidak tahu hasil apa yang harus dikumpulkan.', tindakan: praktik ? 'Tulis bukti unjuk kerja (produk kerja, lembar pemeriksaan, observasi praktik).' : 'Tulis bukti yang dapat diamati (jawaban, produk, penjelasan lisan).' });
    }
    const konsepTerkait = konsep.filter((k) => (k.tujuanIds || []).includes(t.id));
    if (konsepTerkait.length === 0) {
      push({ id: `konsep-${t.id}`, prioritas: 'penting', lokasi: lok, alasan: 'Tidak ada konsep yang dikaitkan ke tujuan ini.', dampak: 'Materi dan slide tidak punya dasar konsep untuk mendukung tujuan.', tindakan: 'Hubungkan minimal satu konsep pada peta konsep, atau tambahkan konsep yang dibutuhkan.' });
    }
    const akt = peta2.filter((m) => (m.tujuanIds || []).includes(t.id));
    if (akt.length === 0) {
      push({ id: `aktivitas-${t.id}`, prioritas: praktik ? 'kritis' : 'penting', lokasi: lok, alasan: praktik ? 'Tujuan praktik belum memiliki kesempatan praktik atau unjuk kerja pada pemetaan aktivitas.' : 'Belum ada aktivitas yang dipetakan untuk melatih tujuan ini.', dampak: praktik ? 'Murid dinilai pada kemampuan yang belum pernah dilatih.' : 'Murid tidak mendapat latihan terarah pada kemampuan yang dituju.', tindakan: praktik ? 'Tambahkan aktivitas praktik/demonstrasi; bila fasilitas terbatas, gunakan simulasi, analisis gambar, atau kartu urutan.' : 'Petakan satu aktivitas ke tujuan ini dan tulis bukti belajarnya.' });
    }
    const butirT = butir.filter((b) => (b.objectiveIds || []).includes(t.id));
    if (butirT.length === 0 && !(t.asesmenIds || []).length) {
      push({ id: `asesmen-${t.id}`, prioritas: praktik ? 'kritis' : 'penting', lokasi: lok, alasan: 'Tidak ada butir/instrumen asesmen yang mengukur tujuan ini.', dampak: 'Ketercapaian tujuan tidak dapat dibuktikan.', tindakan: praktik ? 'Tambahkan asesmen unjuk kerja dengan rubrik atau daftar periksa.' : 'Tambahkan butir atau tugas yang mengukur tujuan ini dan petakan ke ID tujuan.' });
    } else if (butirT.length > 0) {
      if (praktik && !butirT.some((b) => b.jenis === 'praktik' || b.levelKognitif === 'psikomotor')) {
        push({ id: `metode-praktik-${t.id}`, prioritas: 'kritis', lokasi: lok, alasan: `Tujuan praktik hanya diukur dengan butir ${[...new Set(butirT.map((b) => b.jenis))].join(', ')}, bukan unjuk kerja.`, dampak: 'Murid bisa menjawab definisi tanpa mampu melakukan pekerjaan; ketuntasan keliru.', tindakan: 'Tambahkan butir jenis "praktik" (psikomotor) dengan kriteria unjuk kerja.' });
      } else if (komunikasi && butirT.every((b) => JENIS_OBJEKTIF.has(b.jenis))) {
        push({ id: `metode-komunikasi-${t.id}`, prioritas: 'penting', lokasi: lok, alasan: 'Kemampuan komunikasi/produksi hanya diukur dengan soal objektif.', dampak: 'Kemampuan menulis, berbicara, atau menyajikan tidak teramati.', tindakan: 'Tambahkan tugas uraian, produksi tulis/lisan, atau presentasi dengan rubrik.' });
      }
    }
  });

  // Aktivitas
  aktivitas.forEach((a) => {
    const m = peta2.find((x) => x.aktivitasId === a); const lok = `Aktivitas "${ringkas(a)}"`;
    if (!m) { push({ id: `aktivitas-tanpa-peta-${a}`, prioritas: 'penting', lokasi: lok, alasan: 'Aktivitas dipilih tetapi belum dipetakan ke tujuan, konsep, dan bukti belajar.', dampak: 'Tidak jelas kemampuan apa yang dilatih; waktu kelas berisiko terpakai tanpa tujuan.', tindakan: 'Petakan aktivitas ke tujuan, konsep, dan bukti belajar, atau hapus bila tidak mendukung tujuan.' }); return; }
    if (!(m.tujuanIds || []).some((id) => idT.has(id))) push({ id: `aktivitas-tujuan-${a}`, prioritas: 'penting', lokasi: lok, alasan: 'Tidak terhubung ke tujuan yang tersedia (ID tidak dikenal atau kosong).', dampak: 'Alasan pedagogis aktivitas tidak dapat ditelusuri.', tindakan: 'Pilih tujuan yang dilatih aktivitas ini.' });
    if (konsep.length && !(m.konsepIds || []).some((id) => idK.has(id))) push({ id: `aktivitas-konsep-${a}`, prioritas: 'penting', lokasi: lok, alasan: 'Tidak terhubung ke konsep yang tersedia.', dampak: 'Aktivitas berdiri sendiri dari materi.', tindakan: 'Pilih konsep yang dipraktikkan aktivitas ini.' });
    if (!adaTeks(m.buktiBelajar)) push({ id: `aktivitas-bukti-${a}`, prioritas: 'penting', lokasi: lok, alasan: 'Belum ada bukti belajar yang diharapkan dari aktivitas ini.', dampak: 'Guru tidak punya hasil nyata untuk diperiksa atau diberi umpan balik.', tindakan: 'Tulis bukti yang dapat diamati (produk, jawaban, demonstrasi).' });
    if (!adaTeks(m.asesmen)) push({ id: `aktivitas-asesmen-${a}`, prioritas: 'peningkatan', lokasi: lok, alasan: 'Cara memeriksa hasil aktivitas belum dijelaskan.', dampak: 'Umpan balik tidak terjadwal.', tindakan: 'Tulis metode/instrumen singkat (rubrik, daftar periksa, tanya jawab).' });
    const idAsing = [...(m.tujuanIds || []).filter((id) => !idT.has(id)), ...(m.konsepIds || []).filter((id) => konsep.length && !idK.has(id))];
    if (idAsing.length) push({ id: `aktivitas-id-asing-${a}`, prioritas: 'penting', lokasi: lok, alasan: `Merujuk ID yang tidak ada pada peta: ${idAsing.join(', ')}.`, dampak: 'Keterlacakan putus setelah tujuan/konsep diubah atau dihapus.', tindakan: 'Perbarui pemetaan aktivitas ke ID yang masih ada.' });
  });

  // Konsep tanpa tujuan: kompetensi yang tidak dibenarkan tujuan
  konsep.forEach((k) => {
    if (!(k.tujuanIds || []).some((id) => idT.has(id))) push({ id: `konsep-tanpa-tujuan-${k.id}`, prioritas: 'peningkatan', lokasi: `Konsep "${ringkas(k.judul || k.id)}"`, alasan: 'Tidak melayani tujuan mana pun.', dampak: 'Berisiko menyisipkan kompetensi yang tidak dibenarkan tujuan dan menambah beban kognitif.', tindakan: 'Hubungkan ke tujuan, atau keluarkan dari materi inti (jadikan pengayaan).' });
  });

  // Butir asesmen dengan ID tak dikenal
  butir.forEach((b) => {
    const asing = [...(b.objectiveIds || []).filter((id) => !idT.has(id)), ...(b.conceptIds || []).filter((id) => konsep.length && !idK.has(id))];
    if (asing.length) push({ id: `butir-id-asing-${b.id}`, prioritas: 'penting', lokasi: `Butir asesmen "${ringkas(b.pertanyaan || b.id)}"`, alasan: `Merujuk ID yang tidak ada pada peta: ${asing.join(', ')}.`, dampak: 'Butir mengukur sesuatu yang tidak tercatat sebagai target.', tindakan: 'Petakan ulang butir ke tujuan dan konsep yang valid.' });
  });

  if (!adaTeks(data.konteksDekatSiswa) && !adaTeks(data.konteksMasalah?.fenomena)) {
    push({ id: 'konteks-kosong', prioritas: 'peningkatan', lokasi: 'Konteks kelas', alasan: 'Konteks dekat murid belum diisi.', dampak: 'Contoh dan kasus akan bersifat umum, bukan menjawab kelas nyata.', tindakan: 'Isi lingkungan/konteks atau pilih salah satu rekomendasi konteks.' });
  }
  return out;
}

const URUTAN: Record<PrioritasTemuan, number> = { kritis: 0, penting: 1, peningkatan: 2 };
export const urutkanTemuan = (t: TemuanAlignment[]): TemuanAlignment[] => [...t].sort((a, b) => URUTAN[a.prioritas] - URUTAN[b.prioritas]);

export function ringkasTemuan(t: TemuanAlignment[]): { kritis: number; penting: number; peningkatan: number; wajibDiperbaikiSebelumEkspor: boolean; pernyataan: string } {
  const c = { kritis: 0, penting: 0, peningkatan: 0 };
  t.forEach((x) => { c[x.prioritas]++; });
  return {
    ...c,
    wajibDiperbaikiSebelumEkspor: c.kritis > 0,
    pernyataan: t.length === 0
      ? 'Tidak ada celah keterlacakan yang terdeteksi secara otomatis. Ini bukan jaminan alignment; tinjau kesesuaian substansi.'
      : `${c.kritis} kritis, ${c.penting} penting, ${c.peningkatan} peningkatan.`,
  };
}

/** Blok prompt: aturan alignment yang konkret dan meminta AI menyatakan celah, bukan alignment sempurna. */
export function barisAlignmentPrompt(): string[] {
  return [
    '*ALIGNMENT PEDAGOGIS (rantai keterlacakan WAJIB)*',
    '- Rantai: Tujuan → Konsep → Aktivitas (alasan pedagogis, tindakan murid, bukti yang diharapkan) → Asesmen (metode/instrumen, kriteria/rubrik, umpan balik).',
    '- Metode asesmen harus sesuai kemampuan: kemampuan praktik diuji dengan unjuk kerja (bukan definisi); kemampuan komunikasi diuji dengan produksi (bukan hanya pilihan ganda).',
    '- Jangan menyisipkan kompetensi yang tidak tercantum atau tidak dibenarkan oleh tujuan.',
    '- Bila ada bagian yang tidak selaras atau bukti belum tersedia, tulis celahnya beserta usulan perbaikan. Jangan menyatakan seluruhnya selaras.',
  ];
}
