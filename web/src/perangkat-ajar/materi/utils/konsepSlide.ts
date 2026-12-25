import type { JenisKaya } from './penandaKaya';

export type KonsepSlide = 'kelas' | 'biasa';

export const NAMA_KONSEP: Record<KonsepSlide, string> = { kelas: 'Interaksi Kelas', biasa: 'Slide biasa' };

export const bacaKonsep = (v: unknown): KonsepSlide | undefined => (v === 'kelas' || v === 'biasa' ? v : undefined);

const JENIS_SEMUA: JenisKaya[] = ['bacaan', 'kosakata', 'dengar', 'dialog', 'ilustrasi', 'info', 'langkah', 'jajak', 'terbuka', 'curah'];
const JENIS_LIVE: JenisKaya[] = ['jajak', 'terbuka', 'curah'];

export const jenisUntukKonsep = (interaktif: boolean, konsep?: KonsepSlide): JenisKaya[] =>
  konsep === 'biasa' && !interaktif ? JENIS_SEMUA.filter((j) => !JENIS_LIVE.includes(j)) : JENIS_SEMUA;

interface HasilBaca { interaktif: boolean; minta?: Record<string, number> }

export function terapkanKonsep<T extends HasilBaca>(h: T, konsep?: KonsepSlide): T {
  if (konsep !== 'biasa') return h;
  return { ...h, interaktif: (h.minta?.interaktif ?? 0) > 0 };
}

export const arahKonsep = (arah: string, konsep?: KonsepSlide): string =>
  konsep === 'kelas' ? arah.replace(/^- Interaksi: 2 sampai 4 baris/m, '- Interaksi: 4 sampai 6 baris') : arah;

export function petunjukKonsep(konsep: KonsepSlide | undefined, interaktif: boolean, json = false): string {
  if (konsep === 'kelas') {
    return [
      'KONSEP SLIDE: INTERAKSI KELAS (dipilih guru; menentukan gaya semua slide):',
      '- Slide dipakai di kelas bersama guru. Guru memindahkan slide, layar murid ikut berpindah, dan jawaban murid langsung tampil. Slide memancing murid berpikir dan berbicara; penjelasan panjang disampaikan guru secara lisan.',
      '- Teks singkat: [Bacaan] paling banyak 2 kalimat, dan satu slide hanya membawa satu gagasan.',
      ...(interaktif ? [
        '- Pola wajib: sajikan satu gagasan, lalu ajak murid menjawab. Jangan ada lebih dari dua slide berturut-turut tanpa [Jajak], [Terbuka], atau [Curah].',
        '- Buka dengan [Jajak] dugaan atau pengalaman murid tanpa "Kunci:". Di tengah, pakai minimal satu [Jajak] cek pemahaman dengan "Kunci:"; pilihan salahnya diambil dari kekeliruan yang sering terjadi. Pakai [Curah] untuk mengumpulkan ide dan [Terbuka] untuk meminta alasan. Tutup dengan [Jajak] "| Jenis: paham".',
        '- Satu slide hanya memuat satu elemen interaktif, kecuali slide Refleksi. Slide sesudahnya menanggapi jawaban itu dengan penjelasan atau contoh.',
      ] : ['- Guru tidak memakai jajak pendapat. Ajak murid menjawab lewat pertanyaan singkat di [Info] yang dibahas lisan bersama guru.']),
      '- Tulis untuk murid, bukan untuk guru. Jangan menulis "guru menjelaskan", "buka tautan", atau "kerjakan di rumah".',
    ].join('\n');
  }
  if (konsep === 'biasa') {
    return [
      'KONSEP SLIDE: SLIDE BIASA (dipilih guru; menentukan gaya semua slide):',
      '- Murid membuka slide lewat tautan dan belajar sendiri kapan saja, tanpa guru di sampingnya. Setiap slide harus bisa dipahami tanpa penjelasan lisan.',
      '- Setiap konsep dibahas tuntas dan berurutan: penjelasan, contoh dari keseharian, lalu contoh yang dikerjakan sampai selesai beserta alasannya.',
      ...(json ? [] : ['- [Bacaan] berisi 2 sampai 4 kalimat yang lengkap. Tambahkan "| Suara: ya" pada bacaan utama agar murid bisa mendengarkannya.']),
      '- Judul slide tugas diawali "Latihan:". Setiap tugas menyebut apa yang dilakukan, memakai apa, dan kapan dianggap selesai. Pilih kegiatan yang bisa dikerjakan sendirian, kecuali guru meminta kerja kelompok.',
      interaktif
        ? '- Pakai jajak pendapat, jawaban terbuka, atau curah pendapat hanya sebanyak yang diminta guru.'
        : `- Tanpa jajak pendapat, jawaban terbuka, dan curah pendapat${json ? '' : ': jangan menulis [Jajak], [Terbuka], atau [Curah]'}. Pertanyaan pemantik ditulis sebagai ajakan berpikir${json ? '' : ' di [Info]'}, lalu jawabannya dijelaskan di slide berikutnya.`,
      '- Jangan menulis kegiatan yang menunggu guru, seperti "angkat tangan" atau "sampaikan di depan kelas". Tutup dengan slide berjudul "Rangkuman".',
    ].join('\n');
  }
  return '';
}

