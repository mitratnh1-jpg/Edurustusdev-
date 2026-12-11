import { DataSoalItem } from '../types';

/** Foto valid = hasil unggahan dari perangkat (data URL gambar). Tautan luar tidak dipakai lagi. */
export const adalahFotoUnggahan = (url?: string): boolean =>
  !!url && /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(url.trim());

/** Membersihkan data lama: audio, video, embed, dan tautan gambar dibuang; foto unggahan dipertahankan. */
export function bersihkanMedia(soal: DataSoalItem): DataSoalItem {
  const { embedCode: _embed, ...sisa } = soal as DataSoalItem & { embedCode?: string };
  if (sisa.mediaType === 'image' && adalahFotoUnggahan(sisa.mediaUrl)) {
    return { ...sisa, mediaUrl: sisa.mediaUrl!.trim() };
  }
  const { mediaType: _t, mediaUrl: _u, mediaCaption: _c, mediaPosition: _p, ...tanpaMedia } = sisa;
  return tanpaMedia as DataSoalItem;
}

export const bersihkanDaftarMedia = (list: DataSoalItem[]): DataSoalItem[] => list.map(bersihkanMedia);
