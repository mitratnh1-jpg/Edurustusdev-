export type NamaDokumen = 'rpp' | 'perencanaan' | 'modul' | 'rpm' | 'sendiri';

export interface InfoNama {
  id: NamaDokumen;
  nama: string;
  judul: string;
  singkat: string;
  ket: string;
}

export interface PilihanNama {
  id: NamaDokumen;
  teks: string;
}

export const BATAS_NAMA = 60;

export const NAMA_DOKUMEN: InfoNama[] = [
  { id: 'rpp', nama: 'RPP', judul: 'Rencana Pelaksanaan Pembelajaran (RPP)', singkat: 'RPP', ket: 'Istilah yang paling dikenal di sekolah.' },
  { id: 'perencanaan', nama: 'Perencanaan Pembelajaran', judul: 'Dokumen Perencanaan Pembelajaran', singkat: 'Perencanaan Pembelajaran', ket: 'Istilah di Permendikdasmen Nomor 1 Tahun 2026 tentang Standar Proses.' },
  { id: 'modul', nama: 'Modul Ajar', judul: 'Modul Ajar', singkat: 'Modul Ajar', ket: 'Istilah yang lazim sejak Kurikulum Merdeka.' },
  { id: 'rpm', nama: 'RPM', judul: 'Rencana Pembelajaran Mendalam (RPM)', singkat: 'RPM', ket: 'Istilah yang dipakai untuk pembelajaran mendalam.' },
  { id: 'sendiri', nama: 'Tulis sendiri', judul: '', singkat: '', ket: 'Sesuaikan dengan istilah di sekolah Anda. Bila kosong, judulnya RPP.' },
];

export const NAMA_BAWAAN: PilihanNama = { id: 'rpp', teks: '' };

const KUNCI = 'rpp-generator:v1:nama-dokumen';

export const namaSah = (v: unknown): PilihanNama => {
  const o = v && typeof v === 'object' ? (v as Partial<PilihanNama>) : {};
  return {
    id: NAMA_DOKUMEN.find((n) => n.id === o.id)?.id ?? 'rpp',
    teks: typeof o.teks === 'string' ? o.teks.slice(0, BATAS_NAMA) : '',
  };
};

export const judulDokumen = (p: PilihanNama): { judul: string; singkat: string } => {
  const teks = p.teks.trim().replace(/\s+/g, ' ');
  if (p.id === 'sendiri' && teks) return { judul: teks, singkat: teks };
  const info = NAMA_DOKUMEN.find((n) => n.id === p.id && n.judul) ?? NAMA_DOKUMEN[0];
  return { judul: info.judul, singkat: info.singkat };
};

export const bacaNama = (): PilihanNama => {
  try {
    return namaSah(JSON.parse(window.localStorage.getItem(KUNCI) ?? 'null'));
  } catch {
    return NAMA_BAWAAN;
  }
};

export const simpanNama = (p: PilihanNama): void => {
  try {
    window.localStorage.setItem(KUNCI, JSON.stringify(p));
  } catch {
    return;
  }
};
