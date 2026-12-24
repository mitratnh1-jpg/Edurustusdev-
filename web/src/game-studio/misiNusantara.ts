export const MISI_NUSANTARA = [
  { id: 'balap', nama: 'Balap Kart', isi: 'Bab 1. Balapan di sirkuit dengan gerbang soal.' },
  { id: 'candi', nama: 'Jelajah Candi', isi: 'Bab 2. Berjalan ke Borobudur dan mencari petunjuk.' },
  { id: 'sungai', nama: 'Lomba Perahu', isi: 'Bab 3. Latihan lalu balap perahu di sungai.' },
  { id: 'laut', nama: 'Petualangan Kapal', isi: 'Bab 4. Menyeberang laut dan menghadapi badai.' },
  { id: 'pulau', nama: 'Pulau Rahasia', isi: 'Bab 5. Mencari tiga keping pengetahuan.' },
  { id: 'gua', nama: 'Gua Terlarang', isi: 'Bab 6. Teka-teki dan rintangan di gua.' },
  { id: 'perut', nama: 'Perut Bumi', isi: 'Bab 7. Menjelajahi dunia bawah tanah.' },
  { id: 'jantung', nama: 'Jantung Bumi', isi: 'Bab 8. Ujian akhir ekspedisi.' },
] as const;

export type IdMisi = typeof MISI_NUSANTARA[number]['id'];

export function rapikanMisiNusantara(raw: unknown): IdMisi[] {
  const ada = Array.isArray(raw) ? MISI_NUSANTARA.filter(m => raw.includes(m.id)).map(m => m.id) : [];
  return ada.length === MISI_NUSANTARA.length ? [] : ada;
}

export const namaMisi = (ids: readonly string[]) => MISI_NUSANTARA.filter(m => ids.includes(m.id)).map(m => m.nama).join(', ');
