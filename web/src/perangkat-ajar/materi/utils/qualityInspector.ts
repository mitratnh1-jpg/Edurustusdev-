/**
 * Quality Inspector (Wave 7B).
 *
 * Setiap temuan menunjuk slide, membawa bukti, dampak, tingkat keparahan, dan rekomendasi. Tidak ada skor tunggal.
 * Auto-fix bersifat opt-in, murni (mengembalikan slide baru, tidak mengubah asal), dan karena itu mudah dibatalkan:
 * pemanggil cukup menyimpan array slide sebelumnya.
 */
import type { Slide } from './materiHtml';
import { SLIDE_ROLES, SLIDE_LAYOUTS, layoutSah, pilihLayout, roleDariLegacy, type SlideRole } from './slideModel';
import { renderVisual } from './visualRegistry';
import { periksaSlide } from './wave3';
import { BATAS_INSPEKSI, adaLatihanSlide, barisTampil, panjangTampil, peranDariJudul } from './aturanSlide';

export { BATAS_INSPEKSI } from './aturanSlide';

export interface QualityFinding {
  id: string;
  slideId?: string;
  category: 'pedagogical' | 'visual' | 'accessibility' | 'accuracy' | 'technical';
  severity: 'critical' | 'warning' | 'suggestion';
  title: string;
  evidence: string;
  impact: string;
  recommendation: string;
  autoFixAvailable: boolean;
}

export interface KonteksInspeksi {
  objectiveIds?: string[];
  conceptIds?: string[];
  /** Kata kunci konteks kelas (mis. "bengkel sekolah", "SMK Otomotif") untuk memeriksa konteks muncul di rangkaian. */
  kataKonteks?: string[];
  refleksiOtomatis?: boolean;
}

