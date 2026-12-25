import React from 'react';

const K = '#0369a1', T = '#0f172a', G = '#cbd5e1', H = '#22a653', S = '#e5e0da', L = '#e0f2fe';

const Bingkai: React.FC<{ latar?: string; children: React.ReactNode; lebar?: number }> = ({ latar = '#f4f1ec', lebar = 96, children }) => (
  <svg viewBox={`0 0 ${lebar} 64`} aria-hidden="true" focusable="false" className="block w-full h-auto">
    <rect width={lebar} height="64" rx="8" fill={latar} />
    {children}
  </svg>
);

const Garis: React.FC<{ x: number; y: number; w: number; h?: number; f?: string }> = ({ x, y, w, h = 3, f = G }) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={f} />;

const Batang: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="0" y="6" width="4" height="8" rx="1" fill="#38bdf8" />
    <rect x="6" y="0" width="4" height="14" rx="1" fill={K} />
    <rect x="12" y="9" width="4" height="5" rx="1" fill="#fb923c" />
  </g>
);

const Ponsel: React.FC<{ x: number; y: number; h?: number; children?: React.ReactNode }> = ({ x, y, h = 24, children }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="15" height={h} rx="3" fill={T} />
    <rect x="1.5" y="2.5" width="12" height={h - 5} rx="1" fill="#fff" />
    {children}
  </g>
);

const Orang: React.FC<{ x: number; y: number; baju: string; kulit?: string }> = ({ x, y, baju, kulit = '#f6dfa8' }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cx="8" cy="5" r="5" fill={kulit} />
    <path d="M0 22a8 9 0 0 1 16 0z" fill={baju} />
  </g>
);

const Kode: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width="28" height="28" rx="3" fill="#fff" stroke={S} />
    {[[4, 4], [17, 4], [4, 17]].map(([a, b]) => <rect key={`${a}${b}`} x={a} y={b} width="7" height="7" fill={T} />)}
    <rect x="14" y="14" width="4" height="4" fill={T} /><rect x="20" y="19" width="5" height="5" fill={T} />
  </g>
);

const Panah: React.FC<{ x: number; y: number }> = ({ x, y }) => <path d={`M${x} ${y}h12m-5-5 5 5-5 5`} stroke={K} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />;

export const GambarKelas: React.FC = () => (
  <Bingkai latar="#e0f2fe" lebar={160}>
    <rect x="42" y="6" width="76" height="32" rx="3" fill="#fff" stroke={K} strokeWidth="1.5" />
    <Garis x={49} y={12} w={36} h={4} f={K} /><Garis x={49} y={20} w={28} /><Garis x={49} y={26} w={32} />
    <Batang x={94} y={14} />
    <Orang x={16} y={18} baju={K} />
    <path d="M33 30l8-6" stroke={K} strokeWidth="2.5" strokeLinecap="round" />
    {[46, 73, 100].map((x) => <g key={x}><path d={`M${x + 7.5} 40v3`} stroke={K} strokeWidth="1.5" strokeDasharray="1.5 1.5" /><g transform={`translate(${x} 44)`}><rect width="15" height="18" rx="3" fill={T} /><rect x="1.5" y="2" width="12" height="14" rx="1" fill="#fff" /><Garis x={3} y={4} w={8} h={2} f={K} /><Garis x={3} y={8} w={9} h={2} /><Garis x={3} y={12} w={6} h={2} f={H} /></g></g>)}
    <Orang x={128} y={40} baju="#fb923c" />
  </Bingkai>
);

export const GambarBiasa: React.FC = () => (
  <Bingkai latar="#fef3c7" lebar={160}>
    <rect x="0" y="54" width="160" height="10" fill="#fde68a" />
    <rect x="16" y="8" width="26" height="22" rx="2" fill="#7fd3f0" stroke="#fff" strokeWidth="2" /><path d="M29 8v22M16 19h26" stroke="#fff" strokeWidth="1.5" />
    <Orang x={42} y={33} baju="#22a653" />
    <rect x="70" y="8" width="30" height="50" rx="5" fill={T} /><rect x="73" y="12" width="24" height="42" rx="2" fill="#fff" />
    <Garis x={76} y={15} w={14} h={4} f={K} /><Garis x={76} y={22} w={18} /><Garis x={76} y={27} w={18} /><Garis x={76} y={32} w={13} />
    <circle cx="78" cy="40" r="2" fill={H} /><Garis x={82} y={38.5} w={12} /><rect x="76" y="45" width="18" height="6" rx="3" fill={H} />
    <circle cx="126" cy="24" r="13" fill="#fff" stroke={S} strokeWidth="2" /><path d="M126 16v8l6 4" stroke={T} strokeWidth="2" fill="none" strokeLinecap="round" />
    <Garis x={112} y={43} w={28} h={4} f="#fff" />
  </Bingkai>
);

