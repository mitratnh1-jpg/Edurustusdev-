import React from 'react';
import { CONTOH_KAYA, DAFTAR_GERAK, TEMPLAT_SISIP } from '../materi/utils/slideKaya';
import { NAMA_IKON_SVG } from '../materi/utils/ikonIlustrasi';

/** Tombol-tombol kecil untuk menyisipkan contoh baris format slide ke isi slide. Guru tinggal mengganti teks contohnya. */
export const PenyisipKaya: React.FC<{ onSisip: (baris: string[]) => void; nomor: number }> = ({ onSisip, nomor }) => (
  <div className="space-y-1" role="group" aria-label={`Sisipkan elemen ke slide ${nomor}`}>
    <span className="text-xs font-semibold">Sisipkan elemen (bacaan, kosakata bersuara, listening, dialog, ilustrasi bergerak)</span>
    <div className="flex flex-wrap gap-1.5">
      {TEMPLAT_SISIP.map((t) => (
        <button
          key={t.kode}
          type="button"
          title={t.ket}
          onClick={() => onSisip(t.baris)}
          className="h-9 px-3 rounded-full border-2 border-stone-900 bg-white hover:bg-[#FEF08A] text-xs font-semibold"
        >
          + {t.nama}
        </button>
      ))}
    </div>
  </div>
);

/** Panduan singkat format teks sederhana. Dipakai di panel "Buat slide dengan AI". */
export const PanduanKaya: React.FC = () => (
  <details className="text-xs">
    <summary className="cursor-pointer font-semibold">Panduan format teks sederhana (bisa ditulis sendiri tanpa AI)</summary>
    <div className="space-y-2 mt-1">
      <p>Satu baris = satu elemen. Awali dengan penanda dalam kurung siku. Baris tanpa penanda tetap menjadi poin atau bacaan biasa. Format ini juga bisa dipakai di kolom Excel <b>Materi Lampiran</b> dan <b>Apersepsi dan Pemantik</b>.</p>
      <ul className="list-disc pl-5 space-y-0.5">
        <li><code>[Slide] Judul</code>: memulai slide baru</li>
        <li><code>[Bacaan] paragraf</code>: paragraf rapi. <code>**tebal**</code>, <code>==sorot==</code>, <code>__miring__</code>. Tambah <code>| Suara: ya</code> agar bacaan bisa didengarkan</li>
        <li><code>[Kosakata] kata | arti | contoh | /ucapan/ | Ikon: apel</code>: kartu kata dengan tombol suara</li>
        <li><code>[Dengar] teks dibacakan | Judul: ... | Tugas: ... | Teks: sembunyi</code>: listening; teks muncul bila murid menekan tombol</li>
        <li><code>[Dialog] Ana: Hello!</code>: gelembung percakapan, tiap ujaran bisa didengar</li>
        <li><code>[Ilustrasi] matahari:Cahaya &gt; tumbuhan:Tumbuh | gerak: melayang | teks: keterangan</code>: tanda <code>&gt;</code> = alur berpanah, koma = kumpulan</li>
        <li><code>[Info]</code>, <code>[Tips]</code>, <code>[Penting]</code>, <code>[K3]</code>: kotak catatan. <code>[Langkah]</code>: daftar bernomor</li>
        <li><code>[Jajak] Pertanyaan | pilihan | pilihan | Pilih: banyak | Kunci: B | Grafik: lingkaran</code>: Jajak Pendapat. Tanpa pilihan, tulis <code>| Jenis: setuju</code>, <code>benar-salah</code>, <code>ya-tidak</code>, <code>skala</code>, atau <code>paham</code></li>
        <li><code>[Terbuka] Pertanyaan</code>: Jawaban Terbuka (maks. 280 karakter, 2 jawaban per murid). <code>[Curah] Pertanyaan</code>: Curah Pendapat, ide murid tampil sebagai awan kata. Hasil langsung tampil saat guru PRO memulai sesi Interaksi Kelas</li>
        <li><code>| Bahasa: id-ID</code> pada baris atau pada <code>[Slide]</code> mengubah bahasa suara (bawaan en-US)</li>
      </ul>
      <p><b>Gerak ilustrasi:</b> {DAFTAR_GERAK.join(', ')}. <b>Ukuran:</b> <code>| ukuran: besar</code> (kecil, sedang, besar).</p>
      <p><b>Ikon bawaan:</b> {NAMA_IKON_SVG.join(', ')}. Benda lain bisa ditulis namanya (sepeda, kucing, nasi, mikroskop, ...) atau langsung emoji.</p>
      <details><summary className="cursor-pointer font-semibold">Contoh lengkap</summary>
        <pre className="whitespace-pre-wrap break-words bg-stone-100 p-2 rounded text-[11px] max-h-60 overflow-auto">{CONTOH_KAYA}</pre>
      </details>
    </div>
  </details>
);
