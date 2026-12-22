import { BATAS_INSPEKSI, adaVisualSlide, panjangTampil } from './aturanSlide';
import type { ButirAsesmen, PromptFormData } from '../types';
import type { Slide } from './materiHtml';

export interface JobSheet {
  judul: string; kompetensi: string; alatBahan: string; k3: string; langkah: string;
  kriteria: string; durasiMenit: number; refleksi: string;
}
export interface RevisionEntry { id: string; at: string; label: string; snapshot: string; }
export interface RemedialPlan { objectiveId: string; objective: string; mastery: number; action: string; evidence: string; }
export interface SlideIssue { slideId: string; slideTitle: string; severity: 'error' | 'warning' | 'info'; message: string; }

export const jobSheetAwal = (data: PromptFormData): JobSheet => ({
  judul: `Job Sheet: ${data.topikMateri || 'Praktik Pembelajaran'}`,
  kompetensi: data.cpTpAtp || data.indikatorBerhasil || '',
  alatBahan: '', k3: 'Gunakan APD sesuai risiko pekerjaan. Periksa kondisi alat sebelum digunakan. Jaga area kerja tetap aman dan rapi.',
  langkah: '', kriteria: data.indikatorBerhasil || '', durasiMenit: 90, refleksi: 'Apa hasil kerja yang sudah sesuai kriteria? Kendala apa yang ditemukan dan bagaimana perbaikannya?'
});

export function buatRencanaTindakLanjut(data: PromptFormData, nilai: Record<string, number>): RemedialPlan[] {
  return (data.petaKonsep?.tujuan || []).map((t) => {
    const mastery = Math.max(0, Math.min(100, Number(nilai[t.id] ?? 0)));
    const butir = (data.butirAsesmen || []).filter((q: ButirAsesmen) => q.objectiveIds.includes(t.id));
    const miskonsepsi = butir.flatMap((q) => q.miskonsepsiIds || []);
    const action = mastery < 60
      ? 'Remedial intensif: ajarkan ulang prasyarat dengan contoh konkret, pemodelan langkah demi langkah, lalu latihan terbimbing.'
      : mastery < 80
        ? 'Penguatan: berikan umpan balik pada bagian yang belum tepat, latihan bertahap, dan satu kesempatan perbaikan.'
        : 'Pengayaan: berikan kasus baru yang lebih kompleks, tugas transfer, atau tantangan membuat produk/argumentasi.';
    return { objectiveId: t.id, objective: t.pernyataan, mastery, action, evidence: mastery < 80 ? 'Bukti ulang: tugas singkat atau demonstrasi yang mengukur tujuan yang sama.' : `Bukti pengayaan: produk/tugas transfer. ${miskonsepsi.length ? `Periksa miskonsepsi terkait: ${[...new Set(miskonsepsi)].join(', ')}.` : ''}` };
  });
}

export function periksaSlide(slides: Slide[]): SlideIssue[] {
  const issues: SlideIssue[] = [];
  slides.forEach((s) => {
    const title = (s.judul || '').trim(); const body = (s.isi || '').trim();
    if (!title) issues.push({ slideId: s.id, slideTitle: 'Tanpa judul', severity: 'error', message: 'Judul slide kosong.' });
    if (!body) issues.push({ slideId: s.id, slideTitle: title || 'Tanpa judul', severity: 'error', message: 'Isi slide kosong.' });
    if (title.length > 90) issues.push({ slideId: s.id, slideTitle: title, severity: 'warning', message: 'Judul terlalu panjang; ringkas agar mudah dipindai.' });
    if (panjangTampil(s) > 1400) issues.push({ slideId: s.id, slideTitle: title, severity: 'warning', message: 'Teks sangat panjang; pecah menjadi beberapa slide atau gunakan visual.' });
    if (s.gambar && !s.gambarAlt?.trim()) issues.push({ slideId: s.id, slideTitle: title, severity: 'warning', message: 'Gambar belum memiliki deskripsi alternatif (alt text).' });
    if (s.gambar && !/^https:\/\//i.test(s.gambar)) issues.push({ slideId: s.id, slideTitle: title, severity: 'warning', message: 'Tautan gambar sebaiknya HTTPS agar aman dan dapat dimuat.' });
    if (s.video && !/^https:\/\//i.test(s.video)) issues.push({ slideId: s.id, slideTitle: title, severity: 'warning', message: 'Tautan video sebaiknya HTTPS.' });
    if (s.kind !== 'soal' && body && !adaVisualSlide(s) && panjangTampil(s) > BATAS_INSPEKSI.perluVisual) issues.push({ slideId: s.id, slideTitle: title, severity: 'info', message: 'Pertimbangkan visual, diagram, atau contoh untuk mendukung teks.' });
  });
  if (slides.length === 0) issues.push({ slideId: '', slideTitle: 'Deck kosong', severity: 'error', message: 'Belum ada slide untuk diperiksa.' });
  return issues;
}

export function ringkasPerubahan(data: PromptFormData): string {
  const concepts = data.petaKonsep?.konsep.length || 0;
  const objectives = data.petaKonsep?.tujuan.length || 0;
  const assessments = data.butirAsesmen?.length || 0;
  return `${data.topikMateri || 'Materi'} · ${concepts} konsep · ${objectives} tujuan · ${assessments} butir asesmen`;
}
