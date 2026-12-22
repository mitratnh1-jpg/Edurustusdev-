import type { AvatarGender, AvatarStyle } from './avatarProfile';

export type KarakterId = 'rutu' | 'arka' | 'kira' | 'dina';

export interface KarakterBersama {
  id: KarakterId;
  nama: string;
  gender: AvatarGender;
  style: AvatarStyle;
  label: string;
  ciri: string;
  rambut: string;
  aksen: string;
  baju: string;
  bajuGaris: string;
  kart: string;
  kartGaris: string;
  huruf: string;
}

export const KARAKTER_BERSAMA: Record<KarakterId, KarakterBersama> = {
  rutu: { id: 'rutu', nama: 'RUTU', gender: 'laki', style: 'klasik', label: 'Laki-laki, kart biru', ciri: 'Ceria dan tenang, rambut cokelat acak.', rambut: '#4a2c1d', aksen: '#facc15', baju: '#1d4ed8', bajuGaris: '#facc15', kart: '#1d4ed8', kartGaris: '#facc15', huruf: 'R' },
  arka: { id: 'arka', nama: 'ARKA', gender: 'laki', style: 'petualang', label: 'Laki-laki, kart merah', ciri: 'Berani dan kuat, rambut runcing.', rambut: '#3b2416', aksen: '#f8fafc', baju: '#b91c1c', bajuGaris: '#f8fafc', kart: '#dc2626', kartGaris: '#f8fafc', huruf: 'A' },
  kira: { id: 'kira', nama: 'KIRA', gender: 'perempuan', style: 'klasik', label: 'Perempuan, kart merah muda', ciri: 'Lincah dan cepat, kuncir kuda.', rambut: '#4a2c1d', aksen: '#ec4899', baju: '#db2777', bajuGaris: '#f8fafc', kart: '#ec4899', kartGaris: '#f8fafc', huruf: 'K' },
  dina: { id: 'dina', nama: 'DINA', gender: 'perempuan', style: 'petualang', label: 'Perempuan, kart kuning', ciri: 'Cermat dan ramah, bando kuning.', rambut: '#4a2c1d', aksen: '#facc15', baju: '#ca8a04', bajuGaris: '#f8fafc', kart: '#eab308', kartGaris: '#1e293b', huruf: 'D' },
};

export const KARAKTER_URUT: KarakterId[] = ['rutu', 'arka', 'kira', 'dina'];

export const isKarakterId = (v: unknown): v is KarakterId => typeof v === 'string' && v in KARAKTER_BERSAMA;

export function karakterDariGaya(gender: AvatarGender, style: AvatarStyle): KarakterId {
  if (gender === 'laki') return style === 'petualang' ? 'arka' : 'rutu';
  return style === 'petualang' ? 'dina' : 'kira';
}

export const ASET_KART_VERSI = '5';
export const asetKart = (nama: string) => `/assets/kart/${nama}?v=${ASET_KART_VERSI}`;
export const kepalaKarakter = (id: KarakterId) => asetKart(`${id}-kepala.webp`);
export const potretKarakter = (id: KarakterId) => asetKart(`${id}-potret.webp`);
export const tokohKarakter = (id: KarakterId) => asetKart(`${id}-tokoh.webp`);
export const EKSPRESI_KEPALA = ['santai', 'senang', 'semangat', 'fokus', 'kaget', 'sedih'] as const;
export type EkspresiKepala = (typeof EKSPRESI_KEPALA)[number];
export const kartKarakter = (id: KarakterId) => asetKart(`${id}.webp`);

const gambar = new Map<string, HTMLImageElement>();
export function gambarSiap(url: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let img = gambar.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.src = url;
    gambar.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
