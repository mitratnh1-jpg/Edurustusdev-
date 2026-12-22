export type GayaTambahan =
  | 'neobrutalis' | 'papan-tulis' | 'buku-catatan' | 'komik' | 'retro' | 'majalah'
  | 'neon' | 'pastel' | 'cetak-biru' | 'alam' | 'batik' | 'piksel';

export interface DefinisiGaya {
  kode: GayaTambahan;
  nama: string;
  ket: string;
  kelas: string;
  bg: string;
  huruf: string;
  aksen: string;
  font?: string;
  css: string;
}

const SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

export const CSS_GAYA_DASAR = String.raw`
#ax.gx{--nv:64px;--k:#111;--lt:var(--k);--sf:#fff;--lw:3px;--rd:16px;--sh:none;--ac:var(--y);--at:var(--k);--nb:var(--k);--nt:#fff;--hf:inherit;--hw:800;background:var(--bg);color:var(--lt);border:var(--lw) solid var(--k);border-radius:var(--rd);box-shadow:var(--sh)}
#ax.gx.km:not(.kbebas){--nv:0px}
#ax.gx.fs{border:0;border-radius:0;box-shadow:none}
#ax.gx .bl{display:none}
#ax.gx .s{transform:translateX(28px)}#ax.gx .s.l{transform:translateX(-28px)}#ax.gx .s.on{transform:none}
#ax.gx h2,#ax.gx .big,#ax.gx .sc,#ax.gx .hz-t,#ax.gx .hz-n b,#ax.gx .kb .rj,#ax.gx .vw{font-family:var(--hf);font-weight:var(--hw)}
#ax.gx h2{transform:none;color:var(--k);border-width:var(--lw);border-radius:var(--rd);box-shadow:var(--sh);line-height:1.25}
#ax.gx .c,#ax.gx .o,#ax.gx .mo,#ax.gx .dl,#ax.gx .dz,#ax.gx .dc,#ax.gx .dt,#ax.gx .kb,#ax.gx .rd,#ax.gx .tag,#ax.gx .ab,#ax.gx .in,#ax.gx .ua,#ax.gx .ov,#ax.gx .rp,#ax.gx .vz,#ax.gx .kg-sc,#ax.gx .dk,#ax.gx table{color:var(--k)}
#ax.gx .c,#ax.gx .im,#ax.gx .vid,#ax.gx .rd{border:var(--lw) solid var(--k);border-radius:var(--rd);box-shadow:var(--sh)}
#ax.gx .c:not(.cp):not(.cy):not(.ct):not(.cv):not(.co):not(.cg),#ax.gx .cw,#ax.gx .rd{background-color:var(--sf)}
#ax.gx button,#ax.gx .bt{background:var(--ac);color:var(--at);border:var(--lw) solid var(--k);border-radius:var(--rd);box-shadow:var(--sb,none)}
#ax.gx .bt.w{background:var(--g);color:var(--k)}
#ax.gx .o,#ax.gx .mo{background:#fff;color:var(--k)}
#ax.gx .mo[aria-pressed=true]{background:var(--y)}
#ax.gx .o.ok{background:#c9f2d3}#ax.gx .o.no{background:#ffd0d0}
#ax.gx .dc{background:var(--y);color:var(--k)}
#ax.gx .ab button{background:#fff;color:var(--k)}#ax.gx .ab .kc.on{background:var(--k);color:#fff}
#ax.gx .in,#ax.gx .ua{border-width:var(--lw);border-radius:var(--rd)}
#ax.gx .vz{background:var(--sf);border-radius:var(--rd);padding:10px}
#ax.gx table{background:var(--sf)}#ax.gx th{background:var(--y);color:var(--k)}
#ax.gx .s[data-layout=summary]>.km,#ax.gx .s[data-layout=case-study]>.km{background:var(--y);color:var(--k)}
#ax.gx .tm li{color:var(--k);border:var(--lw) solid var(--k);border-top:6px solid var(--k);border-radius:var(--rd);box-shadow:var(--sh)}
#ax.gx .tm li:nth-child(4n+1){background:var(--t)}#ax.gx .tm li:nth-child(4n+2){background:var(--y)}#ax.gx .tm li:nth-child(4n+3){background:var(--v)}#ax.gx .tm li:nth-child(4n+4){background:var(--o)}
#ax.gx .tm em{background:#fff;color:var(--k)}
#ax.gx .lv-o li{border-radius:min(var(--rd),14px)}
#ax.gx .ov{background:var(--sf)}
#ax.gx .n{background:var(--nb);color:var(--nt)}
#ax.gx .n button{background:var(--y);color:var(--k);box-shadow:none}
#ax.gx .pr{background:var(--pg,var(--ac))}
#ax.gx #axlk{background:#111;color:#fff}
`;

