import { IdentitasSekolahGuru } from '../types';

export const PILIHAN_LABEL_NOMOR = ['NBM', 'NIP', 'NUPTK', 'NIY', 'NRG'];

const ada = (v?: string) => !!v && v.trim() !== '' && v.trim() !== '-';

/** Label dan nomor untuk blok tanda tangan. Data lama (NBM/NIP terpisah) tetap terbaca. */
export const resolveNomor = (identitas: IdentitasSekolahGuru, siapa: 'kepala' | 'penyusun') => {
  if (siapa === 'kepala') {
    if (identitas.labelNomorKepala !== undefined || identitas.nomorKepala !== undefined) {
      return { label: identitas.labelNomorKepala ?? 'NBM', nomor: identitas.nomorKepala ?? '' };
    }
    if (ada(identitas.nbmKepalaSekolah)) return { label: 'NBM', nomor: identitas.nbmKepalaSekolah };
    if (ada(identitas.nipKepalaSekolah)) return { label: 'NIP', nomor: identitas.nipKepalaSekolah };
    return { label: 'NBM', nomor: '' };
  }
  if (identitas.labelNomorPenyusun !== undefined || identitas.nomorPenyusun !== undefined) {
    return { label: identitas.labelNomorPenyusun ?? 'NIP', nomor: identitas.nomorPenyusun ?? '' };
  }
  if (ada(identitas.nbmPenyusun)) return { label: 'NBM', nomor: identitas.nbmPenyusun };
  if (ada(identitas.nipPenyusun)) return { label: 'NIP', nomor: identitas.nipPenyusun };
  return { label: 'NIP/NBM', nomor: '' };
};

export const formatNomorTtd = (identitas: IdentitasSekolahGuru, siapa: 'kepala' | 'penyusun') => {
  const { label, nomor } = resolveNomor(identitas, siapa);
  const isi = nomor.trim() || '....................';
  return label.trim() ? `${label.trim()}: ${isi}` : isi;
};