export const LANGKAH_KELAS: { judul: string; isi: string; gambar: React.ReactNode }[] = [
  { judul: 'Pilih konsep', isi: 'Isi Identitas, lalu pilih Interaksi Kelas.', gambar: <Bingkai><rect x="10" y="12" width="34" height="40" rx="5" fill={L} stroke={K} strokeWidth="2" /><rect x="52" y="12" width="34" height="40" rx="5" fill="#fff" stroke={S} strokeWidth="2" /><Batang x={19} y={18} /><Garis x={16} y={40} w={22} f={K} /><Garis x={58} y={20} w={22} /><Garis x={58} y={27} w={16} /><Garis x={58} y={40} w={22} /><circle cx="42" cy="14" r="7" fill={H} /><path d="M38.5 14l2.5 2.5 4.5-5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" /></Bingkai> },
  { judul: 'Susun slide', isi: 'AI membuat slide singkat yang bergantian dengan pertanyaan. Bisa juga ditulis sendiri.', gambar: <Bingkai><rect x="24" y="8" width="58" height="36" rx="4" fill="#fff" stroke={S} /><rect x="18" y="13" width="58" height="36" rx="4" fill="#fff" stroke={S} /><rect x="12" y="18" width="58" height="36" rx="4" fill="#fff" stroke={K} /><Garis x={18} y={24} w={28} h={4} f={K} />{[33, 40, 47].map((y) => <g key={y}><circle cx="20" cy={y} r="2" fill={y === 40 ? H : G} /><Garis x={25} y={y - 1.5} w={y === 40 ? 22 : 16} /></g>)}<circle cx="60" cy="40" r="7" fill="#fb923c" /><path d="M58 38a2 2 0 1 1 2.5 2v1.5M60.5 44v.1" stroke="#fff" strokeWidth="1.8" fill="none" strokeLinecap="round" /></Bingkai> },
  { judul: 'Mulai sesi', isi: 'Tekan Bagikan, pilih Interaksi Kelas, lalu tampilkan kode dan QR.', gambar: <Bingkai><rect x="8" y="8" width="80" height="44" rx="4" fill="#fff" stroke={K} strokeWidth="1.5" /><Kode x={14} y={16} /><Garis x={50} y={18} w={28} />{[50, 60, 70].map((x) => <rect key={x} x={x} y="26" width="8" height="11" rx="2" fill={L} stroke={K} />)}<rect x="50" y="42" width="28" height="6" rx="3" fill={H} /><path d="M40 52l-5 8M56 52l5 8" stroke={T} strokeWidth="2" strokeLinecap="round" /></Bingkai> },
  { judul: 'Murid mengikuti', isi: 'Murid memasukkan kode. Layar mereka berpindah bersama slide guru.', gambar: <Bingkai latar="#7fd3f0"><rect x="8" y="14" width="34" height="24" rx="3" fill="#fff" /><Garis x={13} y={19} w={18} f={K} /><Garis x={13} y={25} w={24} /><Garis x={13} y={31} w={20} /><Panah x={46} y={26} />{[62, 79].map((x) => <Ponsel key={x} x={x} y={14}><Garis x={3} y={6} w={8} h={2} f={K} /><Garis x={3} y={10} w={9} h={2} /><Garis x={3} y={14} w={7} h={2} /></Ponsel>)}<Orang x={60} y={42} baju="#fb923c" /><Orang x={78} y={42} baju={H} /></Bingkai> },
  { judul: 'Bahas jawaban', isi: 'Jawaban langsung tampil di panel guru. Riwayat sesi tersimpan.', gambar: <Bingkai><rect x="8" y="10" width="56" height="42" rx="4" fill="#fff" stroke={S} />{[[17, 40, K], [27, 20, '#38bdf8'], [37, 12, '#fb923c']].map(([y, w, f]) => <g key={y}><Garis x={14} y={Number(y)} w={44} h={6} f="#f1f5f9" /><Garis x={14} y={Number(y)} w={Number(w)} h={6} f={String(f)} /></g>)}<Orang x={72} y={28} baju={K} /><path d="M66 12h22v11H76l-4 4v-4h-6z" fill={H} /><Garis x={70} y={16} w={14} h={2.5} f="#fff" /></Bingkai> },
];

