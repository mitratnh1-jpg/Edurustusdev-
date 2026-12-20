interface CardArtworkProps {
  label: string;
  id?: string;
  className?: string;
}

export type ArenaTheme = 'lab' | 'wood' | 'nature' | 'chalk';

export interface CategoryVisual {
  id: string;
  rim: string;
  top: string;
  bayBg: string;
  bayBorder: string;
  headerBg: string;
  glow: string;
  chipBg: string;
  chipText: string;
  icon: 'network' | 'user' | 'leaf' | 'flask' | 'coins' | 'book' | 'shield' | 'layers';
}

function hashText(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function matchArtKind(label: string): string {
  const s = label.toLowerCase();
  if (/router|mikrotik|gateway/.test(s)) return 'router';
  if (/modem|ont|isp/.test(s)) return 'modem';
  if (/switch|hub/.test(s)) return 'switch';
  if (/access\s*point|wi[\s-]?fi|hotspot|wireless|antena|nirkabel/.test(s)) return 'wifi';
  if (/printer|cetak|scanner/.test(s)) return 'printer';
  if (/laptop|notebook|komputer|\bpc\b|desktop|monitor/.test(s)) return 'laptop';
  if (/server|hosting|rak\s*server|data\s*center|database/.test(s)) return 'server';
  if (/kabel|utp|fiber|rj45|\blan\b|patch/.test(s)) return 'cable';
  if (/firewall|keamanan|security|enkripsi|password|kunci/.test(s)) return 'firewall';
  if (/smartphone|\bhp\b|ponsel|tablet|android|gawai/.test(s)) return 'phone';
  if (/cloud|awan|internet|online|web/.test(s)) return 'cloud';
  if (/flashdisk|\busb\b|harddisk|ssd|memori|ram|simpan|storage/.test(s)) return 'storage';
  if (/atom|molekul|elektron|proton|unsur/.test(s)) return 'atom';
  if (/larutan|kimia|reaksi|asam|basa|lab|eksperimen|tabung/.test(s)) return 'beaker';
  if (/tumbuhan|daun|pohon|fotosintesis|akar|bunga|flora|tanaman/.test(s)) return 'leaf';
  if (/hewan|satwa|fauna|mamalia|burung|ikan|serangga|kucing|sapi/.test(s)) return 'animal';
  if (/listrik|magnet|volt|ampere|arus|daya|baterai|energi/.test(s)) return 'magnet';
  if (/planet|bintang|bumi|bulan|tata\s*surya|orbit|galaksi/.test(s)) return 'planet';
  if (/matahari|panas|suhu|kalor|cahaya|surya/.test(s)) return 'sun';
  if (/air|sungai|laut|hujan|siklus|uap|es/.test(s)) return 'water';
  if (/uang|rupiah|kas|debit|kredit|modal|laba|rugi|biaya|ekonomi|saldo|bank|pajak|tabung/.test(s)) return 'coins';
  if (/angka|hitung|tambah|kurang|kali|bagi|rumus|aljabar|geometri|pecahan|bilangan|kalkulator/.test(s)) return 'calculator';
  if (/grafik|diagram|statistik|data|persen|rasio|tabel/.test(s)) return 'chart';
  if (/buku|baca|cerita|puisi|kata|kalimat|paragraf|bahasa|huruf|novel/.test(s)) return 'book';
  if (/sejarah|kerajaan|naskah|artefak|proklamasi|budaya|tradisi|pahlawan/.test(s)) return 'scroll';
  if (/peta|benua|negara|provinsi|pulau|geografi|globe|dunia/.test(s)) return 'globe';
  if (/arah|kompas|utara|selatan|navigasi/.test(s)) return 'compass';
  if (/juara|prestasi|menang|hadiah|piala/.test(s)) return 'trophy';
  if (/lampu|ide|solusi|kreatif/.test(s)) return 'bulb';
  const fallbacks = ['chip', 'flask', 'gem', 'gear', 'shield', 'compass'];
  return fallbacks[hashText(s) % fallbacks.length];
}

export function detectArenaTheme(title: string, categories: string[], gameTheme: string): ArenaTheme {
  const joined = `${title} ${categories.join(' ')}`.toLowerCase();
  if (/jaringan|komputer|informatika|perangkat|tik|coding|hardware|software|elektronik|robot|sinyal|wifi|router/.test(joined)) {
    return 'lab';
  }
  if (/ipa|biologi|tumbuhan|hewan|ekosistem|alam|hutan|kimia|fisika|energi|cuaca|bumi/.test(joined)) {
    return 'nature';
  }
  if (/bahasa|sastra|kata|kalimat|sejarah|budaya|pkn|agama|menulis|membaca/.test(joined)) {
    return 'chalk';
  }
  if (gameTheme === 'sains' || gameTheme === 'luar-angkasa') return 'lab';
  if (gameTheme === 'hutan' || gameTheme === 'pantai') return 'nature';
  return 'wood';
}

const STATION_PRESETS: Omit<CategoryVisual, 'id' | 'icon'>[] = [
  {
    rim: '#0284c7',
    top: '#66c9f5',
    bayBg: 'linear-gradient(180deg, #e6f7ff 0%, #c8eeff 100%)',
    bayBorder: '#0ea5e9',
    headerBg: 'linear-gradient(180deg, #38bdf8 0%, #0284c7 100%)',
    glow: 'rgba(102, 201, 245, 0.55)',
    chipBg: '#0284c7',
    chipText: '#ffffff',
  },
  {
    rim: '#059669',
    top: '#73ddb5',
    bayBg: 'linear-gradient(180deg, #e2fbf0 0%, #bef5dd 100%)',
    bayBorder: '#10b981',
    headerBg: 'linear-gradient(180deg, #34d399 0%, #059669 100%)',
    glow: 'rgba(115, 221, 181, 0.55)',
    chipBg: '#059669',
    chipText: '#ffffff',
  },
  {
    rim: '#d97706',
    top: '#ffd66b',
    bayBg: 'linear-gradient(180deg, #fff8dc 0%, #ffe9a8 100%)',
    bayBorder: '#f59e0b',
    headerBg: 'linear-gradient(180deg, #fbbf24 0%, #d97706 100%)',
    glow: 'rgba(255, 214, 107, 0.55)',
    chipBg: '#b45309',
    chipText: '#ffffff',
  },
  {
    rim: '#7c3aed',
    top: '#b9a2f7',
    bayBg: 'linear-gradient(180deg, #f3eeff 0%, #e1d6fe 100%)',
    bayBorder: '#8b5cf6',
    headerBg: 'linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%)',
    glow: 'rgba(185, 162, 247, 0.55)',
    chipBg: '#6d28d9',
    chipText: '#ffffff',
  },
  {
    rim: '#e11d48',
    top: '#ff8c79',
    bayBg: 'linear-gradient(180deg, #fff0ec 0%, #ffd6ce 100%)',
    bayBorder: '#fb7185',
    headerBg: 'linear-gradient(180deg, #ff8c79 0%, #e11d48 100%)',
    glow: 'rgba(255, 140, 121, 0.55)',
    chipBg: '#be123c',
    chipText: '#ffffff',
  },
  {
    rim: '#0f766e',
    top: '#5eead4',
    bayBg: 'linear-gradient(180deg, #e0fcf7 0%, #bcf7ed 100%)',
    bayBorder: '#14b8a6',
    headerBg: 'linear-gradient(180deg, #2dd4bf 0%, #0f766e 100%)',
    glow: 'rgba(94, 234, 212, 0.55)',
    chipBg: '#0f766e',
    chipText: '#ffffff',
  },
];

export interface CardFrameTheme {
  bg: string;
  border: string;
  lip: string;
  badgeBg: string;
  badgeText: string;
  stageBg: string;
}

const CARD_THEMES: CardFrameTheme[] = [
  {
    bg: 'linear-gradient(180deg, #ffffff 0%, #e0f5ff 100%)',
    border: '#66c9f5',
    lip: '#0284c7',
    badgeBg: '#ffd66b',
    badgeText: '#451a03',
    stageBg: '#f0faff',
  },
  {
    bg: 'linear-gradient(180deg, #ffffff 0%, #dffbf0 100%)',
    border: '#73ddb5',
    lip: '#059669',
    badgeBg: '#ffd66b',
    badgeText: '#451a03',
    stageBg: '#effdf7',
  },
  {
    bg: 'linear-gradient(180deg, #ffffff 0%, #fff4d1 100%)',
    border: '#ffd66b',
    lip: '#d97706',
    badgeBg: '#66c9f5',
    badgeText: '#082f49',
    stageBg: '#fffbeb',
  },
  {
    bg: 'linear-gradient(180deg, #ffffff 0%, #f1ecff 100%)',
    border: '#b9a2f7',
    lip: '#7c3aed',
    badgeBg: '#ffd66b',
    badgeText: '#451a03',
    stageBg: '#f8f5ff',
  },
  {
    bg: 'linear-gradient(180deg, #ffffff 0%, #ffebe7 100%)',
    border: '#ff8c79',
    lip: '#e11d48',
    badgeBg: '#ffd66b',
    badgeText: '#451a03',
    stageBg: '#fff5f3',
  },
];

export function getCardFrameTheme(seedText: string): CardFrameTheme {
  return CARD_THEMES[hashText(seedText) % CARD_THEMES.length];
}

export function ArenaBackdrop({ theme }: { theme: ArenaTheme }) {
  const hillA = theme === 'nature' ? '#73ddb5' : theme === 'chalk' ? '#c6b5fa' : theme === 'wood' ? '#ffd66b' : '#73ddb5';
  const hillB = theme === 'nature' ? '#49c79a' : theme === 'chalk' ? '#9ee2cc' : theme === 'wood' ? '#ffbc5e' : '#57d3e8';
  const orb = theme === 'wood' ? '#ff8c79' : '#ffd66b';

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
      <div
        className="absolute -top-20 -right-16 w-64 h-64 rounded-full opacity-45"
        style={{ background: `radial-gradient(circle, ${orb} 0%, transparent 72%)` }}
      />
      <div
        className="absolute top-12 -left-16 w-56 h-56 rounded-full opacity-40"
        style={{ background: 'radial-gradient(circle, #66c9f5 0%, transparent 72%)' }}
      />
      <svg
        viewBox="0 0 1200 220"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-36 sm:h-48 opacity-80"
      >
        <path
          d="M0 120 Q210 38 430 112 T860 96 T1200 118 L1200 220 L0 220 Z"
          fill={hillA}
        />
        <path
          d="M0 156 Q280 96 560 150 T1200 132 L1200 220 L0 220 Z"
          fill={hillB}
        />
      </svg>
      <svg
        viewBox="0 0 160 72"
        className="gs-cloud-drift absolute top-14 left-[6%] w-24 sm:w-32 opacity-85"
      >
        <path d="M30 56h96a18 18 0 0 0 2-35.8A26 26 0 0 0 78 16a20 20 0 0 0-48 16 14 14 0 0 0 0 24Z" fill="#ffffff" />
      </svg>
      <svg
        viewBox="0 0 160 72"
        className="gs-cloud-drift-slow absolute top-20 right-[8%] w-28 sm:w-36 opacity-75"
      >
        <path d="M26 56h104a16 16 0 0 0 3-31.8A24 24 0 0 0 86 14a22 22 0 0 0-44 16 14 14 0 0 0-16 26Z" fill="#ffffff" />
      </svg>
      <div className="gs-float-soft absolute top-[24%] left-[4%] w-5 h-5 rounded-full bg-[#ffd66b] border-2 border-white shadow-sm opacity-80" />
      <div className="gs-float-soft-alt absolute top-[32%] right-[5%] w-4 h-4 rounded-md rotate-12 bg-[#ff8c79] border-2 border-white shadow-sm opacity-80" />
      <div className="gs-float-soft absolute bottom-[28%] left-[7%] w-4 h-4 rounded-full bg-[#b9a2f7] border-2 border-white shadow-sm opacity-75" />
      <div className="gs-float-soft-alt absolute bottom-[34%] right-[7%] w-5 h-5 rounded-full bg-[#73ddb5] border-2 border-white shadow-sm opacity-75" />
    </div>
  );
}