const teksSlide = (s: Slide) => `${s.judul} ${s.isi} ${s.keyMessage || ''}`;
const peranSlide = (s: Slide): SlideRole => s.role ?? (s.kind !== 'soal' && s.bagian !== 'soal' ? peranDariJudul(s.judul) : null) ?? roleDariLegacy(s);
const barisIsi = (s: Slide) => String(s.isi || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const adaVisual = (s: Slide) => !!s.visualIntent && s.visualIntent.type !== 'none';
const ringkas = (t: string, n = 60) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

export function inspeksiSlide(slides: Slide[], ctx: KonteksInspeksi = {}): QualityFinding[] {
  const out: QualityFinding[] = [];
  const add = (f: Omit<QualityFinding, 'id'> & { kode: string }) => { const { kode, ...rest } = f; out.push({ id: `${kode}${f.slideId ? `:${f.slideId}` : ''}`, ...rest }); };

  if (slides.length === 0) {
    add({ kode: 'deck-kosong', category: 'technical', severity: 'critical', title: 'Deck kosong', evidence: 'Tidak ada slide.', impact: 'Tidak ada yang dapat diekspor.', recommendation: 'Susun slide otomatis dari data RPP atau tambahkan slide manual.', autoFixAvailable: false });
    return out;
  }
  const objSah = new Set(ctx.objectiveIds || []); const konSah = new Set(ctx.conceptIds || []);
  const terstruktur = slides.filter((s) => s.role || s.layout).length;

  slides.forEach((s, i) => {
    const lok = { slideId: s.id };
    const nama = `Slide ${i + 1} "${ringkas(s.judul || 'tanpa judul')}"`;
    const baris = barisTampil(s.isi);
    const panjang = panjangTampil(s);

    // --- Teknis ---
    if (!s.judul?.trim()) add({ ...lok, kode: 'judul-kosong', category: 'technical', severity: 'critical', title: 'Judul slide kosong', evidence: nama, impact: 'Murid dan pembaca layar tidak tahu isi slide.', recommendation: 'Tulis judul yang menyatakan pesan slide.', autoFixAvailable: false });
    if (s.kind !== 'soal' && !s.isi?.trim() && !adaVisual(s) && !s.gambar && !s.video) add({ ...lok, kode: 'isi-kosong', category: 'technical', severity: 'critical', title: 'Slide tanpa isi', evidence: `${nama} tidak memuat teks, visual, gambar, atau video.`, impact: 'Slide kosong saat dipresentasikan.', recommendation: 'Isi konten atau hapus slide.', autoFixAvailable: false });
    if (s.role && !SLIDE_ROLES.includes(s.role)) add({ ...lok, kode: 'role-tidak-sah', category: 'technical', severity: 'warning', title: 'Role tidak dikenal', evidence: `role="${s.role}"`, impact: 'Layout tidak dapat dipilih sesuai fungsi.', recommendation: 'Pilih role yang tersedia di editor.', autoFixAvailable: true });
    else if (s.layout && (!SLIDE_LAYOUTS.includes(s.layout) || (s.role && !layoutSah(s.role, s.layout)))) add({ ...lok, kode: 'layout-tidak-sesuai', category: 'technical', severity: 'warning', title: 'Layout tidak sesuai role', evidence: `layout="${s.layout}" untuk role "${s.role ?? '-'}"`, impact: 'Renderer memakai tata letak cadangan sehingga hasil berbeda dari rencana.', recommendation: 'Pilih layout yang sesuai role, atau terapkan perbaikan otomatis.', autoFixAvailable: true });
    if (s.objectiveIds?.length && objSah.size) {
      const asing = s.objectiveIds.filter((id) => !objSah.has(id));
      if (asing.length) add({ ...lok, kode: 'id-tujuan-asing', category: 'technical', severity: 'warning', title: 'ID tujuan tidak dikenal', evidence: asing.join(', '), impact: 'Keterlacakan tujuan → slide putus.', recommendation: 'Pilih ulang tujuan dari peta konsep.', autoFixAvailable: false });
    }
    const idsKonsep = [...(s.conceptIds || []), ...(s.conceptId ? [s.conceptId] : [])];
    if (idsKonsep.length && konSah.size) {
      const asing = idsKonsep.filter((id) => !konSah.has(id));
      if (asing.length) add({ ...lok, kode: 'id-konsep-asing', category: 'technical', severity: 'warning', title: 'ID konsep tidak dikenal', evidence: asing.join(', '), impact: 'Slide terkait konsep yang sudah dihapus/diubah.', recommendation: 'Pilih ulang konsep dari peta konsep.', autoFixAvailable: false });
    }

    // --- Pedagogis ---
    const role = peranSlide(s);
    const orientasiAtauRefleksi = role === 'hook' || role === 'context' || role === 'reflection' || role === 'summary';
    if (!orientasiAtauRefleksi && ctx.objectiveIds?.length && !(s.objectiveIds || []).length && !idsKonsep.length) {
      add({ ...lok, kode: 'tanpa-tujuan-konsep', category: 'pedagogical', severity: 'warning', title: 'Slide tidak terhubung ke tujuan atau konsep', evidence: `${nama} (role ${role}) tanpa objectiveIds/conceptIds.`, impact: 'Slide dapat menjadi isi tambahan yang tidak mendukung tujuan.', recommendation: 'Hubungkan ke tujuan/konsep, atau tandai sebagai orientasi/refleksi.', autoFixAvailable: false });
    }
    if (s.role && !s.keyMessage?.trim()) add({ ...lok, kode: 'tanpa-pesan-utama', category: 'pedagogical', severity: 'suggestion', title: 'Pesan utama belum ditulis', evidence: nama, impact: 'Slide tanpa satu pesan utama cenderung memuat banyak gagasan.', recommendation: 'Tulis satu kalimat pesan utama.', autoFixAvailable: baris.length > 0 });
    if (baris.length >= 2 && s.kind !== 'soal' && /\b(dan juga|selain itu|kemudian)\b/i.test(teksSlide(s)) && panjang > BATAS_INSPEKSI.teksSlide) {
      add({ ...lok, kode: 'dua-fungsi', category: 'pedagogical', severity: 'suggestion', title: 'Slide mungkin memuat dua fungsi', evidence: `${panjang} karakter dengan beberapa transisi gagasan.`, impact: 'Satu slide sebaiknya satu pesan utama.', recommendation: 'Pecah menjadi dua slide dengan fungsi masing-masing.', autoFixAvailable: false });
    }

    // --- Visual ---
    if (panjang > BATAS_INSPEKSI.teksSlide) add({ ...lok, kode: 'teks-padat', category: 'visual', severity: 'warning', title: 'Slide terlalu padat', evidence: `${panjang} karakter (batas saran ${BATAS_INSPEKSI.teksSlide}).`, impact: 'Sulit dibaca di layar kelas dan ponsel.', recommendation: 'Pecah slide, ringkas menjadi poin, atau gunakan diagram.', autoFixAvailable: false });
    if (baris.length > BATAS_INSPEKSI.baris && s.kind !== 'soal') add({ ...lok, kode: 'banyak-poin', category: 'visual', severity: 'suggestion', title: 'Terlalu banyak poin', evidence: `${baris.length} poin (saran ≤ ${BATAS_INSPEKSI.baris}).`, impact: 'Perhatian murid terpecah.', recommendation: 'Kelompokkan atau pecah slide.', autoFixAvailable: false });
    if ((s.judul || '').length > BATAS_INSPEKSI.judul) add({ ...lok, kode: 'judul-panjang', category: 'visual', severity: 'suggestion', title: 'Judul terlalu panjang', evidence: `${s.judul.length} karakter.`, impact: 'Judul terpotong atau memakan ruang konten.', recommendation: 'Ringkas judul dan pindahkan rincian ke pesan utama.', autoFixAvailable: false });

    if (s.visualIntent) {
      const hasil = renderVisual(s.visualIntent);
      const v = hasil.instruksi;
      hasil.temuan.forEach((t) => {
        if (t.kode === 'alt-hilang') add({ ...lok, kode: 'visual-alt', category: 'accessibility', severity: 'warning', title: 'Teks alternatif visual belum ditulis', evidence: `Visual ${v.type} pada ${nama}.`, impact: 'Pengguna pembaca layar tidak memahami diagram.', recommendation: 'Tulis alt text yang menjelaskan isi dan hubungan pada diagram.', autoFixAvailable: false });
        else if (t.kode === 'catatan-akurasi') add({ ...lok, kode: 'visual-akurasi', category: 'accuracy', severity: 'warning', title: 'Diagram teknis tanpa catatan akurasi', evidence: t.pesan, impact: 'Diagram dapat dianggap spesifikasi resmi satu model/standar.', recommendation: 'Tambahkan batasan (diagram prinsip umum) dan sumber, atau verifikasi dengan referensi resmi.', autoFixAvailable: true });
        else if (t.kode === 'relasi-tidak-dikenal') add({ ...lok, kode: 'visual-relasi', category: 'visual', severity: 'warning', title: 'Relasi diagram ambigu', evidence: t.pesan, impact: 'Hubungan antar elemen tidak digambar sehingga diagram bisa menyesatkan.', recommendation: 'Tulis relasi sebagai "Elemen A -> Elemen B : keterangan" dengan nama elemen persis sama.', autoFixAvailable: false });
        else if (t.kode === 'elemen-kosong' || t.kode === 'data-tidak-lengkap' || t.kode === 'tipe-tidak-dikenal') add({ ...lok, kode: `visual-${t.kode}`, category: 'visual', severity: 'warning', title: 'Visual tidak dapat ditampilkan', evidence: t.pesan, impact: 'Slide dirender tanpa visual yang direncanakan.', recommendation: 'Lengkapi elemen/data visual atau pilih jenis "none".', autoFixAvailable: false });
        else if (t.kode === 'dipangkas') add({ ...lok, kode: 'visual-dipangkas', category: 'visual', severity: 'suggestion', title: 'Visual dipangkas', evidence: t.pesan, impact: 'Sebagian elemen tidak tampil.', recommendation: 'Pecah menjadi dua diagram agar semua elemen terbaca.', autoFixAvailable: false });
      });
      if (v.type !== 'none' && v.keyElements.length > BATAS_INSPEKSI.elemenVisual) add({ ...lok, kode: 'visual-padat', category: 'visual', severity: 'warning', title: 'Diagram terlalu padat', evidence: `${v.keyElements.length} elemen.`, impact: 'Label sulit dibaca di ponsel.', recommendation: 'Pecah menjadi beberapa diagram.', autoFixAvailable: false });
      const panjangLabel = [...v.keyElements, ...v.labels].filter((l) => l.length > BATAS_INSPEKSI.labelPanjang);
      if (panjangLabel.length) add({ ...lok, kode: 'visual-label-panjang', category: 'visual', severity: 'suggestion', title: 'Label diagram panjang', evidence: `${panjangLabel.length} label lebih dari ${BATAS_INSPEKSI.labelPanjang} karakter.`, impact: 'Teks dapat terpotong di kotak diagram.', recommendation: 'Singkat label; pindahkan penjelasan ke teks slide.', autoFixAvailable: false });
      if (!v.purpose) add({ ...lok, kode: 'visual-tujuan', category: 'pedagogical', severity: 'suggestion', title: 'Tujuan visual belum dinyatakan', evidence: nama, impact: 'Visual dapat menjadi dekoratif.', recommendation: 'Tulis apa yang harus dipahami murid dari visual ini, atau pilih "none".', autoFixAvailable: false });
    }

    // --- Aksesibilitas / media ---
    if (s.gambar && !s.gambarAlt?.trim()) add({ ...lok, kode: 'gambar-alt', category: 'accessibility', severity: 'warning', title: 'Gambar tanpa alt text', evidence: nama, impact: 'Pembaca layar melewati gambar.', recommendation: 'Tulis deskripsi singkat fungsi gambar.', autoFixAvailable: false });
    if (s.gambar && !/^https:\/\//i.test(s.gambar) && !/^https?:\/\/(drive|photos|lh\d)/i.test(s.gambar)) add({ ...lok, kode: 'gambar-url', category: 'technical', severity: 'warning', title: 'Tautan gambar bukan HTTPS', evidence: ringkas(s.gambar, 50), impact: 'Gambar dapat diblokir peramban.', recommendation: 'Gunakan tautan HTTPS.', autoFixAvailable: false });
    if (s.video && !/^https:\/\//i.test(s.video)) add({ ...lok, kode: 'video-url', category: 'technical', severity: 'warning', title: 'Tautan video bukan HTTPS', evidence: ringkas(s.video, 50), impact: 'Video dapat diblokir peramban.', recommendation: 'Gunakan tautan HTTPS.', autoFixAvailable: false });
  });

  // --- Tingkat rangkaian ---
  const idTerhubung = new Set(slides.flatMap((s) => [...(s.objectiveIds || [])]));
  (ctx.objectiveIds || []).forEach((id) => {
    if (!idTerhubung.has(id) && terstruktur > 0) add({ kode: `tujuan-tanpa-slide:${id}`, category: 'pedagogical', severity: 'warning', title: 'Tujuan tidak disentuh slide mana pun', evidence: `ID tujuan ${id} tidak ada di objectiveIds slide manapun.`, impact: 'Tujuan tidak diajarkan atau dilatih di deck ini.', recommendation: 'Tambahkan atau hubungkan slide yang melayani tujuan ini.', autoFixAvailable: false });
  });
  const idKonsepTerhubung = new Set(slides.flatMap((s) => [...(s.conceptIds || []), ...(s.conceptId ? [s.conceptId] : [])]));
  (ctx.conceptIds || []).forEach((id) => {
    if (!idKonsepTerhubung.has(id) && slides.some((s) => s.conceptId || s.conceptIds?.length)) add({ kode: `konsep-tanpa-slide:${id}`, category: 'pedagogical', severity: 'suggestion', title: 'Konsep belum punya slide', evidence: `ID konsep ${id}.`, impact: 'Konsep ada di peta tetapi tidak dijelaskan di deck.', recommendation: 'Tambahkan slide untuk konsep ini atau keluarkan dari peta.', autoFixAvailable: false });
  });

  const roles = slides.map(peranSlide);
  const adaLatihan = roles.some((r) => r === 'practice' || r === 'assessment') || slides.some(adaLatihanSlide);
  const adaContoh = roles.some((r) => r === 'worked-example' || r === 'case-study');
  if (slides.length >= 6 && !adaLatihan) add({ kode: 'tanpa-latihan', category: 'pedagogical', severity: 'warning', title: 'Tidak ada latihan atau retrieval practice', evidence: `${slides.length} slide tanpa role practice/assessment.`, impact: 'Murid tidak mendapat kesempatan memeriksa pemahaman dan umpan balik.', recommendation: 'Tambahkan latihan singkat atau pertanyaan cek pemahaman.', autoFixAvailable: false });
  if (slides.length >= 6 && adaLatihan && !adaContoh && terstruktur > 0) add({ kode: 'latihan-tanpa-contoh', category: 'pedagogical', severity: 'suggestion', title: 'Latihan tanpa contoh terselesaikan', evidence: 'Ada latihan, tetapi tidak ada slide worked-example atau case-study.', impact: 'Tidak ada transisi terbimbing → mandiri.', recommendation: 'Tambahkan satu contoh terselesaikan sebelum latihan.', autoFixAvailable: false });
  if (!ctx.refleksiOtomatis && !roles.includes('reflection') && !roles.includes('summary') && slides.length >= 6) add({ kode: 'tanpa-refleksi', category: 'pedagogical', severity: 'suggestion', title: 'Belum ada refleksi atau rangkuman', evidence: 'Tidak ada slide reflection/summary.', impact: 'Konsep tidak diikat dan tidak ada transfer.', recommendation: 'Tambahkan rangkuman dan pertanyaan penerapan.', autoFixAvailable: false });

  // Variasi layout bermakna: layout sama berturut-turut padahal role berbeda.
  for (let i = 3; i < slides.length; i++) {
    const w = slides.slice(i - 3, i + 1);
    if (w.every((s) => s.layout && s.layout === w[0].layout) && new Set(w.map((s) => s.role)).size > 1) {
      add({ slideId: slides[i].id, kode: 'layout-monoton', category: 'visual', severity: 'suggestion', title: 'Layout sama berulang padahal fungsi berbeda', evidence: `Slide ${i - 2}–${i + 1} memakai layout "${w[0].layout}" dengan role berbeda.`, impact: 'Tampilan monoton; fungsi slide tidak terlihat dari bentuknya.', recommendation: 'Pilih layout sesuai role setiap slide.', autoFixAvailable: true });
      break;
    }
  }

  // Konteks muncul di sepanjang rangkaian
  const kata = (ctx.kataKonteks || []).map((k) => k.toLowerCase().trim()).filter((k) => k.length >= 3);
  if (kata.length && slides.length >= 4) {
    const memuat = slides.filter((s) => kata.some((k) => teksSlide(s).toLowerCase().includes(k)) || kata.some((k) => (s.visualIntent?.context || '').toLowerCase().includes(k))).length;
    if (memuat <= 1) add({ kode: 'konteks-hanya-awal', category: 'pedagogical', severity: 'suggestion', title: 'Konteks kelas jarang muncul', evidence: `Kata konteks muncul pada ${memuat} dari ${slides.length} slide.`, impact: 'Konteks hanya pembuka, tidak membentuk contoh, tugas, dan asesmen.', recommendation: 'Gunakan konteks kelas pada contoh, kasus, dan latihan.', autoFixAvailable: false });
  }
  return out;
}

export function laporanOtomatis(slides: Slide[], ctx: KonteksInspeksi = {}): string[] {
  const nomor = new Map(slides.map((s, i) => [s.id, i + 1]));
  const awal = (id?: string) => (id && nomor.has(id) ? `Slide ${nomor.get(id)}: ` : '');
  return [...new Set([
    ...urutkanInspeksi(inspeksiSlide(slides, ctx)).map((f) => `${awal(f.slideId)}${f.title}. ${f.recommendation}`),
    ...periksaSlide(slides).map((f) => `${awal(f.slideId)}${f.message}`),
  ])];
}

const URUT = { critical: 0, warning: 1, suggestion: 2 } as const;
export const urutkanInspeksi = (f: QualityFinding[]) => [...f].sort((a, b) => URUT[a.severity] - URUT[b.severity]);

export function ringkasInspeksi(f: QualityFinding[]) {
  const c = { critical: 0, warning: 0, suggestion: 0 };
  f.forEach((x) => { c[x.severity]++; });
  return { ...c, total: f.length, bisaDiekspor: c.critical === 0, autoFix: f.filter((x) => x.autoFixAvailable).length };
}

/**
 * Perbaikan otomatis aman untuk satu slide. Hanya mengubah role/layout ke nilai sah, mengisi pesan utama dari baris
 * pertama, atau menambah catatan akurasi bawaan. Tidak menyentuh teks guru, ID tujuan/konsep, media, atau urutan.
 * Mengembalikan slide BARU; slide asal tidak berubah (undo = pakai slide asal).
 */
export function terapkanAutoFix(s: Slide, finding: QualityFinding): Slide {
  if (!finding.autoFixAvailable || finding.slideId !== s.id) return s;
  const kode = finding.id.split(':')[0];
  if (kode === 'role-tidak-sah') return { ...s, role: roleDariLegacy(s) };
  if (kode === 'layout-tidak-sesuai' || kode === 'layout-monoton') {
    const role: SlideRole = s.role && SLIDE_ROLES.includes(s.role) ? s.role : roleDariLegacy(s);
    return { ...s, role, layout: pilihLayout(role, s.visualIntent, s.content || []) };
  }
  if (kode === 'tanpa-pesan-utama') {
    const pertama = barisIsi(s)[0];
    return pertama ? { ...s, keyMessage: ringkas(pertama.replace(/^[^:]{1,30}:\s+/, ''), 200) } : s;
  }
  if (kode === 'visual-akurasi' && s.visualIntent) {
    const catatan = s.visualIntent.accuracyNotes || [];
    return { ...s, visualIntent: { ...s.visualIntent, accuracyNotes: [...catatan, 'Diagram prinsip umum; konfigurasi, angka, dan spesifikasi dapat berbeda. Verifikasi dengan sumber resmi sebelum digunakan.'] } };
  }
  return s;
}
