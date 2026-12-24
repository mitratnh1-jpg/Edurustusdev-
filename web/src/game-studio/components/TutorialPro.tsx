const svg = { viewBox: '0 0 96 64', className: 'w-full h-auto max-w-[120px]', 'aria-hidden': true as const, focusable: 'false' as const };

function Gambar1() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#f4f1ec" />
      <rect x="10" y="10" width="44" height="44" rx="5" fill="#fff" stroke="#e5e0da" />
      <rect x="16" y="17" width="26" height="4" rx="2" fill="#0369a1" />
      <rect x="16" y="26" width="32" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="16" y="32" width="28" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="16" y="38" width="30" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="60" y="18" width="28" height="18" rx="6" fill="#0369a1" />
      <text x="74" y="30" textAnchor="middle" fontSize="8" fontWeight="800" fill="#fff">AI</text>
      <path d="M56 27 h4" stroke="#0369a1" strokeWidth="2" />
    </svg>
  );
}

function GambarPilih() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#f4f1ec" />
      <rect x="8" y="12" width="24" height="40" rx="5" fill="#fff" stroke="#e5e0da" />
      <rect x="12" y="16" width="16" height="12" rx="3" fill="#22a653" />
      <rect x="12" y="32" width="16" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="36" y="12" width="24" height="40" rx="5" fill="#fff" stroke="#0369a1" strokeWidth="2" />
      <rect x="40" y="16" width="16" height="12" rx="3" fill="#25365a" />
      <rect x="40" y="32" width="16" height="3" rx="1.5" fill="#cbd5e1" />
      <rect x="64" y="12" width="24" height="40" rx="5" fill="#fff" stroke="#e5e0da" />
      <rect x="68" y="16" width="16" height="12" rx="3" fill="#7fd3f0" />
      <rect x="68" y="32" width="16" height="3" rx="1.5" fill="#cbd5e1" />
    </svg>
  );
}

function GambarDunia() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#7fd3f0" />
      <ellipse cx="20" cy="44" rx="13" ry="7" fill="#f6dfa8" />
      <ellipse cx="20" cy="42" rx="9" ry="4" fill="#58c06a" />
      <ellipse cx="48" cy="28" rx="13" ry="7" fill="#f6dfa8" />
      <ellipse cx="48" cy="26" rx="9" ry="4" fill="#a78bfa" />
      <ellipse cx="76" cy="42" rx="11" ry="6" fill="#f6dfa8" />
      <ellipse cx="76" cy="40" rx="7.5" ry="3.5" fill="#fb923c" />
      <path d="M22 41 q12 -16 24 -14 M52 27 q16 2 22 12" stroke="#fff" strokeWidth="2" strokeDasharray="3 3" fill="none" strokeLinecap="round" />
      <rect x="75.4" y="26" width="1.6" height="14" fill="#1b216a" />
      <path d="M77 26 h9 l-2.5 3 l2.5 3 h-9z" fill="#e5484d" />
    </svg>
  );
}

function Gambar3() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#f4f1ec" />
      <rect x="10" y="12" width="40" height="40" rx="6" fill="#fff" stroke="#e5e0da" />
      <path d="M22 32 a6 6 0 0 1 6 -6 h4 M38 32 a6 6 0 0 1 -6 6 h-4" stroke="#0369a1" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="58" y="10" width="14" height="24" rx="3" fill="#0f172a" />
      <rect x="60" y="13" width="10" height="16" rx="1" fill="#38bdf8" />
      <rect x="74" y="26" width="14" height="24" rx="3" fill="#0f172a" />
      <rect x="76" y="29" width="10" height="16" rx="1" fill="#4ade80" />
      <path d="M50 30 h7" stroke="#94a3b8" strokeWidth="2" strokeDasharray="2 2" />
    </svg>
  );
}

