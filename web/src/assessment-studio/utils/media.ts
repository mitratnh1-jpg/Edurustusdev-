import { DataSoalItem } from '../types';

/** Foto valid = hasil unggahan dari perangkat (data URL gambar). Tautan luar tidak dipakai lagi. */
const FOTO_CLOUD = /^https:\/\/edu\.rutusdev\.com\/media\/edu\/[a-f0-9]{24}\.(webp|jpg|png|gif)$/;

const fotoCloud = (u: string): boolean => {
  if (FOTO_CLOUD.test(u)) return true;
  const o = typeof location !== 'undefined' ? location.origin : '';
  return !!o && u.startsWith(o + '/media/edu/') && /^[a-f0-9]{24}\.(webp|jpg|png|gif)$/.test(u.slice(o.length + 11));
};

export const adalahFotoUnggahan = (url?: string): boolean =>
  !!url && (/^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(url.trim()) || fotoCloud(url.trim()));

type CloudGambar = { EDU_RUANG?: boolean; EDU_CLOUD?: { image?: (f: File) => Promise<string> } };

export const fotoPro = (): boolean => {
  const w = typeof window !== 'undefined' ? (window as unknown as CloudGambar) : {};
  return !!w.EDU_RUANG && typeof w.EDU_CLOUD?.image === 'function';
};

export const unggahFotoPro = (f: File): Promise<string> => {
  const fn = (window as unknown as CloudGambar).EDU_CLOUD?.image;
  return fn ? fn(f) : Promise.reject(new Error('Layanan cloud belum siap. Muat ulang ruang kerja.'));
};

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
