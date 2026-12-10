import React from 'react';
import { Globe } from 'lucide-react';

const LANGKAH: { judul: string; isi: React.ReactNode }[] = [
  {
    judul: 'Pastikan Format keluaran = C',
    isi: (
      <>
        Di formulir (bagian <b>A.7 Format Keluaran</b>) pilih <b>C. HTML Interaktif Satu File</b>. Ini sudah menjadi
        pilihan bawaan. Prompt otomatis memuat <b>aturan teknis Blogger</b>: hasil berupa satu blok (div, style,
        script) tanpa tag html/head/body, dan JavaScript hanya memakai karakter ASCII.
      </>
    ),
  },
  {
    judul: 'Salin prompt ke AI',
    isi: (
      <>
        Tempel ke <b>Claude ai</b> (claude.ai). Minta hasil sebagai <b>satu blok siap tempel</b>. Jika Claude ai tidak bisa
        menjalankan kode, minta ia menulis emoji dan simbol sebagai <code>\uXXXX</code>.
      </>
    ),
  },
  {
    judul: 'Tempel di blogger.com',
    isi: (
      <>
        Buka blogger.com → <b>Entri baru</b> (atau <b>Laman baru</b> untuk tautan tetap) → ubah editor ke{' '}
        <b>Tampilan HTML</b> → tempel seluruh blok → <b>Terbitkan</b>. Setelah menempel, jangan pindah kembali ke
        Tampilan Penulisan karena Blogger bisa mengubah kode.
      </>
    ),
  },
  {
    judul: 'Salin tautan hasil terbit',
    isi: (
      <>
        Buka postingan yang sudah terbit, salin alamatnya, lalu tempel di panel <b>“Hubungkan hasil materi ke RPP”</b>{' '}
        di bawah. Tautan itu otomatis masuk Lampiran 1.
      </>
    ),
  },
  {
    judul: 'Gambar dan video',
    isi: (
      <>
        Unggah gambar langsung di editor Blogger agar alamatnya berupa blogger.googleusercontent.com; ukuran{' '}
        <code>/s800/</code> sudah cukup. Video dipasang lewat YouTube (embed). Untuk versi cetak, gambar atau
        thumbnail video diunggah di Langkah 2.
      </>
    ),
  },
];

/** Penjelasan Langkah 2 bila satu-satunya media pembelajaran yang dipakai adalah blogger.com. */
export const BloggerGuide: React.FC = () => (
  <details className="rt-card-sand no-print group" open>
    <summary className="cursor-pointer list-none px-4 py-3 flex items-center gap-3">
      <span className="w-8 h-8 rounded-lg bg-[#080B14] text-[#38BDF8] flex items-center justify-center shrink-0">
        <Globe className="w-4 h-4" />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block font-semibold text-sm text-neutral-900">Hanya memakai blogger.com untuk media pembelajaran?</span>
        <span className="block text-xs text-neutral-600">
          Ikuti 5 langkah ini agar kode dari AI tampil benar di Blogger.
        </span>
      </span>
      <span className="rt-label group-open:hidden">Buka</span>
      <span className="rt-label hidden group-open:inline">Tutup</span>
    </summary>
    <div className="px-4 pb-4">
      <ol className="grid gap-x-6 gap-y-3 md:grid-cols-2 text-[13px] text-neutral-700 leading-relaxed">
        {LANGKAH.map((l, i) => (
          <li key={l.judul} className="flex gap-3">
            <span className="font-mono text-xs text-[#0369A1] pt-0.5 shrink-0">{String(i + 1).padStart(2, '0')}</span>
            <span>
              <span className="block font-semibold text-neutral-900">{l.judul}</span>
              {l.isi}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-neutral-600 border-t border-[#e5e0da] pt-3">
        Mengapa memakai satu blok? Blogger tidak menerima file HTML utuh; bagian html, head, dan body akan dibuang.
        Karena itu kode hanya boleh berupa satu blok yang berdiri sendiri.
      </p>
    </div>
  </details>
);