function Gambar4() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#f4f1ec" />
      <rect x="10" y="10" width="76" height="44" rx="5" fill="#fff" stroke="#e5e0da" />
      <rect x="16" y="16" width="64" height="5" rx="1" fill="#e0f2fe" />
      {[26, 34, 42].map(y => (
        <g key={y}>
          <rect x="16" y={y} width="26" height="4" rx="1" fill="#cbd5e1" />
          <rect x="48" y={y} width={y === 34 ? 18 : 26} height="4" rx="1" fill="#10b981" />
        </g>
      ))}
      <path d="M78 40 v8 m-3 -3 l3 3 l3 -3" stroke="#0369a1" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

const LANGKAH = [
  { judul: 'Pilih game', isi: 'Pilih jenis game, atau Petualangan Dunia untuk merangkai beberapa game dalam satu peta.', Gambar: GambarPilih },
  { judul: 'Pilih cara mengisi', isi: 'Edit manual, Isi prompt (salin prompt AI, tempel jawabannya, tekan Terapkan), atau Pakai template dari Library.', Gambar: Gambar1 },
  { judul: 'Susun dunia', isi: 'Peta tersusun otomatis dari mudah ke sulit. Atur urutan dunia, game, dan lencana, lalu Simpan.', Gambar: GambarDunia },
  { judul: 'Bagikan ke murid', isi: 'Bagikan ke murid untuk latihan, Tugas dinilai server untuk nilai resmi, atau Main Bersama untuk Ekspedisi Nusantara satu kelas.', Gambar: Gambar3 },
  { judul: 'Nilai ke Hadir', isi: 'Di Lihat hasil, pilih kelas dan kolom nilai Hadir. Nyalakan otomatis agar nilai masuk sendiri.', Gambar: Gambar4 },
];

const LANGKAH_FREE = [
  { judul: 'Pilih game 2D', isi: 'Adventure Quest, Sort & Match, Mystery Escape, atau Quiz Racing. Bisa juga Petualangan Dunia dengan level 2D.', Gambar: GambarPilih },
  { judul: 'Pilih cara mengisi', isi: 'Edit manual, Isi prompt (salin prompt AI, tempel jawabannya, tekan Terapkan), atau Pakai template. Lalu Simpan.', Gambar: Gambar1 },
  { judul: 'Coba mainkan', isi: 'Tekan Mainkan untuk mencoba sebagai murid. Ubah soal yang kurang pas sebelum dibagikan.', Gambar: GambarDunia },
  { judul: 'Isi jalur nilai', isi: 'Tekan Bagikan ke murid di kartu game atau di editor. Isi WhatsApp, email, grup kelas, atau URL Apps Script Google Spreadsheet.', Gambar: Gambar3 },
  { judul: 'Bagikan tautan', isi: 'Salin tautan murid atau tampilkan kode QR. Murid bermain di situs ini lalu mengirim nilai lewat jalur yang Anda isi.', Gambar: Gambar4 },
];

export function TutorialFree({ open = false }: { open?: boolean }) {
  return <DaftarLangkah judul="Cara pakai Paket Free (5 langkah)" langkah={LANGKAH_FREE} open={open} />;
}

export function TutorialPro({ open = false }: { open?: boolean }) {
  return <DaftarLangkah judul="Cara pakai paket PRO (5 langkah)" langkah={LANGKAH} open={open} />;
}

function DaftarLangkah({ judul: judulDaftar, langkah, open }: { judul: string; langkah: typeof LANGKAH; open: boolean }) {
  return (
    <details className="gs-card p-4" open={open}>
      <summary className="cursor-pointer text-sm font-bold text-[#080b14]">{judulDaftar}</summary>
      <ol className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {langkah.map(({ judul, isi, Gambar }, i) => (
          <li key={judul} className="gs-sand p-3 flex flex-col gap-2 min-w-0">
            <Gambar />
            <span className="text-sm font-extrabold">{i + 1}. {judul}</span>
            <span className="text-xs text-zinc-700 break-words">{isi}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
