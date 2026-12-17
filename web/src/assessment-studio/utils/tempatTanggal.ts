import { IdentitasSekolahGuru } from '../types';
import { tglPanjang } from '../../lib/tanggal';

const punyaAngka = (v: string) => /\d/.test(v || '');

/** Mengembalikan tempat dan tanggal dengan urutan yang benar,
 *  meskipun isian di form/Excel tertukar (tanggal berisi angka, tempat tidak). */
export const getTempatTanggal = (identitas: Pick<IdentitasSekolahGuru, 'tempatPenyusunan' | 'tanggalPenyusunan'>) => {
  let tempat = (identitas.tempatPenyusunan || '').trim();
  let tanggal = (identitas.tanggalPenyusunan || '').trim();
  if (punyaAngka(tempat) && !punyaAngka(tanggal)) [tempat, tanggal] = [tanggal, tempat];
  if (/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) tanggal = tglPanjang(tanggal);
  return { tempat, tanggal, teks: [tempat, tanggal].filter(Boolean).join(', ') };
};
