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

function Gambar2() {
  return (
    <svg {...svg}>
      <rect width="96" height="64" rx="10" fill="#f4f1ec" />
      <rect x="10" y="10" width="76" height="34" rx="5" fill="#fff" stroke="#e5e0da" />
      <text x="16" y="21" fontSize="6" fontFamily="monospace" fill="#475569">1. Soal...</text>
      <text x="16" y="29" fontSize="6" fontFamily="monospace" fill="#047857">- [x] benar</text>
      <text x="16" y="37" fontSize="6" fontFamily="monospace" fill="#475569">- [ ] pilihan</text>
      <rect x="54" y="48" width="32" height="10" rx="5" fill="#0369a1" />
      <text x="70" y="55.5" textAnchor="middle" fontSize="6" fontWeight="700" fill="#fff">Simpan</text>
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
  { judul: 'Isi materi', isi: 'Di Editor, isi mata pelajaran, kelas, dan materi. Salin prompt AI ke ChatGPT, Gemini, atau AI lain.', Gambar: Gambar1 },
  { judul: 'Tempel dan simpan', isi: 'Tempel jawaban AI (format Markdown) lalu tekan Terapkan. Periksa soal, kemudian Simpan.', Gambar: Gambar2 },
  { judul: 'Bagikan ke murid', isi: 'Buat tautan tugas bertoken untuk dikerjakan kapan saja, atau buka Ruang Kelas untuk main bersama.', Gambar: Gambar3 },
  { judul: 'Lihat nilai', isi: 'Nilai dihitung server. Buka Lihat hasil di tautan tugas atau Laporan, lalu unduh CSV.', Gambar: Gambar4 },
];

export function TutorialPro({ open = false }: { open?: boolean }) {
  return (
    <details className="gs-card p-4" open={open}>
      <summary className="cursor-pointer text-sm font-bold text-[#080b14]">Cara pakai paket PRO (4 langkah)</summary>
      <ol className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {LANGKAH.map(({ judul, isi, Gambar }, i) => (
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
