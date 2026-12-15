/**
 * Pustaka ikon untuk ilustrasi slide HTML (penanda [Ilustrasi] dan ikon kartu kosakata).
 *
 * Tiga sumber, berurutan:
 *  1. Ikon SVG buatan sendiri (isi SVG tetap, bukan dari AI) memakai warna tema deck (var(--k), var(--y), dst.),
 *     jadi otomatis serasi dengan semua gaya deck.
 *  2. Kamus kata -> emoji (Indonesia dan Inggris) untuk benda umum di luar pustaka SVG.
 *  3. Emoji langsung (guru atau AI menulis emoji).
 * Nama yang tidak dikenal ditampilkan sebagai kartu teks, dan dilaporkan oleh pemeriksa agar guru bisa memperbaikinya.
 * Murni (tanpa DOM) dan aman: tidak ada HTML dari pengguna yang disisipkan tanpa escape.
 */

const K = 'stroke="var(--k)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';

/** Isi SVG (viewBox 0 0 64 64). Warna isi memakai variabel tema: --p merah muda, --y kuning, --t tosca, --v ungu, --o oranye, --g hijau. */
const SVG: Record<string, string> = {
  matahari: `<g class="kg-spin-pelan"><path d="M32 4v8M32 52v8M4 32h8M52 32h8M12 12l6 6M46 46l6 6M12 52l6-6M46 18l6-6" ${K} fill="none"/></g><circle cx="32" cy="32" r="13" fill="var(--y)" ${K}/>`,
  bulan: `<path d="M44 40A20 20 0 0 1 24 10a20 20 0 1 0 28 30z" fill="var(--y)" ${K}/><circle cx="46" cy="16" r="2" fill="var(--k)"/><circle cx="54" cy="26" r="1.5" fill="var(--k)"/>`,
  bintang: `<path d="M32 6l7.5 16.5 18 2-13.4 12 3.8 17.8L32 45l-15.9 9.3 3.8-17.8L6.5 24.5l18-2z" fill="var(--y)" ${K}/>`,
  awan: `<path d="M18 46a11 11 0 0 1-1-21.9A15 15 0 0 1 45 20a13 13 0 0 1 2 26z" fill="#fff" ${K}/>`,
  hujan: `<path d="M18 36a11 11 0 0 1-1-21.9A15 15 0 0 1 45 10a13 13 0 0 1 2 26z" fill="#fff" ${K}/><path d="M20 44l-3 8M32 44l-3 8M44 44l-3 8" stroke="var(--t)" stroke-width="4" stroke-linecap="round"/>`,
  petir: `<path d="M36 4L14 36h14l-4 24 26-34H34z" fill="var(--y)" ${K}/>`,
  api: `<path d="M32 4c2 10 14 16 14 30a14 14 0 0 1-28 0c0-6 3-9 6-12 0 6 3 8 5 8-2-10 0-18 3-26z" fill="var(--o)" ${K}/><path d="M32 58a7 7 0 0 1-7-7c0-5 4-7 7-12 3 5 7 7 7 12a7 7 0 0 1-7 7z" fill="var(--y)" ${K}/>`,
  air: `<path d="M32 6C22 22 14 30 14 40a18 18 0 0 0 36 0C50 30 42 22 32 6z" fill="var(--t)" ${K}/><path d="M24 42a8 8 0 0 0 6 8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`,
  bumi: `<circle cx="32" cy="32" r="26" fill="var(--t)" ${K}/><path d="M16 20c6-2 8 2 12 0s4 6 0 8-8 0-8 6-6 2-8-4 0-8 4-10zM38 38c4-2 8 0 10 4s-2 8-6 8-6-8-4-12z" fill="var(--g)" ${K}/>`,
  gunung: `<path d="M4 54L24 16l12 20 8-12 16 30z" fill="var(--g)" ${K}/><path d="M18 27l6-11 6 10-6-3z" fill="#fff" ${K}/>`,
  pohon: `<rect x="28" y="38" width="8" height="20" fill="var(--o)" ${K}/><circle cx="32" cy="26" r="18" fill="var(--g)" ${K}/>`,
  tumbuhan: `<path d="M32 58V30" ${K} fill="none"/><path d="M32 34C20 36 14 28 14 18c10 0 18 4 18 16zM32 28c0-10 8-16 18-16 0 10-6 18-18 16z" fill="var(--g)" ${K}/><path d="M18 58h28" ${K} fill="none"/>`,
  bunga: `<path d="M32 60V34" ${K} fill="none"/><g fill="var(--p)" ${K}><circle cx="32" cy="12" r="8"/><circle cx="46" cy="22" r="8"/><circle cx="40" cy="38" r="8" transform="translate(-8 -6)"/><circle cx="18" cy="22" r="8"/><circle cx="24" cy="30" r="8" transform="translate(0 -4)"/></g><circle cx="32" cy="24" r="7" fill="var(--y)" ${K}/>`,
  apel: `<path d="M32 18c-8-6-22-2-22 14 0 14 8 26 16 26 3 0 4-2 6-2s3 2 6 2c8 0 16-12 16-26 0-16-14-20-22-14z" fill="var(--p)" ${K}/><path d="M32 18c0-6 2-10 6-12" ${K} fill="none"/><path d="M36 10c4-4 10-2 10-2s-2 6-8 6z" fill="var(--g)" ${K}/>`,
  buku: `<path d="M6 12c10-3 20-2 26 4v38c-6-6-16-7-26-4zM58 12c-10-3-20-2-26 4v38c6-6 16-7 26-4z" fill="var(--v)" ${K}/><path d="M14 22c5-1 9 0 12 2M14 32c5-1 9 0 12 2M38 24c3-2 7-3 12-2M38 34c3-2 7-3 12-2" ${K} fill="none"/>`,
  pensil: `<path d="M10 54l4-14L42 12l10 10-28 28z" fill="var(--y)" ${K}/><path d="M36 18l10 10M14 40l10 10" ${K} fill="none"/><path d="M10 54l4-14 10 10z" fill="#fff" ${K}/><path d="M42 12l4-4 10 10-4 4z" fill="var(--p)" ${K}/>`,
  lampu: `<path d="M32 6a18 18 0 0 0-10 33c2 2 3 4 3 7h14c0-3 1-5 3-7A18 18 0 0 0 32 6z" fill="var(--y)" ${K}/><path d="M25 52h14M27 58h10" ${K} fill="none"/>`,
  'roda-gigi': `<path d="M28 4h8l2 8 6 3 7-4 6 6-4 7 3 6 8 2v8l-8 2-3 6 4 7-6 6-7-4-6 3-2 8h-8l-2-8-6-3-7 4-6-6 4-7-3-6-8-2v-8l8-2 3-6-4-7 6-6 7 4 6-3z" fill="var(--o)" ${K} transform="translate(2 2) scale(.9)"/><circle cx="32" cy="32" r="9" fill="#fff" ${K}/>`,
  magnet: `<path d="M12 8h14v26a6 6 0 0 0 12 0V8h14v26a20 20 0 0 1-40 0z" fill="var(--p)" ${K}/><path d="M12 8h14v10H12zM38 8h14v10H38z" fill="#fff" ${K}/>`,
  baterai: `<rect x="6" y="20" width="46" height="26" rx="4" fill="#fff" ${K}/><rect x="52" y="28" width="6" height="10" fill="var(--k)"/><rect x="11" y="25" width="10" height="16" fill="var(--g)"/><rect x="24" y="25" width="10" height="16" fill="var(--g)"/>`,
  jam: `<circle cx="32" cy="32" r="26" fill="#fff" ${K}/><path d="M32 16v16l10 6" ${K} fill="none"/><circle cx="32" cy="32" r="2.5" fill="var(--k)"/>`,
  hati: `<path d="M32 56C10 40 6 28 6 20a13 13 0 0 1 26-3 13 13 0 0 1 26 3c0 8-4 20-26 36z" fill="var(--p)" ${K}/>`,
  orang: `<circle cx="32" cy="18" r="11" fill="var(--o)" ${K}/><path d="M10 58c0-14 9-22 22-22s22 8 22 22z" fill="var(--t)" ${K}/>`,
  rumah: `<path d="M6 32L32 8l26 24" ${K} fill="none"/><path d="M12 28v28h40V28" fill="var(--y)" ${K}/><rect x="26" y="38" width="12" height="18" fill="var(--o)" ${K}/>`,
  mobil: `<path d="M6 40V30l8-3 8-10h20l8 10 8 3v10z" fill="var(--t)" ${K}/><path d="M24 20l-5 8h26l-5-8z" fill="#fff" ${K}/><circle cx="19" cy="42" r="7" fill="var(--k)"/><circle cx="45" cy="42" r="7" fill="var(--k)"/><circle cx="19" cy="42" r="2.5" fill="#fff"/><circle cx="45" cy="42" r="2.5" fill="#fff"/>`,
  pesawat: `<path d="M58 8L4 30l16 6 6 16 8-10 14 10z" fill="#fff" ${K}/><path d="M20 36l38-28-30 34" ${K} fill="none"/>`,
  komputer: `<rect x="6" y="8" width="52" height="34" rx="3" fill="var(--t)" ${K}/><rect x="11" y="13" width="42" height="24" fill="#fff" stroke="var(--k)" stroke-width="2"/><path d="M24 56h16M32 42v14" ${K} fill="none"/>`,
  telepon: `<rect x="18" y="4" width="28" height="56" rx="6" fill="var(--v)" ${K}/><rect x="22" y="12" width="20" height="34" fill="#fff" stroke="var(--k)" stroke-width="2"/><circle cx="32" cy="53" r="2.5" fill="var(--k)"/>`,
  surat: `<rect x="5" y="12" width="54" height="40" rx="4" fill="#fff" ${K}/><path d="M6 15l26 20 26-20" ${K} fill="none"/>`,
  centang: `<circle cx="32" cy="32" r="26" fill="var(--g)" ${K}/><path d="M19 33l9 9 17-19" stroke="var(--k)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  silang: `<circle cx="32" cy="32" r="26" fill="var(--p)" ${K}/><path d="M22 22l20 20M42 22L22 42" stroke="var(--k)" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  tanya: `<circle cx="32" cy="32" r="26" fill="var(--y)" ${K}/><path d="M24 25a8 8 0 1 1 11 7c-3 2-3 4-3 6" stroke="var(--k)" stroke-width="4.5" stroke-linecap="round" fill="none"/><circle cx="32" cy="48" r="3" fill="var(--k)"/>`,
  seru: `<circle cx="32" cy="32" r="26" fill="var(--o)" ${K}/><path d="M32 16v20" stroke="var(--k)" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="46" r="3.2" fill="var(--k)"/>`,
  telinga: `<path d="M22 54c4 4 14 4 16-6 1-6 8-8 8-20a16 16 0 0 0-32 0v6" fill="var(--o)" ${K}/><path d="M26 26a6 6 0 0 1 12 0c0 6-6 6-6 12" ${K} fill="none"/>`,
  mata: `<path d="M4 32C12 18 22 12 32 12s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z" fill="#fff" ${K}/><circle cx="32" cy="32" r="11" fill="var(--t)" ${K}/><circle cx="32" cy="32" r="4" fill="var(--k)"/>`,
  speaker: `<path d="M8 24h12l14-12v40L20 40H8z" fill="var(--v)" ${K}/><path d="M42 22a14 14 0 0 1 0 20M48 14a24 24 0 0 1 0 36" ${K} fill="none"/>`,
  atom: `<ellipse cx="32" cy="32" rx="27" ry="10" fill="none" ${K}/><ellipse cx="32" cy="32" rx="27" ry="10" fill="none" ${K} transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="27" ry="10" fill="none" ${K} transform="rotate(120 32 32)"/><circle cx="32" cy="32" r="6" fill="var(--y)" ${K}/>`,
  labu: `<path d="M26 6h12M28 6v16L10 52a4 4 0 0 0 4 6h36a4 4 0 0 0 4-6L36 22V6" fill="#fff" ${K}/><path d="M18 42h28l6 10a3 3 0 0 1-3 4H15a3 3 0 0 1-3-4z" fill="var(--t)" ${K}/>`,
  grafik: `<path d="M8 8v48h48" ${K} fill="none"/><rect x="14" y="34" width="8" height="22" fill="var(--t)" ${K}/><rect x="28" y="22" width="8" height="34" fill="var(--y)" ${K}/><rect x="42" y="12" width="8" height="44" fill="var(--p)" ${K}/>`,
  kalkulator: `<rect x="12" y="4" width="40" height="56" rx="5" fill="var(--v)" ${K}/><rect x="18" y="10" width="28" height="12" fill="#fff" stroke="var(--k)" stroke-width="2"/><g fill="var(--k)"><circle cx="22" cy="32" r="3"/><circle cx="32" cy="32" r="3"/><circle cx="42" cy="32" r="3"/><circle cx="22" cy="42" r="3"/><circle cx="32" cy="42" r="3"/><circle cx="42" cy="42" r="3"/><circle cx="22" cy="52" r="3"/><circle cx="32" cy="52" r="3"/><circle cx="42" cy="52" r="3"/></g>`,
  roket: `<path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#fff" ${K}/><circle cx="32" cy="24" r="5" fill="var(--t)" ${K}/><path d="M20 38l-8 10 10-2zM44 38l8 10-10-2z" fill="var(--p)" ${K}/><path d="M26 44h12l-6 14z" fill="var(--o)" ${K}/>`,
  koin: `<circle cx="32" cy="32" r="24" fill="var(--y)" ${K}/><circle cx="32" cy="32" r="16" fill="none" stroke="var(--k)" stroke-width="2"/><path d="M36 26c-1-3-9-3-9 1s9 2 9 7-8 4-9 1M32 20v4M32 40v4" ${K} fill="none"/>`,
  trofi: `<path d="M20 6h24v16a12 12 0 0 1-24 0z" fill="var(--y)" ${K}/><path d="M20 12h-8c0 10 4 14 9 14M44 12h8c0 10-4 14-9 14" ${K} fill="none"/><path d="M32 34v12" ${K} fill="none"/><path d="M26 46h12v10H26z" fill="var(--o)" ${K}/><path d="M22 58h20" ${K} fill="none"/>`,
  perisai: `<path d="M32 4l22 8v18c0 14-9 24-22 30C19 54 10 44 10 30V12z" fill="var(--t)" ${K}/><path d="M22 32l7 7 13-14" stroke="var(--k)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  lokasi: `<path d="M32 60C18 42 14 34 14 26a18 18 0 0 1 36 0c0 8-4 16-18 34z" fill="var(--p)" ${K}/><circle cx="32" cy="26" r="7" fill="#fff" ${K}/>`,
  otak: `<path d="M26 10a10 10 0 0 0-11 10 9 9 0 0 0-4 14 9 9 0 0 0 6 14 10 10 0 0 0 19 4V14a8 8 0 0 0-10-4z" fill="var(--p)" ${K}/><path d="M38 10a10 10 0 0 1 11 10 9 9 0 0 1 4 14 9 9 0 0 1-6 14 10 10 0 0 1-9 6" fill="var(--p)" ${K}/><path d="M32 14v40" ${K} fill="none"/>`,
  kamera: `<rect x="6" y="16" width="52" height="38" rx="6" fill="var(--v)" ${K}/><path d="M22 16l4-8h12l4 8" ${K} fill="none"/><circle cx="32" cy="35" r="11" fill="#fff" ${K}/><circle cx="32" cy="35" r="5" fill="var(--t)" ${K}/>`,
  gembok: `<path d="M20 28V20a12 12 0 0 1 24 0v8" ${K} fill="none"/><rect x="12" y="28" width="40" height="30" rx="5" fill="var(--y)" ${K}/><circle cx="32" cy="42" r="4" fill="var(--k)"/>`,
  segitiga: `<path d="M32 8L58 54H6z" fill="var(--y)" ${K}/><path d="M32 8v46" ${K} fill="none" stroke-dasharray="4 4"/>`,
  kubus: `<path d="M8 20L32 8l24 12v26L32 58 8 46z" fill="var(--t)" ${K}/><path d="M8 20l24 12 24-12M32 32v26" ${K} fill="none"/>`,
};

/** Sinonim -> nama ikon SVG. Kunci sudah dinormalkan (huruf kecil, tanpa aksen, spasi menjadi "-"). */
const ALIAS: Record<string, string> = {
  sun: 'matahari', matahari: 'matahari', surya: 'matahari', cahaya: 'matahari',
  moon: 'bulan', bulan: 'bulan', malam: 'bulan',
  star: 'bintang', bintang: 'bintang',
  cloud: 'awan', awan: 'awan', mendung: 'awan',
  rain: 'hujan', hujan: 'hujan',
  lightning: 'petir', petir: 'petir', kilat: 'petir', listrik: 'petir', energi: 'petir',
  fire: 'api', api: 'api', panas: 'api',
  water: 'air', air: 'air', tetes: 'air', 'tetes-air': 'air', embun: 'air',
  earth: 'bumi', bumi: 'bumi', dunia: 'bumi', globe: 'bumi',
  mountain: 'gunung', gunung: 'gunung',
  tree: 'pohon', pohon: 'pohon',
  plant: 'tumbuhan', tumbuhan: 'tumbuhan', tanaman: 'tumbuhan', tunas: 'tumbuhan', daun: 'tumbuhan', sprout: 'tumbuhan',
  flower: 'bunga', bunga: 'bunga',
  apple: 'apel', apel: 'apel', buah: 'apel', fruit: 'apel',
  book: 'buku', buku: 'buku', baca: 'buku', membaca: 'buku', reading: 'buku',
  pencil: 'pensil', pensil: 'pensil', pena: 'pensil', menulis: 'pensil', writing: 'pensil', tulis: 'pensil',
  bulb: 'lampu', lampu: 'lampu', ide: 'lampu', idea: 'lampu', gagasan: 'lampu',
  gear: 'roda-gigi', 'roda-gigi': 'roda-gigi', mesin: 'roda-gigi', engine: 'roda-gigi', sistem: 'roda-gigi', proses: 'roda-gigi',
  magnet: 'magnet', magnetik: 'magnet',
  battery: 'baterai', baterai: 'baterai', aki: 'baterai', accu: 'baterai',
  clock: 'jam', jam: 'jam', waktu: 'jam', time: 'jam',
  heart: 'hati', hati: 'hati', cinta: 'hati', love: 'hati',
  person: 'orang', orang: 'orang', murid: 'orang', siswa: 'orang', student: 'orang', people: 'orang', teman: 'orang',
  house: 'rumah', home: 'rumah', rumah: 'rumah',
  car: 'mobil', mobil: 'mobil', kendaraan: 'mobil',
  plane: 'pesawat', airplane: 'pesawat', pesawat: 'pesawat',
  computer: 'komputer', komputer: 'komputer', laptop: 'komputer', pc: 'komputer',
  phone: 'telepon', telepon: 'telepon', hp: 'telepon', ponsel: 'telepon', smartphone: 'telepon', handphone: 'telepon',
  mail: 'surat', email: 'surat', surat: 'surat', letter: 'surat', pesan: 'surat',
  check: 'centang', centang: 'centang', benar: 'centang', correct: 'centang', ya: 'centang',
  cross: 'silang', silang: 'silang', salah: 'silang', wrong: 'silang', tidak: 'silang',
  question: 'tanya', tanya: 'tanya', pertanyaan: 'tanya', '?': 'tanya',
  exclamation: 'seru', seru: 'seru', penting: 'seru', perhatian: 'seru', warning: 'seru',
  ear: 'telinga', telinga: 'telinga', listening: 'telinga', dengar: 'telinga', mendengar: 'telinga', simak: 'telinga',
  eye: 'mata', mata: 'mata', lihat: 'mata', melihat: 'mata', observe: 'mata', amati: 'mata',
  speaker: 'speaker', suara: 'speaker', audio: 'speaker', sound: 'speaker', bicara: 'speaker',
  atom: 'atom', molekul: 'atom', partikel: 'atom', kimia: 'labu', flask: 'labu', labu: 'labu', erlenmeyer: 'labu', laboratorium: 'labu',
  graph: 'grafik', grafik: 'grafik', statistik: 'grafik', diagram: 'grafik', data: 'grafik',
  calculator: 'kalkulator', kalkulator: 'kalkulator', hitung: 'kalkulator', matematika: 'kalkulator',
  rocket: 'roket', roket: 'roket', luncur: 'roket',
  coin: 'koin', koin: 'koin',
  trophy: 'trofi', trofi: 'trofi', juara: 'trofi',
  shield: 'perisai', perisai: 'perisai', aman: 'perisai', keamanan: 'perisai',
  location: 'lokasi', lokasi: 'lokasi',
  brain: 'otak', otak: 'otak',
  camera: 'kamera', kamera: 'kamera', foto: 'kamera',
  lock: 'gembok', gembok: 'gembok',
  triangle: 'segitiga', segitiga: 'segitiga', kubus: 'kubus', cube: 'kubus', bangun: 'kubus',
};

/** Kata/benda umum -> emoji. Untuk benda di luar pustaka SVG. */
const EMOJI: Record<string, string> = {
  sepeda: '🚲', bicycle: '🚲', bike: '🚲', motor: '🏍️', motorcycle: '🏍️', bus: '🚌', kereta: '🚆', train: '🚆', kapal: '🚢', ship: '🚢', perahu: '⛵', boat: '⛵', truk: '🚚', truck: '🚚', helikopter: '🚁',
  burung: '🐦', bird: '🐦', ikan: '🐟', fish: '🐟', kucing: '🐱', cat: '🐱', anjing: '🐶', dog: '🐶', sapi: '🐄', cow: '🐄', ayam: '🐔', chicken: '🐔', kupu: '🦋', 'kupu-kupu': '🦋', butterfly: '🦋', lebah: '🐝', bee: '🐝', semut: '🐜', ular: '🐍', kuda: '🐴', gajah: '🐘', harimau: '🐯', katak: '🐸', kelinci: '🐰', monyet: '🐵', kura: '🐢', penyu: '🐢',
  nasi: '🍚', rice: '🍚', roti: '🍞', bread: '🍞', susu: '🥛', milk: '🥛', kopi: '☕', coffee: '☕', teh: '🍵', tea: '🍵', telur: '🥚', egg: '🥚', pisang: '🍌', banana: '🍌', jeruk: '🍊', orange: '🍊', semangka: '🍉', anggur: '🍇', wortel: '🥕', carrot: '🥕', sayur: '🥦', sayuran: '🥦', makan: '🍽️', eat: '🍽️', makanan: '🍱', food: '🍱', minum: '🥤', drink: '🥤', pizza: '🍕', burger: '🍔', kue: '🍰', cake: '🍰', es: '🍦',
  tidur: '😴', sleep: '😴', olahraga: '🏃', lari: '🏃', run: '🏃', renang: '🏊', swim: '🏊', bola: '⚽', ball: '⚽', sepakbola: '⚽', football: '⚽', basket: '🏀', badminton: '🏸', gitar: '🎸', guitar: '🎸', musik: '🎵', music: '🎵', lagu: '🎵', nyanyi: '🎤', sing: '🎤', menari: '💃', dance: '💃', lukis: '🎨', paint: '🎨', teater: '🎭',
  sekolah: '🏫', school: '🏫', guru: '🧑‍🏫', teacher: '🧑‍🏫', tas: '🎒', bag: '🎒', backpack: '🎒', kelas: '🏫', kalkulator: '🧮', calculator: '🧮', penggaris: '📏', ruler: '📏', gunting: '✂️', scissors: '✂️', catatan: '📝', note: '📝', notes: '📝', kertas: '📄', paper: '📄', folder: '📁', kalender: '📅', calendar: '📅', peta: '🗺️', map: '🗺️', bendera: '🚩', flag: '🚩', piala: '🏆', trofi: '🏆', trophy: '🏆', medali: '🏅', target: '🎯', kunci: '🔑', key: '🔑', gembok: '🔒', lock: '🔒', perisai: '🛡️', shield: '🛡️',
  mikroskop: '🔬', microscope: '🔬', teleskop: '🔭', telescope: '🔭', tabung: '🧪', 'tabung-reaksi': '🧪', percobaan: '🧪', eksperimen: '🧪', experiment: '🧪', lab: '🧪', atom: '⚛️', dna: '🧬', otak: '🧠', brain: '🧠', jantung: '🫀', paru: '🫁', 'paru-paru': '🫁', gigi: '🦷', tulang: '🦴', obat: '💊', medicine: '💊', suntik: '💉', dokter: '🧑‍⚕️', doctor: '🧑‍⚕️', virus: '🦠', bakteri: '🦠', bacteria: '🦠',
  uang: '💵', money: '💵', koin: '🪙', coin: '🪙', dompet: '👛', bank: '🏦', belanja: '🛒', shopping: '🛒', toko: '🏪', shop: '🏪', grafik: '📊', chart: '📊', naik: '📈', turun: '📉',
  palu: '🔨', hammer: '🔨', obeng: '🪛', screwdriver: '🪛', 'kunci-inggris': '🔧', wrench: '🔧', gergaji: '🪚', saw: '🪚', kabel: '🔌', colokan: '🔌', plug: '🔌', printer: '🖨️', kamera: '📷', camera: '📷', video: '🎬', film: '🎬', mikrofon: '🎤', microphone: '🎤', headphone: '🎧', earphone: '🎧', radio: '📻', tv: '📺', televisi: '📺', internet: '🌐', web: '🌐', wifi: '📶', robot: '🤖', roket: '🚀', rocket: '🚀', satelit: '🛰️', ruang: '🌌', angkasa: '🌌', helm: '⛑️', rem: '🛑', stop: '🛑', ban: '🛞', tire: '🛞', bensin: '⛽', fuel: '⛽', oli: '🛢️', oil: '🛢️', pabrik: '🏭', factory: '🏭', gedung: '🏢', building: '🏢', jembatan: '🌉', bridge: '🌉', jalan: '🛣️', road: '🛣️', 'lampu-lalu-lintas': '🚦', traffic: '🚦',
  salju: '❄️', snow: '❄️', angin: '💨', wind: '💨', pelangi: '🌈', rainbow: '🌈', badai: '🌪️', storm: '🌪️', pantai: '🏖️', beach: '🏖️', laut: '🌊', sea: '🌊', ocean: '🌊', gelombang: '🌊', wave: '🌊', sungai: '🏞️', river: '🏞️', hutan: '🌲', forest: '🌲', gurun: '🏜️', desert: '🏜️', vulkan: '🌋', volcano: '🌋', tanah: '🌱', soil: '🌱', batu: '🪨', rock: '🪨', daur: '♻️', recycle: '♻️', sampah: '🗑️', trash: '🗑️',
  senyum: '😊', smile: '😊', happy: '😊', senang: '😊', sedih: '😢', sad: '😢', marah: '😠', angry: '😠', terkejut: '😮', surprised: '😮', bingung: '🤔', think: '🤔', berpikir: '🤔', diskusi: '💬', talk: '💬', chat: '💬', salam: '👋', hello: '👋', halo: '👋', hai: '👋', tangan: '✋', hand: '✋', jempol: '👍', like: '👍', tepuk: '👏', bersama: '🤝', kerjasama: '🤝', teamwork: '🤝', keluarga: '👪', family: '👪', ibu: '👩', mother: '👩', ayah: '👨', father: '👨', bayi: '👶', baby: '👶', anak: '🧒', child: '🧒', kakek: '👴', nenek: '👵',
  kaos: '👕', shirt: '👕', celana: '👖', pants: '👖', sepatu: '👟', shoes: '👟', topi: '🧢', hat: '🧢', kacamata: '👓', glasses: '👓', payung: '☂️', umbrella: '☂️', 'jam-tangan': '⌚', watch: '⌚',
  tempat: '📍', lokasi: '📍', location: '📍', pin: '📌', cari: '🔍', search: '🔍', temukan: '🔍', hadiah: '🎁', gift: '🎁', 'ulang-tahun': '🎂', birthday: '🎂', pesta: '🎉', party: '🎉', liburan: '🏖️', holiday: '🏖️', 'tas-koper': '🧳', koper: '🧳', paspor: '🛂', tiket: '🎫', ticket: '🎫', hotel: '🏨', restoran: '🍴', restaurant: '🍴', 'rumah-sakit': '🏥', hospital: '🏥', masjid: '🕌', gereja: '⛪', pasar: '🛍️', market: '🛍️', kantor: '🏢', office: '🏢', bandara: '🛫', airport: '🛫',
  panah: '➡️', arrow: '➡️', lingkaran: '⭕', kotak: '🟦', segitiga: '🔺', 'kunci-jawaban': '🗝️', bom: '💣', 'cahaya-lampu': '💡',
};

const ADA_EMOJI = /\p{Extended_Pictographic}/u;

/** Kunci pencarian: huruf kecil, tanpa aksen, hanya huruf/angka/tanda hubung. */
export const kunciIkon = (s: string): string =>
  String(s ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9?\s-]/g, '')
    .replace(/\s+/g, '-');

export type IkonTerpilih =
  | { jenis: 'svg'; nama: string; svg: string }
  | { jenis: 'emoji'; emoji: string }
  | { jenis: 'teks'; teks: string };

const esc = (v: unknown): string =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Cari ikon dari nama, sinonim, kata benda umum, atau emoji. Tidak pernah melempar galat. */
export function cariIkon(nama: string): IkonTerpilih {
  const mentah = String(nama ?? '').trim();
  if (ADA_EMOJI.test(mentah)) return { jenis: 'emoji', emoji: mentah.replace(/\s+/g, '').slice(0, 16) };
  const k = kunciIkon(mentah);
  const svg = SVG[k] ? k : ALIAS[k];
  if (svg && SVG[svg]) return { jenis: 'svg', nama: svg, svg: SVG[svg] };
  if (EMOJI[k]) return { jenis: 'emoji', emoji: EMOJI[k] };
  const tanpaJamak = k.replace(/s$/, '');
  if (tanpaJamak !== k) {
    const a = SVG[tanpaJamak] ? tanpaJamak : ALIAS[tanpaJamak];
    if (a && SVG[a]) return { jenis: 'svg', nama: a, svg: SVG[a] };
    if (EMOJI[tanpaJamak]) return { jenis: 'emoji', emoji: EMOJI[tanpaJamak] };
  }
  return { jenis: 'teks', teks: mentah.slice(0, 24) };
}

export const ikonDikenal = (nama: string): boolean => cariIkon(nama).jenis !== 'teks';

function htmlDari(i: IkonTerpilih, nama: string, ukuran: number): string {
  if (i.jenis === 'svg') {
    return `<svg class="kg-ik" width="${ukuran}" height="${ukuran}" viewBox="0 0 64 64" role="img" aria-label="${esc(nama)}" focusable="false">${i.svg}</svg>`;
  }
  if (i.jenis === 'emoji') {
    return `<i class="kg-ik kg-em" role="img" aria-label="${esc(nama)}" style="font-size:${Math.round(ukuran * 0.78)}px;width:${ukuran}px;height:${ukuran}px">${esc(i.emoji)}</i>`;
  }
  return `<i class="kg-ik kg-tk" style="min-width:${ukuran}px;height:${ukuran}px">${esc(i.teks)}</i>`;
}

/** HTML satu ikon (aman: isi SVG tetap, teks di-escape). `ukuran` dalam piksel. */
export const htmlIkon = (nama: string, ukuran = 88): string => htmlDari(cariIkon(nama), nama, ukuran);

/** Seperti htmlIkon, tetapi ikon dicari juga dari kata-kata di dalam kalimat. */
export const htmlIkonDariTeks = (teks: string, ukuran = 88): string => htmlDari(cariIkonDariTeks(teks), teks, ukuran);

/** Daftar nama ikon SVG (untuk prompt AI dan panduan guru). */
export const NAMA_IKON_SVG: string[] = Object.keys(SVG);

/** Cari ikon dari kalimat pendek: coba seluruh teks, lalu tiap kata (mis. "Hujan turun" -> hujan). */
export function cariIkonDariTeks(teks: string): IkonTerpilih {
  const utuh = cariIkon(teks);
  if (utuh.jenis !== 'teks') return utuh;
  for (const kata of String(teks ?? '').split(/[^A-Za-zÀ-ÿ0-9-]+/).filter((k) => k.length >= 3)) {
    const i = cariIkon(kata);
    if (i.jenis !== 'teks') return i;
  }
  return utuh;
}

/** Gaya ikon (dipakai ilustrasi [Ilustrasi] dan visual icon-motion). Dimuat sekali. */
export const CSS_IKON = String.raw`
#ax .kg-ik{display:block;overflow:visible}
#ax i.kg-ik{font-style:normal}
#ax .kg-em{display:inline-flex;align-items:center;justify-content:center;line-height:1}
#ax .kg-tk{display:inline-flex;align-items:center;justify-content:center;padding:0 12px;border:3px dashed var(--k);border-radius:16px;font-weight:800;background:#fff;text-align:center}
#ax .kg-spin-pelan{transform-origin:32px 32px}
#ax .s.on .kg-spin-pelan{animation:kg-spin 14s linear infinite}
@keyframes kg-spin{to{transform:rotate(360deg)}}
#ax.gm .kg-tk,#ax.gp .kg-tk,#ax.gr .kg-tk{border-width:1px}
#ax.gp .kg-tk{border-radius:0}
`;