export function getCategoryVisual(label: string, idx: number): CategoryVisual {
  const s = label.toLowerCase();
  const preset = STATION_PRESETS[idx % STATION_PRESETS.length];
  let icon: CategoryVisual['icon'] = 'layers';
  if (/jaringan|server|koneksi|network|hardware|infra|router/.test(s)) icon = 'network';
  else if (/pengguna|client|klien|user|output|input|akhir|konsumen/.test(s)) icon = 'user';
  else if (/alam|tumbuhan|hewan|hayati|biotik|hijau|daun/.test(s)) icon = 'leaf';
  else if (/kimia|fisika|lab|energi|cair|gas|padat/.test(s)) icon = 'flask';
  else if (/uang|debit|kredit|aset|modal|beban|pendapatan/.test(s)) icon = 'coins';
  else if (/kata|kalimat|benda|kerja|sifat|teks|sastra/.test(s)) icon = 'book';
  else if (/aman|benar|halal|baik|positif|lindung/.test(s)) icon = 'shield';
  return { id: `station-${idx}`, ...preset, icon };
}

export function StationBadge({ icon, className = 'w-5 h-5' }: { icon: CategoryVisual['icon']; className?: string }) {
  if (icon === 'network') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <rect x="3" y="16" width="22" height="8" rx="2.5" fill="#ffffff" />
        <circle cx="8" cy="20" r="1.4" fill="#0ea5e9" />
        <circle cx="12.5" cy="20" r="1.4" fill="#22c55e" />
        <rect x="16" y="19" width="6" height="2" rx="1" fill="#0f172a" opacity="0.3" />
        <path d="M9 12a7 7 0 0 1 10 0" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M5.5 8.5a12 12 0 0 1 17 0" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="14" y1="16" x2="14" y2="12.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (icon === 'user') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <rect x="4" y="6" width="20" height="13" rx="2.5" fill="#ffffff" />
        <rect x="6.5" y="8.5" width="15" height="8" rx="1.2" fill="#34d399" />
        <path d="M2 22h24l-2.2-3H4.2L2 22Z" fill="#e2e8f0" />
        <circle cx="14" cy="12.5" r="2.2" fill="#ffffff" />
      </svg>
    );
  }
  if (icon === 'leaf') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <path d="M6 22C6 12 12 5 22 5c0 10-7 17-16 17Z" fill="#ffffff" />
        <path d="M8 20c3-4 7-8 11-11" stroke="#059669" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (icon === 'flask') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <path d="M11 4h6v6l5 10a2.5 2.5 0 0 1-2.2 3.6H8.2A2.5 2.5 0 0 1 6 20l5-10V4Z" fill="#ffffff" />
        <path d="M8.8 18h10.4l1.5 3a1 1 0 0 1-.9 1.4H8.2a1 1 0 0 1-.9-1.4l1.5-3Z" fill="#38bdf8" />
        <rect x="9.5" y="3" width="9" height="2.4" rx="1.2" fill="#fef08a" />
      </svg>
    );
  }
  if (icon === 'coins') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <ellipse cx="14" cy="20" rx="8.5" ry="3.5" fill="#fde68a" />
        <ellipse cx="14" cy="15.5" rx="8.5" ry="3.5" fill="#facc15" />
        <ellipse cx="14" cy="11" rx="8.5" ry="3.5" fill="#ffffff" />
        <circle cx="14" cy="11" r="1.8" fill="#d97706" />
      </svg>
    );
  }
  if (icon === 'book') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <path d="M4 7c3.5-1.5 7-1 10 1 3-2 6.5-2.5 10-1v14c-3.5-1.5-7-1-10 1-3-2-6.5-2.5-10-1V7Z" fill="#ffffff" />
        <line x1="14" y1="8" x2="14" y2="22" stroke="#64748b" strokeWidth="1.8" />
      </svg>
    );
  }
  if (icon === 'shield') {
    return (
      <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
        <path d="M14 3 5 7v7c0 5.5 3.8 9.7 9 11 5.2-1.3 9-5.5 9-11V7l-9-4Z" fill="#ffffff" />
        <path d="m10.2 14.2 2.6 2.6 5-5.4" stroke="#059669" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <polygon points="14,4 25,10 14,16 3,10" fill="#ffffff" />
      <path d="m3 15 11 6 11-6" stroke="#fde68a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m3 19.5 11 5.5 11-5.5" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CardArtwork({ label, id = '', className = 'w-full h-full' }: CardArtworkProps) {
  const kind = matchArtKind(label || id);

  switch (kind) {
    case 'router':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <path d="M36 22a16 16 0 0 1 24 0" fill="none" stroke="#0284c7" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M41 28a9 9 0 0 1 14 0" fill="none" stroke="#38bdf8" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="24" y="18" width="4.5" height="26" rx="2.2" fill="#334155" transform="rotate(-12 24 18)" />
          <rect x="67" y="18" width="4.5" height="26" rx="2.2" fill="#334155" transform="rotate(12 71 18)" />
          <ellipse cx="48" cy="59" rx="34" ry="5" fill="#0c4a6e" opacity="0.16" />
          <rect x="16" y="40" width="64" height="19" rx="6" fill="#0f172a" />
          <rect x="18" y="42" width="60" height="8" rx="3.5" fill="#1e293b" />
          <circle cx="28" cy="50" r="3" fill="#22c55e" />
          <circle cx="38" cy="50" r="3" fill="#38bdf8" />
          <circle cx="48" cy="50" r="3" fill="#facc15" />
          <rect x="57" y="47.5" width="16" height="5" rx="2" fill="#334155" />
        </svg>
      );

    case 'modem':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#dbeafe" />
          <ellipse cx="48" cy="60" rx="30" ry="5" fill="#1e3a8a" opacity="0.16" />
          <path d="M48 16v18" stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
          <circle cx="48" cy="15" r="4" fill="#0284c7" />
          <rect x="20" y="32" width="56" height="26" rx="7" fill="#1e293b" />
          <rect x="22" y="34" width="52" height="10" rx="4" fill="#334155" />
          <rect x="26" y="48" width="22" height="5" rx="2.5" fill="#0f172a" />
          <circle cx="30" cy="50.5" r="2.2" fill="#4ade80" />
          <circle cx="37" cy="50.5" r="2.2" fill="#38bdf8" />
          <circle cx="44" cy="50.5" r="2.2" fill="#fbbf24" />
          <rect x="55" y="46" width="14" height="7" rx="2" fill="#0284c7" />
        </svg>
      );

    case 'switch':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#cffafe" />
          <ellipse cx="48" cy="57" rx="36" ry="5" fill="#164e63" opacity="0.16" />
          <rect x="14" y="29" width="68" height="26" rx="6" fill="#0f172a" />
          <rect x="16" y="31" width="64" height="6" rx="2.5" fill="#1e293b" />
          {[20, 31, 42, 53, 64].map((x, i) => (
            <g key={x}>
              <rect x={x} y="40" width="8" height="8" rx="1.5" fill={i % 2 === 0 ? '#0ea5e9' : '#334155'} />
              <circle cx={x + 4} cy="37.2" r="1.7" fill={i < 4 ? '#4ade80' : '#facc15'} />
            </g>
          ))}
          <path d="M31 23h34m-6-5 6 5-6 5" fill="none" stroke="#0e7490" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'wifi':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <path d="M22 33a36 36 0 0 1 52 0" fill="none" stroke="#0284c7" strokeWidth="5" strokeLinecap="round" />
          <path d="M31 43a23 23 0 0 1 34 0" fill="none" stroke="#0ea5e9" strokeWidth="5" strokeLinecap="round" />
          <path d="M40 52a11 11 0 0 1 16 0" fill="none" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <circle cx="48" cy="59" r="6" fill="#0f172a" />
          <circle cx="48" cy="59" r="2.6" fill="#38bdf8" />
        </svg>
      );

    case 'printer':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef3c7" />
          <rect x="29" y="15" width="38" height="19" rx="3" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <rect x="18" y="30" width="60" height="23" rx="7" fill="#334155" />
          <rect x="20" y="32" width="56" height="8" rx="3" fill="#475569" />
          <circle cx="67" cy="40" r="2.8" fill="#4ade80" />
          <rect x="28" y="45" width="40" height="18" rx="3" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="35" y="50" width="26" height="3" rx="1.5" fill="#0284c7" />
          <rect x="35" y="55" width="18" height="3" rx="1.5" fill="#94a3b8" />
        </svg>
      );

    case 'laptop':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#d1fae5" />
          <ellipse cx="48" cy="60" rx="35" ry="4.5" fill="#064e3b" opacity="0.16" />
          <rect x="22" y="17" width="52" height="33" rx="5" fill="#0f172a" />
          <rect x="26" y="21" width="44" height="25" rx="2.5" fill="#38bdf8" />
          <path d="M26 39 39 27l9 8 8-7 14 11v7H26v-7Z" fill="#0284c7" />
          <circle cx="58" cy="27" r="3.5" fill="#fef08a" />
          <path d="M14 52h68l-5 8H19l-5-8Z" fill="#334155" />
          <rect x="40" y="53.5" width="16" height="3" rx="1.5" fill="#64748b" />
        </svg>
      );

    case 'server':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e2e8f0" />
          <rect x="26" y="15" width="44" height="47" rx="6" fill="#0f172a" />
          {[20, 34, 48].map((y, i) => (
            <g key={y}>
              <rect x="30" y={y} width="36" height="10" rx="3" fill="#1e293b" />
              <circle cx="36" cy={y + 5} r="2.2" fill={i === 1 ? '#facc15' : '#4ade80'} />
              <circle cx="43" cy={y + 5} r="2.2" fill="#38bdf8" />
              <rect x="50" y={y + 3.5} width="12" height="3" rx="1.5" fill="#475569" />
            </g>
          ))}
        </svg>
      );

    case 'cable':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ffedd5" />
          <path d="M22 50c12 10 22-24 38-20 8 2 12 10 14 14" fill="none" stroke="#ea580c" strokeWidth="6" strokeLinecap="round" />
          <rect x="15" y="42" width="14" height="14" rx="3" fill="#0f172a" />
          <rect x="17" y="45" width="10" height="3" rx="1" fill="#fbbf24" />
          <rect x="67" y="38" width="14" height="14" rx="3" fill="#0f172a" />
          <rect x="69" y="41" width="10" height="3" rx="1" fill="#fbbf24" />
        </svg>
      );

    case 'firewall':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ffe4e6" />
          <path d="M48 15 24 24v16c0 13 10 22 24 26 14-4 24-13 24-26V24L48 15Z" fill="#e11d48" />
          <path d="M48 21 30 28v12c0 9 7 16 18 20 11-4 18-11 18-20V28L48 21Z" fill="#fb7185" />
          <rect x="40" y="37" width="16" height="14" rx="3" fill="#ffffff" />
          <path d="M43 37v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#ffffff" strokeWidth="3.5" />
          <circle cx="48" cy="44" r="2.2" fill="#be123c" />
        </svg>
      );

    case 'phone':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ede9fe" />
          <rect x="33" y="13" width="30" height="50" rx="6" fill="#0f172a" />
          <rect x="36" y="18" width="24" height="36" rx="3" fill="#7c3aed" />
          <rect x="40" y="23" width="16" height="10" rx="2" fill="#ddd6fe" />
          <rect x="40" y="37" width="7" height="7" rx="1.5" fill="#fbbf24" />
          <rect x="49" y="37" width="7" height="7" rx="1.5" fill="#34d399" />
          <circle cx="48" cy="58.5" r="2" fill="#94a3b8" />
        </svg>
      );

    case 'cloud':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <path d="M29 53h38a12 12 0 0 0 2-23.8A16 16 0 0 0 38 25a13 13 0 0 0-9 28Z" fill="#0284c7" />
          <path d="M31 50h34a9 9 0 0 0 1-17.9A13 13 0 0 0 41 28a10 10 0 0 0-10 22Z" fill="#38bdf8" />
          <path d="M48 33v13m-5-5 5 5 5-5" fill="none" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'storage':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ccfbf1" />
          <rect x="33" y="15" width="30" height="46" rx="6" fill="#0f766e" />
          <rect x="37" y="19" width="22" height="16" rx="3" fill="#ffffff" />
          <rect x="42" y="23" width="4" height="8" rx="1" fill="#f59e0b" />
          <rect x="50" y="23" width="4" height="8" rx="1" fill="#f59e0b" />
          <circle cx="48" cy="48" r="5.5" fill="#2dd4bf" />
          <circle cx="48" cy="48" r="2.2" fill="#0f172a" />
        </svg>
      );

    case 'atom':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <ellipse cx="48" cy="38" rx="28" ry="11" fill="none" stroke="#0284c7" strokeWidth="3" transform="rotate(30 48 38)" />
          <ellipse cx="48" cy="38" rx="28" ry="11" fill="none" stroke="#7c3aed" strokeWidth="3" transform="rotate(-30 48 38)" />
          <ellipse cx="48" cy="38" rx="28" ry="11" fill="none" stroke="#059669" strokeWidth="3" />
          <circle cx="48" cy="38" r="7" fill="#f59e0b" />
          <circle cx="24" cy="38" r="3.5" fill="#0284c7" />
        </svg>
      );

    case 'beaker':
    case 'flask':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#d1fae5" />
          <path d="M40 16h16v14l14 27a5 5 0 0 1-4.4 7.3H30.4A5 5 0 0 1 26 57l14-27V16Z" fill="#ffffff" stroke="#0f766e" strokeWidth="3" />
          <path d="M33 44h30l6 12a2 2 0 0 1-1.8 3H28.8a2 2 0 0 1-1.8-3l6-12Z" fill="#10b981" />
          <circle cx="42" cy="51" r="3" fill="#a7f3d0" />
          <circle cx="53" cy="54" r="2.2" fill="#a7f3d0" />
          <circle cx="49" cy="24" r="3" fill="#34d399" />
          <rect x="37" y="13" width="22" height="5" rx="2.5" fill="#0f766e" />
        </svg>
      );

    case 'leaf':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#dcfce7" />
          <path d="M26 57C24 31 40 16 70 15c0 28-16 44-44 42Z" fill="#16a34a" />
          <path d="M29 54c10-12 22-24 36-35" fill="none" stroke="#bbf7d0" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M42 41 38 30m11 6 12 2" fill="none" stroke="#bbf7d0" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'animal':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef3c7" />
          <circle cx="34" cy="30" r="6" fill="#92400e" />
          <circle cx="48" cy="24" r="6" fill="#92400e" />
          <circle cx="62" cy="30" r="6" fill="#92400e" />
          <ellipse cx="48" cy="46" rx="16" ry="13" fill="#d97706" />
          <ellipse cx="48" cy="49" rx="10" ry="7" fill="#fef3c7" />
        </svg>
      );

    case 'magnet':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fee2e2" />
          <path d="M30 22v22a18 18 0 0 0 36 0V22" fill="none" stroke="#dc2626" strokeWidth="11" strokeLinecap="butt" />
          <rect x="24.5" y="16" width="11" height="10" rx="2" fill="#e2e8f0" />
          <rect x="60.5" y="16" width="11" height="10" rx="2" fill="#0284c7" />
          <path d="m48 16-4 9h6l-3 9" fill="none" stroke="#f59e0b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'planet':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ede9fe" />
          <ellipse cx="48" cy="40" rx="34" ry="10" fill="none" stroke="#f59e0b" strokeWidth="4.5" transform="rotate(-18 48 40)" />
          <circle cx="48" cy="39" r="18" fill="#6366f1" />
          <circle cx="42" cy="33" r="6" fill="#a5b4fc" opacity="0.55" />
          <path d="M18 46a34 10 -18 0 0 60 -13" fill="none" stroke="#fbbf24" strokeWidth="4.5" strokeLinecap="round" />
        </svg>
      );

    case 'sun':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef9c3" />
          <circle cx="48" cy="38" r="16" fill="#f59e0b" />
          <circle cx="48" cy="38" r="11" fill="#fde047" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
            <rect
              key={deg}
              x="46"
              y="12"
              width="4"
              height="8"
              rx="2"
              fill="#f59e0b"
              transform={`rotate(${deg} 48 38)`}
            />
          ))}
        </svg>
      );

    case 'water':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#cffafe" />
          <path d="M48 15C38 29 29 38 29 47a19 19 0 0 0 38 0c0-9-9-18-19-32Z" fill="#0284c7" />
          <path d="M42 42a8 8 0 0 0 1 11" fill="none" stroke="#bae6fd" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'coins':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef3c7" />
          <circle cx="38" cy="43" r="16" fill="#d97706" />
          <circle cx="38" cy="43" r="12" fill="#facc15" />
          <circle cx="56" cy="33" r="16" fill="#b45309" />
          <circle cx="56" cy="33" r="12" fill="#fde047" />
          <text x="56" y="38" textAnchor="middle" fontSize="14" fontWeight="900" fill="#92400e">Rp</text>
        </svg>
      );

    case 'calculator':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#dbeafe" />
          <rect x="29" y="14" width="38" height="48" rx="6" fill="#1e293b" />
          <rect x="34" y="19" width="28" height="12" rx="3" fill="#38bdf8" />
          {[34, 45, 56].map(x => (
            <g key={x}>
              <rect x={x} y="35" width="7" height="7" rx="2" fill="#f8fafc" />
              <rect x={x} y="46" width="7" height="7" rx="2" fill={x === 56 ? '#f59e0b' : '#cbd5e1'} />
            </g>
          ))}
        </svg>
      );

    case 'chart':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <rect x="23" y="42" width="12" height="18" rx="3" fill="#0284c7" />
          <rect x="42" y="28" width="12" height="32" rx="3" fill="#10b981" />
          <rect x="61" y="19" width="12" height="41" rx="3" fill="#f59e0b" />
          <line x1="18" y1="60" x2="78" y2="60" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'book':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ffedd5" />
          <path d="M20 22c10-5 20-4 28 3 8-7 18-8 28-3v32c-10-4-20-3-28 4-8-7-18-8-28-4V22Z" fill="#ea580c" />
          <path d="M24 25c8-4 17-3 24 3 7-6 16-7 24-3v24c-8-3-17-2-24 4-7-6-16-7-24-4V25Z" fill="#fffbeb" />
          <line x1="48" y1="28" x2="48" y2="53" stroke="#d97706" strokeWidth="2.5" />
        </svg>
      );

    case 'scroll':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef3c7" />
          <rect x="26" y="18" width="44" height="40" rx="4" fill="#fde68a" stroke="#92400e" strokeWidth="2.5" />
          <rect x="21" y="15" width="54" height="8" rx="4" fill="#b45309" />
          <rect x="21" y="53" width="54" height="8" rx="4" fill="#b45309" />
          <rect x="33" y="30" width="30" height="3.5" rx="1.5" fill="#92400e" />
          <rect x="33" y="38" width="22" height="3.5" rx="1.5" fill="#92400e" />
          <rect x="33" y="46" width="26" height="3.5" rx="1.5" fill="#92400e" />
        </svg>
      );

    case 'globe':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#cffafe" />
          <circle cx="48" cy="38" r="21" fill="#0284c7" />
          <path d="M36 28c6 1 9 8 4 13s-1 10-7 9c-3-6-3-16 3-22Z" fill="#22c55e" />
          <path d="M55 24c7 3 10 12 6 19-5 4-11-1-10-8s-1-9 4-11Z" fill="#4ade80" />
          <ellipse cx="48" cy="38" rx="21" ry="8" fill="none" stroke="#bae6fd" strokeWidth="2" />
        </svg>
      );

    case 'compass':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef3c7" />
          <circle cx="48" cy="38" r="21" fill="#92400e" />
          <circle cx="48" cy="38" r="16" fill="#fffbeb" />
          <polygon points="48,22 54,38 48,54 42,38" fill="#dc2626" />
          <polygon points="48,54 54,38 42,38" fill="#334155" />
          <circle cx="48" cy="38" r="3" fill="#facc15" />
        </svg>
      );

    case 'trophy':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef9c3" />
          <path d="M33 18h30v16c0 9-6.7 16-15 16s-15-7-15-16V18Z" fill="#f59e0b" />
          <rect x="44" y="48" width="8" height="9" fill="#d97706" />
          <rect x="35" y="56" width="26" height="6" rx="3" fill="#92400e" />
          <path d="M33 22h-7v7a7 7 0 0 0 7 7m30-14h7v7a7 7 0 0 1-7 7" fill="none" stroke="#d97706" strokeWidth="4" />
        </svg>
      );

    case 'bulb':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#fef9c3" />
          <path d="M48 15a18 18 0 0 0-11 32v7h22v-7a18 18 0 0 0-11-32Z" fill="#facc15" />
          <rect x="40" y="54" width="16" height="8" rx="3" fill="#475569" />
          <circle cx="42" cy="29" r="4" fill="#fef9c3" />
        </svg>
      );

    case 'gem':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#ede9fe" />
          <polygon points="32,20 64,20 74,34 48,60 22,34" fill="#7c3aed" />
          <polygon points="32,20 64,20 55,34 41,34" fill="#c4b5fd" />
          <polygon points="41,34 55,34 48,60" fill="#a78bfa" />
        </svg>
      );

    case 'gear':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e2e8f0" />
          <circle cx="48" cy="38" r="19" fill="#475569" />
          {[0, 45, 90, 135].map(deg => (
            <rect
              key={deg}
              x="44"
              y="13"
              width="8"
              height="50"
              rx="3"
              fill="#334155"
              transform={`rotate(${deg} 48 38)`}
            />
          ))}
          <circle cx="48" cy="38" r="10" fill="#f59e0b" />
          <circle cx="48" cy="38" r="4.5" fill="#fffbeb" />
        </svg>
      );

    case 'shield':
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#d1fae5" />
          <path d="M48 15 26 24v16c0 12 9 20 22 24 13-4 22-12 22-24V24L48 15Z" fill="#059669" />
          <path d="m38 39 7 7 14-14" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 96 76" className={className} aria-hidden="true">
          <rect x="8" y="8" width="80" height="60" rx="14" fill="#e0f2fe" />
          <rect x="29" y="20" width="38" height="36" rx="6" fill="#0f172a" />
          <rect x="35" y="26" width="26" height="24" rx="4" fill="#0284c7" />
          <circle cx="48" cy="38" r="6" fill="#38bdf8" />
          {[36, 48, 60].map(x => (
            <g key={x}>
              <rect x={x - 2} y="14" width="4" height="6" rx="1.5" fill="#f59e0b" />
              <rect x={x - 2} y="56" width="4" height="6" rx="1.5" fill="#f59e0b" />
            </g>
          ))}
        </svg>
      );
  }
}