export function catatanKonsep(konsep: KonsepSlide | undefined, jenis: Record<string, number>): string[] {
  const n = JENIS_LIVE.reduce((a, j) => a + (jenis[j] ?? 0), 0);
  if (konsep === 'kelas' && n === 0) return ['Anda memilih Interaksi Kelas, tetapi AI belum membuat jajak pendapat, jawaban terbuka, atau curah pendapat. Minta AI menambahkannya, atau sisipkan sendiri lewat Bagikan → Interaksi Kelas.'];
  if (konsep === 'biasa' && n > 0) return [`Anda memilih Slide biasa, tetapi AI membuat ${n} elemen interaktif. Hapus elemennya, atau centang Tanpa interaksi saat membagikan.`];
  return [];
}

export const CONTOH_BIASA_BAHASA = [
  '[Slide] Meet Ana | Bahasa: en-GB',
  '[Ilustrasi] matahari:Morning > buku:School > bulan:Night | gerak: lompat | teks: Satu hari bersama Ana',
  '[Info] Coba pikirkan: jam berapa kamu biasanya bangun? Ingat jawabanmu, lalu bandingkan dengan Ana. | Bahasa: id-ID',
  '[Slide] Words for the Morning | Bahasa: en-GB',
  '[Kosakata] wake up | bangun tidur | I wake up at five. | /weɪk ʌp/ | Ikon: jam',
  '[Kosakata] have breakfast | sarapan | She has breakfast with her family. | /hæv ˈbrekfəst/ | Ikon: apel',
  '[Slide] Listen to Ana | Bahasa: en-GB',
  '[Dengar] Hello, my name is Ana. I wake up at five and I go to school at half past six. | Judul: Listening 1 | Tugas: Jam berapa Ana berangkat ke sekolah? | Teks: sembunyi',
  '[Dialog] Budi: What time do you wake up, Ana? | Arti: Jam berapa kamu bangun, Ana?',
  '[Dialog] Ana: I wake up at five. | Arti: Aku bangun jam lima.',
  '[Slide] Contoh: Kalimat Pagi Ana | Bahasa: en-GB',
  '[Bacaan] Ana wakes up at five. She has breakfast at six. | Suara: ya',
  '[Penting] Untuk Ana (she), kata kerjanya memakai -s: **wakes up**. Untuk dirimu (I), tulis **wake up**. | Bahasa: id-ID',
  '[Slide] Latihan: Your Morning | Bahasa: id-ID',
  '[Langkah] Tulis di buku satu kalimat dengan **I wake up at** seperti Ana.',
  '[Langkah] Tambahkan satu kalimat dengan **I have breakfast at**.',
  '[Langkah] Baca keduanya dengan suara jelas. Selesai bila kedua kalimat memuat jam.',
  '[Slide] Rangkuman | Bahasa: id-ID',
  '[Bacaan] Kamu sudah bisa menyebutkan kegiatan pagi beserta jamnya, seperti Ana. | Suara: ya',
  '[Penting] Pakai **I wake up at** untuk dirimu dan **She wakes up at** untuk Ana.',
].join('\n');

export const CONTOH_BIASA_UMUM = [
  '[Slide] Ke Mana Air Hujan Pergi? | Bahasa: id-ID',
  '[Ilustrasi] awan:Awan > hujan:Hujan > air:Sungai | gerak: gelombang | teks: Perjalanan air di sekitar kita',
  '[Info] Coba pikirkan: setelah hujan reda, ke mana perginya genangan di halaman? Jawabannya ada di slide berikutnya.',
  '[Slide] Tiga Tahap Penting | Bahasa: id-ID',
  '[Bacaan] Panas matahari membuat air ==menguap==. Uap air naik, mendingin, lalu membentuk awan. Saat awan penuh, air turun lagi sebagai hujan. | Suara: ya',
  '[Kosakata] penguapan | perubahan air menjadi uap | Baju basah kering karena penguapan. | Ikon: matahari',
  '[Slide] Contoh: Air di Halaman Rumah | Bahasa: id-ID',
  '[Bacaan] Sepulang sekolah, Rutu melihat genangan air di halaman. Sore harinya genangan itu mengecil.',
  '[Langkah] Sebagian air meresap karena tanah memiliki celah kecil.',
  '[Langkah] Sebagian air menguap karena terkena panas matahari.',
  '[Slide] Latihan: Amati di Rumahmu | Bahasa: id-ID',
  '[Langkah] Tuang satu sendok air ke piring, lalu letakkan di tempat terkena matahari.',
  '[Langkah] Catat waktunya di buku setiap 30 menit sampai air habis.',
  '[Langkah] Tulis satu kalimat: ke mana air itu pergi? Selesai bila catatan dan kalimatmu lengkap.',
  '[Slide] Rangkuman | Bahasa: id-ID',
  '[Bacaan] Air di halaman Rutu tidak hilang. Air itu meresap ke tanah atau menguap menjadi awan. | Suara: ya',
  '[Penting] Jumlah air di bumi tetap, hanya bentuk dan tempatnya yang berubah.',
].join('\n');
