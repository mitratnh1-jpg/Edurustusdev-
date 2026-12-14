/**
 * Teks RPP -> poin-poin ramah presentasi untuk slide HTML materi, plus pembacaan penanda audio.
 * Murni (tanpa DOM) agar bisa dipakai buildSlides, renderer deck, dan diuji terpisah.
 *
 * Penanda audio pada sebuah baris slide atau soal (dipisah tanda |):
 *   ... | Audio: teks yang dibacakan suara komputer | Bahasa: en-US
 * Bahasa bersifat opsional (bawaan en-US). Baris yang hanya berisi "Audio: ..." menjadi kartu
 * "Dengarkan" dengan teks tersembunyi (cocok untuk soal listening).
 */

export interface BarisAudio {
  /** Teks yang tampil di slide (boleh kosong bila baris hanya berisi audio). */
  teks: string;
  /** Teks yang dibacakan; tidak ditampilkan ke murid. */
  audio?: string;
  /** Kode bahasa suara, mis. en-US atau id-ID. */
  bahasa?: string;
}

const RE_AUDIO = /(?:^|\|)\s*audio\s*:\s*([^|]+?)\s*(?=\||$)/i;
const RE_BAHASA = /(?:^|\|)\s*(?:bahasa|lang)\s*:\s*([a-z]{2}(?:-[A-Za-z]{2})?)\s*(?=\||$)/i;

/** Pisahkan penanda "| Audio: ..." (dan "| Bahasa: ...") dari teks sebuah baris. */
export function pisahAudio(baris: string): BarisAudio {
  let teks = String(baris ?? '');
  let audio: string | undefined;
  let bahasa: string | undefined;
  const a = RE_AUDIO.exec(teks);
  if (a) {
    audio = a[1].replace(/\s+/g, ' ').trim();
    teks = teks.replace(a[0], '');
    const b = RE_BAHASA.exec(teks);
    if (b) {
      bahasa = b[1];
      teks = teks.replace(b[0], '');
    }
  }
  teks = teks.replace(/^\s*\|\s*/, '').replace(/\s*\|\s*$/, '').trim();
  return { teks, ...(audio ? { audio } : {}), ...(audio && bahasa ? { bahasa } : {}) };
}

