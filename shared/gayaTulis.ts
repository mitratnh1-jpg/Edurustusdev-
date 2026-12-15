export type Klise = { pola: RegExp; label: string; saran: string };

const L = '(?<![\\p{L}])';
const R = '(?![\\p{L}])';
const k = (src: string, label: string, saran: string): Klise => ({ pola: new RegExp(`${L}(?:${src})${R}`, 'giu'), label, saran });

export const KLISE: Klise[] = [
  k('bukan\\s+(?:hanya|sekadar|sekedar|cuma|semata)[^.!?\\n]{0,90}?(?:melainkan|tetapi\\s+juga|namun\\s+juga|tapi\\s+juga)', 'bukan hanya X, melainkan Y', 'Tulis langsung apa Y itu, tanpa membandingkannya dengan X.'),
  k('tidak\\s+hanya[^.!?\\n]{0,90}?(?:tetapi\\s+juga|namun\\s+juga|tapi\\s+juga)', 'tidak hanya X, tetapi juga Y', 'Pecah menjadi dua kalimat pendek atau sebut keduanya dalam daftar.'),
  k('lebih\\s+dari\\s+(?:sekadar|sekedar)', 'lebih dari sekadar', 'Sebut fungsi sebenarnya.'),
  k('sekadar|sekedar', 'sekadar', 'Hapus kata ini atau pakai "hanya" bila memang membatasi.'),
  k('melainkan', 'melainkan', 'Pakai "tetapi" atau susun ulang menjadi dua kalimat.'),
  k('bukan\\s+(?:hanya|cuma)', 'bukan hanya', 'Nyatakan hal yang benar secara langsung.'),
  k('(?:di|pada|dalam)\\s+era\\s+(?:digital|modern|globalisasi|teknologi|disrupsi|industri\\s+4\\.0)(?:\\s+ini)?', 'di era digital', 'Mulai dari masalah di kelas, bukan dari zaman.'),
  k('(?:di|pada)\\s+(?:zaman|masa)\\s+(?:modern|sekarang|digital|kini)', 'di zaman modern', 'Mulai dari masalah di kelas, bukan dari zaman.'),
  k('di\\s+tengah\\s+(?:pesatnya|derasnya|perkembangan|kemajuan|arus)[^.!?\\n]{0,40}', 'di tengah pesatnya perkembangan', 'Hapus kalimat pembuka umum ini.'),
  k('seiring\\s+(?:dengan\\s+)?(?:perkembangan|kemajuan|berkembangnya|majunya)\\s+(?:zaman|teknologi)', 'seiring perkembangan zaman', 'Hapus kalimat pembuka umum ini.'),
  k('dunia\\s+pendidikan\\s+(?:yang\\s+)?(?:terus\\s+)?berkembang', 'dunia pendidikan yang terus berkembang', 'Sebut konteks yang spesifik.'),
  k('revolusi(?:oner)?|game[\\s-]?changer|transformatif|mendisrupsi', 'revolusioner / game changer', 'Ganti dengan contoh perubahan yang nyata.'),
  k('menyelami|mengupas\\s+tuntas|mari\\s+kita\\s+(?:selami|jelajahi|kupas|telusuri)', 'menyelami / mari kita jelajahi', 'Langsung masuk ke isi.'),
  k('(?:tidak|tak)\\s+(?:dapat|bisa)\\s+dipungkiri(?:\\s+bahwa)?', 'tidak dapat dipungkiri', 'Hapus; langsung sebut faktanya.'),
  k('(?:perlu|penting\\s+untuk)\\s+(?:diingat|dicatat|digarisbawahi)(?:\\s+bahwa)?', 'perlu diingat bahwa', 'Hapus pengantarnya; tulis hal yang perlu diingat.'),
  k('pada\\s+akhirnya|dapat\\s+disimpulkan\\s+bahwa', 'pada akhirnya', 'Akhiri pada langkah atau fakta terakhir, bukan rangkuman.'),
  k('tanpa\\s+batas|tak\\s+terbatas|tiada\\s+batas|tak\\s+terhingga', 'tanpa batas', 'Sebut batas yang sebenarnya.'),
  k('kunci\\s+(?:utama|sukses|keberhasilan)', 'kunci sukses', 'Sebut langkah atau syarat yang konkret.'),
  k('solusi\\s+(?:ideal|terbaik|inovatif|komprehensif|menyeluruh)', 'solusi terbaik / inovatif', 'Sebut masalah dan cara kerjanya.'),
  k('secara\\s+(?:holistik|komprehensif)|holistik|sinergi|lanskap|seamless', 'holistik / sinergi / lanskap', 'Pakai kata sehari-hari yang lebih tepat.'),
  k('memberdayakan|pemberdayaan', 'memberdayakan', 'Sebut apa yang bisa dikerjakan guru atau murid.'),
  k('membuka\\s+(?:pintu|peluang|jalan)\\s+(?:baru|bagi|untuk)', 'membuka pintu baru', 'Sebut peluangnya secara spesifik.'),
];