export const GAYA_TAMBAHAN: DefinisiGaya[] = [
  {
    kode: 'neobrutalis', nama: 'Neobrutalis', ket: 'Kotak tegas, bayangan keras, warna berani', kelas: 'gnb',
    bg: '#FFF4D6', huruf: '#111111', aksen: '#FF6B6B', font: 'family=Archivo+Black&family=Archivo:wght@500;700',
    css: String.raw`
#ax.gnb{--k:#111;--p:#ff8787;--y:#ffd43b;--t:#63e6be;--v:#b197fc;--o:#ffa94d;--g:#a9e34b;--lw:4px;--rd:0px;--sh:7px 7px 0 #111;--sb:4px 4px 0 #111;--bg:#fff4d6 linear-gradient(rgba(17,17,17,.07) 2px,transparent 2px) 0 0/100% 34px;--hf:"Archivo Black",Impact,${SANS};--hw:400;--nb:#111;--pg:#ff6b6b;font-family:Archivo,${SANS}}
#ax.gnb h2{background:#ff8787;text-transform:uppercase;letter-spacing:-.01em}
#ax.gnb .s:nth-child(3n+1) h2{background:#63e6be}#ax.gnb .s:nth-child(3n+2) h2{background:#ffd43b}
#ax.gnb .big{text-transform:uppercase;letter-spacing:-.02em}
#ax.gnb .tag{border-width:3px;border-radius:0}
#ax.gnb button:active,#ax.gnb .bt:active{transform:translate(4px,4px);box-shadow:none}
`,
  },
  {
    kode: 'papan-tulis', nama: 'Papan tulis', ket: 'Papan hijau, bingkai kayu, judul kapur', kelas: 'gpt',
    bg: '#1F4A3A', huruf: '#F7F5EA', aksen: '#FFE066', font: 'family=Patrick+Hand',
    css: String.raw`
#ax.gpt{--k:#16352a;--p:#ffc9d4;--y:#ffe98a;--t:#bfe9e0;--v:#ddd0f7;--o:#ffd6ae;--g:#cdebb0;--lt:#f7f5ea;--sf:#fffdf3;--lw:2px;--rd:10px;--sh:0 3px 0 rgba(0,0,0,.28);--bg:#1f4a3a radial-gradient(ellipse at 22% 28%,rgba(255,255,255,.09),transparent 46%) no-repeat;--hf:"Patrick Hand","Comic Sans MS",${SANS};--hw:400;--nb:#7a4b26;--nt:#fff;--pg:#ffe066;font-family:${SANS}}
#ax.gpt:not(.fs){border:12px solid #8a5a2f;border-radius:14px;box-shadow:inset 0 0 0 2px #5c3a1c,0 10px 24px rgba(0,0,0,.25)}
#ax.gpt h2{background:none;color:#ffe98a;border:0;border-bottom:3px dashed rgba(247,245,234,.75);border-radius:0;box-shadow:none;padding:2px 4px 6px;letter-spacing:.02em}
#ax.gpt .big{color:#ffe98a;letter-spacing:.02em}
`,
  },
  {
    kode: 'buku-catatan', nama: 'Buku catatan', ket: 'Kertas bergaris, catatan tempel, stabilo', kelas: 'gbc',
    bg: '#FFFEF8', huruf: '#1E2A4A', aksen: '#E4576B', font: 'family=Kalam:wght@700',
    css: String.raw`
#ax.gbc{--k:#1e2a4a;--p:#ffd9e2;--y:#fff2a8;--t:#cdf3ea;--v:#e4dbff;--o:#ffe1c2;--g:#ddf5c4;--lw:1px;--rd:4px;--sh:2px 5px 10px rgba(30,42,74,.16);--ac:#c7dbff;--bg:linear-gradient(90deg,transparent 34px,#f1a7b3 34px,#f1a7b3 36px,transparent 36px),repeating-linear-gradient(#fffef8 0,#fffef8 31px,#cfdcf0 31px,#cfdcf0 32px);--hf:Kalam,"Comic Sans MS",${SANS};--hw:700;--nb:#1e2a4a;--pg:#e4576b;font-family:${SANS}}
#ax.gbc .s{padding-left:50px}
#ax.gbc h2{background:linear-gradient(transparent 48%,#fff2a8 48%,#fff2a8 92%,transparent 92%);border:0;border-radius:0;box-shadow:none;padding:0 6px}
#ax.gbc .big{background:rgba(255,254,248,.86)}
#ax.gbc .s>p,#ax.gbc .km{background:rgba(255,254,248,.9)}
#ax.gbc .c{position:relative;border-color:rgba(30,42,74,.22)}
#ax.gbc .c:nth-of-type(even){transform:rotate(-.35deg)}
@media(max-width:520px){#ax.gbc{background:linear-gradient(90deg,transparent 14px,#f1a7b3 14px,#f1a7b3 16px,transparent 16px),repeating-linear-gradient(#fffef8 0,#fffef8 31px,#cfdcf0 31px,#cfdcf0 32px)}#ax.gbc .s{padding-left:26px}}
`,
  },
  {
    kode: 'komik', nama: 'Komik', ket: 'Titik raster, panel tebal, judul meledak', kelas: 'gkm',
    bg: '#FFE94A', huruf: '#141414', aksen: '#E63946', font: 'family=Bangers&family=Comic+Neue:wght@700',
    css: String.raw`
#ax.gkm{--k:#141414;--p:#ffb3c1;--y:#ffe94a;--t:#8cdbff;--v:#d5c2ff;--o:#ffbf69;--g:#b9f18c;--lw:4px;--rd:18px;--sh:5px 5px 0 #141414;--ac:#8cdbff;--bg:#ffe94a radial-gradient(circle,rgba(230,57,70,.2) 3px,transparent 3.6px) 0 0/16px 16px;--hf:Bangers,Impact,${SANS};--hw:400;--nb:#141414;--pg:#e63946;font-family:"Comic Neue","Comic Sans MS",${SANS}}
#ax.gkm h2{background:#c1121f;color:#fff;border-radius:6px;transform:rotate(-1.2deg);letter-spacing:.05em;padding-left:20px;padding-right:20px}
#ax.gkm .big{display:inline-block;background:#fff;border:4px solid #141414;padding:4px 18px;letter-spacing:.04em;box-shadow:6px 6px 0 #141414}
#ax.gkm .c{font-weight:700}
#ax.gkm .s>p,#ax.gkm .km{width:fit-content;background:#fff;padding:4px 10px}
`,
  },
  {
    kode: 'retro', nama: 'Retro 70-an', ket: 'Krem hangat, pita oranye dan toska', kelas: 'grt',
    bg: '#FBEBCB', huruf: '#3B1F14', aksen: '#D1492E', font: 'family=Shrikhand&family=DM+Sans:wght@500;700',
    css: String.raw`
#ax.grt{--k:#3b1f14;--p:#f7b7a3;--y:#f4c95d;--t:#9fd3c7;--v:#d9c2e0;--o:#f5b069;--g:#c9d68b;--sf:#fffaf0;--lw:3px;--rd:22px;--sh:0 5px 0 #3b1f14;--sb:0 3px 0 #3b1f14;--bg:linear-gradient(#d1492e,#d1492e) left bottom var(--nv)/100% 10px no-repeat,linear-gradient(#e98a2b,#e98a2b) left bottom calc(var(--nv) + 10px)/100% 10px no-repeat,linear-gradient(#f4c95d,#f4c95d) left bottom calc(var(--nv) + 20px)/100% 10px no-repeat,linear-gradient(#2f8f83,#2f8f83) left bottom calc(var(--nv) + 30px)/100% 10px no-repeat,#fbebcb;--hf:Shrikhand,Georgia,serif;--hw:400;--nb:#3b1f14;--pg:#d1492e;font-family:"DM Sans",${SANS}}
#ax.grt h2{background:#b23a22;color:#fff6e3;border-radius:999px;padding:6px 24px}
#ax.grt .big{color:#a83319}
`,
  },
  {
    kode: 'majalah', nama: 'Majalah', ket: 'Huruf serif besar, garis halus, elegan', kelas: 'gmj',
    bg: '#FAF7F2', huruf: '#1A1A1A', aksen: '#B3261E', font: 'family=Playfair+Display:wght@700;900&family=Source+Serif+4:wght@400;700',
    css: String.raw`
#ax.gmj{--k:#1a1a1a;--p:#f3dcd6;--y:#f0e6cf;--t:#dbe7e4;--v:#e4dfec;--o:#f1dfcc;--g:#e0e6d2;--sf:#fff;--lw:1px;--rd:0px;--ac:#1a1a1a;--at:#fff;--bg:#faf7f2;--hf:"Playfair Display",Georgia,serif;--hw:900;--nb:#faf7f2;--nt:#1a1a1a;--pg:#b3261e;font-family:"Source Serif 4",Georgia,serif}
#ax.gmj h2{display:block;background:none;border:0;border-top:4px solid #1a1a1a;border-bottom:1px solid #1a1a1a;padding:8px 0;letter-spacing:-.01em}
#ax.gmj .big{letter-spacing:-.02em}#ax.gmj .big:first-letter{color:#b3261e}
#ax.gmj .c{border-color:#cfc8bb}
#ax.gmj .n{border-top:1px solid #1a1a1a}#ax.gmj .n button{background:#1a1a1a;color:#fff}
#ax.gmj .pr{height:3px}
`,
  },
  {
    kode: 'neon', nama: 'Neon malam', ket: 'Latar gelap, garis menyala, cocok ruang redup', kelas: 'gnn',
    bg: '#0B1026', huruf: '#EAF2FF', aksen: '#22D3EE', font: 'family=Orbitron:wght@700&family=Exo+2:wght@500;700',
    css: String.raw`
#ax.gnn{--k:#0b1026;--p:#ffc2e6;--y:#fdf08a;--t:#a5f3fc;--v:#d8ccff;--o:#ffd3a3;--g:#bef7c0;--lt:#eaf2ff;--sf:#f4f8ff;--lw:2px;--rd:14px;--ac:#67e8f9;--bg:#0b1026 linear-gradient(rgba(34,211,238,.1) 1px,transparent 1px) 0 0/100% 40px;--hf:Orbitron,${SANS};--hw:700;--nb:#060916;--nt:#eaf2ff;--pg:#f472b6;font-family:"Exo 2",${SANS}}
#ax.gnn:not(.fs){border-color:#22d3ee;box-shadow:0 0 24px rgba(34,211,238,.35)}
#ax.gnn h2{background:none;color:#7df3ff;border:2px solid #22d3ee;box-shadow:0 0 14px rgba(34,211,238,.55),inset 0 0 14px rgba(34,211,238,.2)}
#ax.gnn .big{color:#ff9ad5;text-shadow:0 0 18px rgba(244,114,182,.6)}
#ax.gnn .c,#ax.gnn .im,#ax.gnn .vid{border-color:#22d3ee;box-shadow:0 0 14px rgba(34,211,238,.35)}
#ax.gnn .c.cp,#ax.gnn .c.cv{border-color:#f472b6;box-shadow:0 0 14px rgba(244,114,182,.4)}
`,
  },
  {
    kode: 'pastel', nama: 'Pastel lembut', ket: 'Gradasi muda, sudut bulat, tenang', kelas: 'gps',
    bg: '#FDF0F6', huruf: '#3A2E4F', aksen: '#8E6BD1', font: 'family=Nunito:wght@600;800;900',
    css: String.raw`
#ax.gps{--k:#3a2e4f;--p:#ffe0ec;--y:#fff3c9;--t:#d9f5f0;--v:#e9e0ff;--o:#ffe8d6;--g:#e3f6d6;--lw:0px;--rd:26px;--sh:0 10px 24px -12px rgba(90,62,140,.35);--ac:#6b4bb0;--at:#fff;--bg:linear-gradient(135deg,#fdf0f6,#eef3ff 55%,#eafaf4);--hf:Nunito,${SANS};--hw:900;--nb:rgba(255,255,255,.92);--nt:#3a2e4f;--pg:#8e6bd1;font-family:Nunito,${SANS}}
#ax.gps h2{background:#fff;border:0;padding:8px 22px}
#ax.gps .o,#ax.gps .mo,#ax.gps .in,#ax.gps .ua{border:2px solid #b9a7dc}
#ax.gps .n button{background:#e9e0ff}
#ax.gps .pr{height:5px}
`,
  },
  {
    kode: 'cetak-biru', nama: 'Cetak biru', ket: 'Kertas teknik biru, cocok kejuruan', kelas: 'gcb',
    bg: '#14406E', huruf: '#F2F8FF', aksen: '#9FD3FF', font: 'family=IBM+Plex+Mono:wght@600;700&family=IBM+Plex+Sans:wght@500;700',
    css: String.raw`
#ax.gcb{--k:#0d2c4f;--p:#ffd3cf;--y:#ffe19c;--t:#c4eaf5;--v:#d9d9fb;--o:#ffdcb3;--g:#d2efc6;--lt:#f2f8ff;--sf:#f7fbff;--lw:2px;--rd:2px;--ac:#ffd166;--bg:#14406e linear-gradient(rgba(255,255,255,.13) 1px,transparent 1px) 0 0/24px 24px;background-image:linear-gradient(rgba(255,255,255,.12) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.12) 1px,transparent 1px);background-size:24px 24px;--hf:"IBM Plex Mono",Consolas,monospace;--hw:700;--nb:#0d2c4f;--nt:#f2f8ff;--pg:#ffd166;font-family:"IBM Plex Sans",${SANS}}
#ax.gcb:not(.fs){border-color:#9fd3ff}
#ax.gcb h2{background:#0d2c4f;color:#f2f8ff;border:2px solid #9fd3ff}
#ax.gcb .c{border-style:dashed;border-color:#3a77ae}
`,
  },
  {
    kode: 'alam', nama: 'Alam', ket: 'Hijau daun, krem, bentuk organik', kelas: 'gal',
    bg: '#F1F4E4', huruf: '#22351F', aksen: '#3F7D3A', font: 'family=Fredoka:wght@600&family=Nunito:wght@600;800',
    css: String.raw`
#ax.gal{--k:#22351f;--p:#f6d3c8;--y:#f3e3a1;--t:#c5e6d8;--v:#dcd6ea;--o:#f4d3ab;--g:#cfe5b0;--sf:#fffef7;--lw:2px;--rd:22px 8px 22px 8px;--sh:0 6px 14px -8px rgba(34,53,31,.5);--ac:#2f6b2f;--at:#fff;--bg:radial-gradient(circle at 100% 0,#cfe5b0 0,#cfe5b0 120px,transparent 121px),radial-gradient(circle at 0 100%,#dbe8c2 0,#dbe8c2 170px,transparent 171px),#f1f4e4;--hf:Fredoka,Nunito,${SANS};--hw:600;--nb:#2c4a27;--pg:#d98e3a;font-family:Nunito,${SANS}}
#ax.gal h2{background:#2f6b2f;color:#fff;border-color:#2f6b2f}
#ax.gal .big{color:#2a5c2a}
#ax.gal .c{border-color:#9dbb87}
`,
  },
  {
    kode: 'batik', nama: 'Batik Nusantara', ket: 'Motif kawung, cokelat sogan, emas', kelas: 'gbt',
    bg: '#F8EDD8', huruf: '#3A2312', aksen: '#8A4B1F', font: 'family=Marcellus&family=Mulish:wght@500;800',
    css: String.raw`
#ax.gbt{--k:#3a2312;--p:#f0cdb8;--y:#f0d58c;--t:#cfdfc9;--v:#e0d1dc;--o:#edc494;--g:#d9dda6;--sf:#fffaf0;--lw:2px;--rd:10px;--sh:0 3px 0 rgba(58,35,18,.35);--ac:#7a3e18;--at:#fff7e6;--bg:radial-gradient(ellipse 9px 15px at 50% 0,rgba(138,75,31,.1) 98%,transparent) 0 0/44px 44px,radial-gradient(ellipse 9px 15px at 50% 100%,rgba(138,75,31,.1) 98%,transparent) 0 0/44px 44px,radial-gradient(ellipse 15px 9px at 0 50%,rgba(138,75,31,.1) 98%,transparent) 0 0/44px 44px,radial-gradient(ellipse 15px 9px at 100% 50%,rgba(138,75,31,.1) 98%,transparent) 0 0/44px 44px,#f8edd8;--hf:Marcellus,Georgia,serif;--hw:700;--nb:#4a2a13;--nt:#fff7e6;--pg:#c98a1b;font-family:Mulish,${SANS}}
#ax.gbt h2{background:#5b3216;color:#ffe9b8;border:2px solid #c98a1b;box-shadow:inset 0 0 0 3px #5b3216,inset 0 0 0 4px #c98a1b;padding:10px 22px}
#ax.gbt .big{background:rgba(248,237,216,.92);color:#5b3216}
#ax.gbt .s>p,#ax.gbt .km{background:rgba(248,237,216,.92)}
#ax.gbt .c{border-color:#c98a1b}
`,
  },
  {
    kode: 'piksel', nama: 'Piksel', ket: 'Nuansa gim klasik, sudut bertingkat', kelas: 'gpx',
    bg: '#D9F2FF', huruf: '#1B1F3B', aksen: '#E23D5B', font: 'family=Pixelify+Sans:wght@700',
    css: String.raw`
#ax.gpx{--k:#1b1f3b;--p:#ffb8c6;--y:#ffd23f;--t:#8fe3d5;--v:#cdbcff;--o:#ffbe7a;--g:#b5e87a;--lw:4px;--rd:0px;--sh:inset -4px -4px 0 rgba(27,31,59,.16);--sb:inset -4px -4px 0 rgba(27,31,59,.25);--bg:linear-gradient(#7bc95a,#7bc95a) left bottom var(--nv)/100% 26px no-repeat,linear-gradient(#5aa63f,#5aa63f) left bottom calc(var(--nv) + 26px)/100% 6px no-repeat,conic-gradient(#d9f2ff 25%,#cdecff 0 50%,#d9f2ff 0 75%,#cdecff 0) 0 0/32px 32px;--hf:"Pixelify Sans","Courier New",monospace;--hw:700;--nb:#1b1f3b;--pg:#e23d5b;font-family:${SANS}}
#ax.gpx h2{background:#ffd23f;letter-spacing:.02em}
#ax.gpx .kg-ik,#ax.gpx .im{image-rendering:auto}
#ax.gpx .c,#ax.gpx h2,#ax.gpx button{clip-path:polygon(0 6px,6px 6px,6px 0,calc(100% - 6px) 0,calc(100% - 6px) 6px,100% 6px,100% calc(100% - 6px),calc(100% - 6px) calc(100% - 6px),calc(100% - 6px) 100%,6px 100%,6px calc(100% - 6px),0 calc(100% - 6px))}
`,
  },
];

export const petaGaya = <T>(ambil: (g: DefinisiGaya) => T): Record<GayaTambahan, T> =>
  Object.fromEntries(GAYA_TAMBAHAN.map((g) => [g.kode, ambil(g)])) as Record<GayaTambahan, T>;

export const cssGayaTambahan = (kode: string): string => {
  const g = GAYA_TAMBAHAN.find((x) => x.kode === kode);
  return g ? CSS_GAYA_DASAR + g.css : '';
};