export const LANGKAH_BIASA: { judul: string; isi: string; gambar: React.ReactNode }[] = [
  { judul: 'Pilih konsep', isi: 'Isi Identitas, lalu pilih Slide biasa.', gambar: <Bingkai><rect x="10" y="12" width="34" height="40" rx="5" fill="#fff" stroke={S} strokeWidth="2" /><rect x="52" y="12" width="34" height="40" rx="5" fill={L} stroke={K} strokeWidth="2" /><Batang x={19} y={18} /><Garis x={16} y={40} w={22} /><Garis x={58} y={20} w={22} f={K} /><Garis x={58} y={27} w={16} /><Garis x={58} y={40} w={22} f={K} /><circle cx="84" cy="14" r="7" fill={H} /><path d="M80.5 14l2.5 2.5 4.5-5" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" /></Bingkai> },
  { judul: 'Susun slide', isi: 'AI membuat penjelasan lengkap, contoh, dan latihan. Bisa juga ditulis sendiri.', gambar: <Bingkai><rect x="12" y="8" width="72" height="48" rx="4" fill="#fff" stroke={K} /><Garis x={18} y={14} w={34} h={4} f={K} /><Garis x={18} y={23} w={36} /><Garis x={18} y={29} w={38} /><Garis x={18} y={35} w={30} /><circle cx="70" cy="28" r="8" fill="#fde68a" /><path d="M62 40h16l-5-7-3 4-2-2z" fill={H} /><rect x="18" y="44" width="24" height="7" rx="3.5" fill={H} /></Bingkai> },
  { judul: 'Buat tautan', isi: 'Tekan Bagikan, pilih Slide biasa, lalu kirim tautan atau QR.', gambar: <Bingkai><rect x="8" y="12" width="42" height="12" rx="6" fill="#fff" stroke={K} /><Garis x={14} y={16.5} w={22} f={K} /><Kode x={14} y={30} /><Panah x={52} y={32} /><circle cx="78" cy="32" r="12" fill={H} /><path d="M72 38l1.5-5a6.5 6.5 0 1 1 3 3z" fill="#fff" /></Bingkai> },
  { judul: 'Murid belajar', isi: 'Murid membaca, mengerjakan, lalu mengirim jawabannya sendiri.', gambar: <Bingkai latar="#fef3c7"><Orang x={12} y={32} baju="#fb923c" /><rect x="38" y="6" width="28" height="52" rx="5" fill={T} /><rect x="41" y="11" width="22" height="42" rx="2" fill="#fff" /><Garis x={44} y={14} w={14} h={4} f={K} /><Garis x={44} y={22} w={16} /><Garis x={44} y={28} w={12} /><circle cx="46" cy="37" r="2" fill={H} /><Garis x={50} y={35.5} w={10} /><rect x="44" y="43" width="16" height="6" rx="3" fill={H} /><circle cx="80" cy="20" r="8" fill="#fff" stroke={S} /><path d="M80 15v5l3 2" stroke={T} strokeWidth="1.5" fill="none" strokeLinecap="round" /></Bingkai> },
  { judul: 'Lihat nilai', isi: 'Nilai masuk ke rekap di Bagikan dan Ruang pengumpulan.', gambar: <Bingkai><rect x="8" y="10" width="54" height="44" rx="4" fill="#fff" stroke={S} /><Garis x={14} y={16} w={42} h={5} f={L} />{[26, 34, 42].map((y, i) => <g key={y}><Garis x={14} y={y} w={22} h={4} /><Garis x={42} y={y} w={[14, 10, 12][i]} h={4} f="#10b981" /></g>)}<g transform="translate(68 24)"><rect y="12" width="6" height="18" rx="1" fill="#38bdf8" /><rect x="8" width="6" height="30" rx="1" fill={K} /><rect x="16" y="6" width="6" height="24" rx="1" fill={H} /></g></Bingkai> },
];

export const LANGKAH_MURID_KELAS: { judul: string; isi: string; gambar: React.ReactNode }[] = [
  { judul: 'Lihat kode', isi: 'Guru menekan Mulai sesi. Kode dan QR tampil di layar kelas.', gambar: LANGKAH_KELAS[2].gambar },
  { judul: 'Buka halaman ikut', isi: 'Murid memindai QR atau membuka edu.rutusdev.com/ikut di peramban. Tanpa akun, tanpa aplikasi.', gambar: <Bingkai latar="#7fd3f0"><Kode x={8} y={18} /><Panah x={40} y={32} /><rect x="58" y="6" width="28" height="52" rx="5" fill={T} /><rect x="61" y="11" width="22" height="42" rx="2" fill="#fff" /><rect x="63" y="14" width="18" height="5" rx="2.5" fill={L} stroke={K} strokeWidth=".8" /><Garis x={64} y={25} w={16} f={K} /><Garis x={64} y={31} w={12} /><rect x="64" y="42" width="16" height="6" rx="3" fill={K} /></Bingkai> },
  { judul: 'Isi kode dan nama', isi: 'Murid memasukkan kode dan nama, lalu menekan Gabung. Layarnya menjadi penuh.', gambar: <Bingkai><rect x="10" y="8" width="76" height="48" rx="5" fill="#fff" stroke={S} />{[16, 27, 38, 49, 60, 71].map((x) => <rect key={x} x={x} y="14" width="9" height="11" rx="2" fill={L} stroke={K} />)}<rect x="16" y="30" width="64" height="8" rx="3" fill="#fff" stroke="#94a3b8" /><Garis x={20} y={32.5} w={26} /><rect x="30" y="43" width="36" height="8" rx="4" fill={H} /><Garis x={39} y={45.5} w={18} f="#fff" /></Bingkai> },
  { judul: 'Ikuti dan jawab', isi: 'Slide berpindah mengikuti guru. Murid menjawab begitu pertanyaan muncul.', gambar: LANGKAH_KELAS[3].gambar },
  { judul: 'Bahas bersama', isi: 'Jawaban langsung terkirim dan dibahas di kelas. Ringkasannya tersimpan di Riwayat sesi.', gambar: LANGKAH_KELAS[4].gambar },
];