export type TemuanKlise = { label: string; saran: string; jumlah: number; contoh: string };

export function periksaKlise(teks: string): TemuanKlise[] {
  const src = String(teks ?? '').replace(/```[\s\S]*?```/g, ' ');
  const out: TemuanKlise[] = [];
  const dipakai: [number, number][] = [];
  for (const x of KLISE) {
    let jumlah = 0, contoh = '';
    x.pola.lastIndex = 0;
    for (const m of src.matchAll(x.pola)) {
      const a = m.index ?? 0, b = a + m[0].length;
      if (dipakai.some(([s, e]) => a < e && b > s)) continue;
      dipakai.push([a, b]);
      jumlah++;
      if (!contoh) contoh = m[0].replace(/\s+/g, ' ').slice(0, 90);
    }
    if (jumlah) out.push({ label: x.label, saran: x.saran, jumlah, contoh });
  }
  const pisah = (src.match(/—/g) || []).length;
  if (pisah >= 3) out.push({ label: 'tanda pisah panjang (—)', saran: 'Ganti sebagian dengan titik atau koma.', jumlah: pisah, contoh: '—' });
  return out;
}

export const ATURAN_GAYA = `## Gaya bahasa (wajib dipatuhi)
Tulis seperti guru berpengalaman yang menjelaskan kepada rekan sejawat: langsung, konkret, tenang.
- Kalimat pertama sudah memuat informasi. Jangan membuka dengan kalimat umum tentang zaman, teknologi, atau dunia pendidikan.
- Jangan memakai pola kontras klise: "bukan sekadar X, melainkan Y", "bukan hanya X, tetapi juga Y", "tidak hanya X, tetapi juga Y", "lebih dari sekadar X". Nyatakan saja apa X itu.
- Kata dan frasa DILARANG: sekadar, sekedar, melainkan, bukan hanya, bukan cuma, lebih dari sekadar, di era digital, di zaman modern, di tengah pesatnya perkembangan, seiring perkembangan zaman, dunia pendidikan yang terus berkembang, revolusioner, game changer, transformatif, menyelami, mengupas tuntas, mari kita jelajahi, tidak dapat dipungkiri, perlu diingat bahwa, penting untuk dicatat, pada akhirnya, tanpa batas, tak terbatas, kunci sukses, solusi terbaik, solusi inovatif, holistik, sinergi, lanskap, memberdayakan, membuka pintu baru.
- Ganti kata sifat penilaian ("luar biasa", "canggih", "efektif") dengan contoh, langkah, atau angka yang bersumber.
- Variasikan panjang kalimat. Jangan menulis tiga kalimat berturut-turut dengan pola yang sama, dan jangan menyusun daftar tiga kata sifat berulang.
- Hindari pertanyaan retoris, tanda seru, dan tanda pisah panjang (—) berulang.
- Jangan menutup dengan paragraf ajakan atau rangkuman yang mengulang isi. Akhiri pada langkah, fakta, atau batasan terakhir.
- Sebelum menjawab, baca ulang draf dan tulis ulang setiap kalimat yang memuat kata atau pola terlarang di atas.`;
