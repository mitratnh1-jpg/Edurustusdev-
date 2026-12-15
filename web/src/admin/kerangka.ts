export type Kerangka = { kode: string; nama: string; ket: string; isi: string };

const ARTIKEL: Kerangka[] = [
  { kode: 'wawasan', nama: 'Artikel wawasan', ket: 'Menjelaskan satu masalah di kelas dan cara menanganinya.', isi: `## Masalah yang dihadapi guru\nTulis situasi nyata di kelas dalam dua atau tiga kalimat.\n\n## Yang perlu dipahami\nJelaskan konsep inti dengan bahasa sehari-hari dan satu contoh.\n\n## Cara mencobanya\n1. Langkah pertama.\n2. Langkah kedua.\n3. Langkah ketiga.\n\n## Batasan\nSebutkan kondisi ketika cara ini kurang cocok.\n` },
  { kode: 'studi-kasus', nama: 'Studi kasus', ket: 'Menceritakan satu penerapan beserta hasil dan pelajarannya.', isi: `## Latar kelas\nJenjang, mata pelajaran, jumlah murid, dan kendala awal.\n\n## Yang dilakukan\nUraikan langkah yang diambil guru secara berurutan.\n\n## Hasil\nTulis apa yang berubah. Cantumkan angka hanya bila ada sumbernya.\n\n## Pelajaran untuk guru lain\n- Hal yang berhasil.\n- Hal yang perlu diubah.\n` },
  { kode: 'tips', nama: 'Tips singkat', ket: 'Satu kiat yang bisa langsung dipakai, kurang dari 500 kata.', isi: `## Kiatnya\nSatu kalimat yang menyatakan kiat itu.\n\n## Cara menerapkan\n- Langkah satu.\n- Langkah dua.\n\n## Contoh\nTulis satu contoh nyata dari kelas.\n` },
  { kode: 'rilis', nama: 'Catatan rilis', ket: 'Mengumumkan fitur baru atau perubahan pada sebuah aplikasi.', isi: `## Yang baru\n- Perubahan pertama dan manfaatnya bagi guru.\n- Perubahan kedua.\n\n## Cara memakainya\n1. Buka aplikasinya.\n2. Pilih fitur yang baru.\n\n## Yang perlu diperhatikan\nTulis perubahan yang memengaruhi data atau kebiasaan lama.\n` },
];

const TUTORIAL: Kerangka[] = [
  { kode: 'tutorial', nama: 'Tutorial langkah demi langkah', ket: 'Langkah bernomor dengan hasil yang bisa diperiksa di tiap langkah.', isi: `## Yang akan dikerjakan\nSatu kalimat tentang hasil akhir tutorial ini.\n\n## Sebelum mulai\n- Perangkat atau akun yang dibutuhkan.\n- Waktu yang diperlukan.\n\n## Langkah\n1. Langkah pertama. Hasil yang terlihat: ...\n2. Langkah kedua. Hasil yang terlihat: ...\n3. Langkah ketiga. Hasil yang terlihat: ...\n\n## Kesalahan yang sering terjadi\n- Gejala dan cara memperbaikinya.\n\n## Langkah berikutnya\nSatu tautan ke tutorial atau aplikasi yang relevan.\n` },
  { kode: 'cepat', nama: 'Panduan cepat (daftar periksa)', ket: 'Ringkasan satu layar untuk guru yang sudah pernah mencoba.', isi: `## Daftar periksa\n- Siapkan bahan.\n- Atur pengaturan awal.\n- Jalankan dan periksa hasil.\n\n## Pengaturan yang disarankan\n| Pengaturan | Nilai | Alasan |\n| --- | --- | --- |\n| Contoh | Isi | Alasan singkat |\n\n## Bila ada kendala\nTulis gejala dan solusinya.\n` },
];

export const KERANGKA: Record<string, Kerangka[]> = { articles: ARTIKEL, guides: TUTORIAL };

export const JENIS_KONTEN: { ent: string; nama: string; ket: string }[] = [
  { ent: 'articles', nama: 'Artikel', ket: 'Wawasan, studi kasus, tips, catatan rilis' },
  { ent: 'guides', nama: 'Tutorial / Panduan', ket: 'Langkah bernomor yang dapat diikuti' },
];

const SALIN_KE: Record<string, Record<string, string>> = {
  articles: { excerpt: 'summary' },
  guides: { summary: 'excerpt' },
};

export function pindahJenis(dari: string, row: Record<string, any>): Record<string, any> {
  const peta = SALIN_KE[dari] || {};
  const bawa = ['title', 'slug', 'body_md', 'cover_key', 'cover_alt', 'seo_title', 'seo_description', 'category_id', 'related_application_id'];
  const out: Record<string, any> = { status: 'draft' };
  for (const k of bawa) if (row[k] !== undefined && row[k] !== '') out[k] = row[k];
  for (const [a, b] of Object.entries(peta)) if (row[a]) out[b] = row[a];
  return out;
}