const SINGKATAN = /(?:^|\s)(?:dll|dsb|dst|dkk|yg|dgn|mis|no|hlm|tsb|spt|vs|cth|ttg|dr|prof|ir|bpk|sdr|a\.n|s\.d|u\.p|e\.g|i\.e|etc|mr|mrs|ms)\.$/i;
const KAPITAL = /^[A-Z0-9"“(‘'[]/;

const rapikan = (t: string): string => t.replace(/\s+/g, ' ').trim();
const kapital = (t: string): string => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

/** Pecah teks menjadi kalimat; titik pada singkatan umum (dll., mis., dst.) tidak memecah. */
export function pecahKalimat(teks: string): string[] {
  const bagian = rapikan(teks).split(/(?<=[.!?])\s+(?=[A-Z0-9"“(‘'[])/);
  const out: string[] = [];
  for (const b of bagian) {
    const akhir = out[out.length - 1];
    if (akhir && SINGKATAN.test(akhir) && KAPITAL.test(b)) out[out.length - 1] = `${akhir} ${b}`;
    else out.push(b);
  }
  return out;
}

/** Daftar bernomor di dalam satu baris: "1) a 2) b", "1. a 2. b", atau "a) x b) y". Harus berurutan dari awal. */
function pecahBernomor(teks: string): string[] | null {
  const coba = (re: RegExp, urut: (n: number) => string): string[] | null => {
    const tanda: { idx: number; len: number; k: string }[] = [];
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(teks))) tanda.push({ idx: m.index + (m[0].length - m[0].trimStart().length), len: m[0].trimStart().length, k: m[1] });
    if (tanda.length < 2 || !tanda.every((x, i) => x.k.toLowerCase() === urut(i))) return null;
    const out: string[] = [];
    const awal = teks.slice(0, tanda[0].idx).trim();
    if (awal.length >= 15) out.push(awal);
    tanda.forEach((x, i) => {
      const sampai = i + 1 < tanda.length ? tanda[i + 1].idx : teks.length;
      const isi = teks.slice(x.idx + x.len, sampai).trim().replace(/[;,]$/, '');
      if (isi) out.push(isi);
    });
    return out.length >= 2 ? out : null;
  };
  return (
    coba(/(?:^|\s)\(?(\d{1,2})[.)]\s+(?=\S)/g, (i) => String(i + 1)) ||
    coba(/(?:^|\s)\(?([a-eA-E])\)\s+(?=\S)/g, (i) => String.fromCharCode(97 + i))
  );
}

const PENGHUBUNG = /,\s+(?=(?:sedangkan|sementara|namun|tetapi|sehingga|kemudian|lalu|serta|padahal|while|but|so that)\s)/gi;

/** Pecah satu kalimat yang terlalu panjang di titik koma atau di kata penghubung terdekat dengan tengah kalimat. */
function pecahPanjang(kalimat: string, batas: number): string[] {
  if (kalimat.length <= batas) return [kalimat];
  const tengah = kalimat.length / 2;
  const kandidat: number[] = [];
  let m: RegExpExecArray | null;
  const reTitik = /;\s+/g;
  while ((m = reTitik.exec(kalimat))) kandidat.push(m.index + m[0].length);
  PENGHUBUNG.lastIndex = 0;
  while ((m = PENGHUBUNG.exec(kalimat))) kandidat.push(m.index + m[0].length);
  const layak = kandidat
    .filter((p) => p >= 45 && kalimat.length - p >= 45)
    .sort((a, b) => Math.abs(a - tengah) - Math.abs(b - tengah));
  if (!layak.length) return [kalimat];
  const p = layak[0];
  const kiri = kalimat.slice(0, p).replace(/[;,]\s*$/, '').trim();
  const kanan = kapital(kalimat.slice(p).trim());
  return [...pecahPanjang(kiri, batas), ...pecahPanjang(kanan, batas)];
}

export interface OpsiPoin {
  /** Pecah kalimat yang sangat panjang di titik koma atau penghubung. Bawaan: true. */
  pecahPanjang?: boolean;
  /** Panjang kalimat (karakter) sebelum dicoba dipecah. Bawaan: 190. */
  batas?: number;
}

/**
 * Ubah satu butir teks RPP menjadi beberapa poin singkat. Label "Judul: " di awal dipertahankan pada poin pertama.
 * Urutan langkah: daftar bernomor di dalam baris, titik koma, kalimat, gabung potongan terlalu pendek, pecah kalimat panjang.
 */
export function jadikanPoin(butir: string, opsi: OpsiPoin = {}): string[] {
  const teks = rapikan(butir);
  if (!teks) return [];
  const batas = opsi.batas ?? 190;
  const m = /^([^:.!?]{3,40}):\s+(.+)$/.exec(teks);
  const label = m ? `${m[1]}: ` : '';
  const isi = m ? m[2] : teks;

  let potong: string[] = pecahBernomor(isi) ?? [isi];
  potong = potong.flatMap((t) => {
    const titik = t.split(/;\s+/).filter(Boolean);
    return titik.length > 1 && titik.every((x) => x.length >= 12) ? titik.map(kapital) : [t];
  });
  // Kalimat yang terlalu pendek digabung ke tetangganya, tetapi hanya di dalam satu butir daftar (butir daftar tidak digabung).
  const gabungPendek = (kalimat: string[]): string[] => {
    const g: string[] = [];
    for (const t of kalimat) {
      const akhir = g[g.length - 1];
      if (akhir !== undefined && (akhir.length < 28 || t.length < 28) && akhir.length + t.length < batas) g[g.length - 1] = `${akhir} ${t}`;
      else g.push(t);
    }
    return g;
  };
  const gabung = potong.flatMap((t) => gabungPendek(pecahKalimat(t)));

  const hasil = opsi.pecahPanjang === false ? gabung : gabung.flatMap((t) => pecahPanjang(t, batas));
  if (label && hasil.length) hasil[0] = `${label}${hasil[0]}`;
  return hasil.filter(Boolean);
}

/** Kelompokkan poin ke beberapa slide: paling banyak `maks` poin dan sekitar `maksHuruf` karakter per slide. */
export function kelompokPoin(poin: string[], maks = 5, maksHuruf = 520): string[][] {
  const out: string[][] = [];
  let cur: string[] = [];
  let huruf = 0;
  for (const p of poin) {
    if (cur.length && (cur.length >= maks || huruf + p.length > maksHuruf)) {
      out.push(cur);
      cur = [];
      huruf = 0;
    }
    cur.push(p);
    huruf += p.length;
  }
  if (cur.length) out.push(cur);
  return out;
}

/** Ukuran huruf slide poin: 1 = besar (isi sedikit), 2 = sedang, 3 = standar. Isi sedikit dibuat besar agar tidak banyak ruang kosong. */
export function ukuranPoin(poin: string[]): 1 | 2 | 3 {
  const huruf = poin.reduce((n, p) => n + p.length, 0);
  if (huruf <= 240 || (poin.length <= 2 && huruf <= 320)) return 1;
  if (huruf <= 420) return 2;
  return 3;
}
