import { IdentitasSekolahGuru } from '../types';

const punyaAngka = (v: string) => /\d/.test(v || '');

/** Mengembalikan tempat dan tanggal dengan urutan yang benar,
 *  meskipun isian di form/Excel tertukar (tanggal berisi angka, tempat tidak). */
export const getTempatTanggal = (identitas: Pick<IdentitasSekolahGuru, 'tempatPenyusunan' | 'tanggalPenyusunan'>) => {
  let tempat = (identitas.tempatPenyusunan || '').trim();
  let tanggal = (identitas.tanggalPenyusunan || '').trim();
  if (punyaAngka(tempat) && !punyaAngka(tanggal)) [tempat, tanggal] = [tanggal, tempat];
  return { tempat, tanggal, teks: [tempat, tanggal].filter(Boolean).join(', ') };
};
