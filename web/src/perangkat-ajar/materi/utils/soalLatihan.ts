/**
 * Soal latihan & jenis kegiatan (dari Excel atau panel Soal Latihan). Dipakai bersama oleh RPP cetak
 * (Lampiran 1), slide HTML, dan prompt AI, supaya semuanya membaca sumber yang sama.
 * Jenis soal sama dengan Quiz Studio. Format satu soal per baris:
 *   Pilihan Ganda          : Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B
 *   Pilihan Ganda Kompleks : Soal | A. opsi | B. opsi | C. opsi | Kunci: A, C
 *   Benar / Salah          : Pernyataan | Kunci: Benar
 *   Menjodohkan            : Instruksi | kiri = kanan | kiri = kanan
 *                            (kiri atau kanan boleh berupa tautan gambar https://..., mis. "https://... = Router"; murid menarik jawaban ke kotak di samping soal)
 *   Isian Singkat          : Soal | Isian: jawaban1; jawaban2
 *   Uraian                 : Soal => pedoman jawaban   (pedoman boleh kosong)
 * Media opsional di akhir baris, dipisah |:
 *   Gambar: https://...   Video: https://youtube...
 *   Audio: kalimat yang dibacakan suara komputer (soal listening; teks tidak tampil ke murid)
 *   Bahasa: en-US         (bahasa suara untuk Audio; bawaan en-US)
 */

export type Soal = Media & (
  | { tipe: 'pg'; q: string; opsi: string[]; kunci: number }
  | { tipe: 'pgk'; q: string; opsi: string[]; kunci: number[] }
  | { tipe: 'bs'; q: string; benar: boolean }
  | { tipe: 'jodoh'; q: string; pasangan: [string, string][] }
  | { tipe: 'isian'; q: string; jawab: string[] }
  | { tipe: 'uraian'; q: string; jawab?: string }
);
/** audio = teks yang dibacakan suara komputer (tidak ditampilkan ke murid); bahasa = kode suara, bawaan en-US. */
type Media = { gambar?: string; video?: string; audio?: string; bahasa?: string };

export type JenisSoal = Soal['tipe'];

export const JENIS_SOAL: { id: JenisSoal; label: string; format: string }[] = [
  { id: 'pg', label: 'Pilihan Ganda', format: 'Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: B' },
  { id: 'pgk', label: 'Pilihan Ganda Kompleks', format: 'Soal | A. opsi | B. opsi | C. opsi | D. opsi | Kunci: A, C' },
  { id: 'bs', label: 'Benar / Salah', format: 'Pernyataan | Kunci: Benar' },
  { id: 'jodoh', label: 'Menjodohkan', format: 'Instruksi | kiri = kanan | kiri = kanan | kiri = kanan' },
  { id: 'isian', label: 'Isian Singkat', format: 'Soal | Isian: jawaban1; jawaban2' },
  { id: 'uraian', label: 'Uraian', format: 'Soal => pedoman jawaban' },
];

const nomor = /^\s*\d+\s*[.)]\s+/;

export function barisSoal(text?: string): string[] {
  return (text || '')
    .split(/\r?\n/)
    .map((l) => l.replace(nomor, '').trim())
    .filter(Boolean);
}

export function parseSoalBaris(line: string): Soal {
  const media: Media = {};
  const sisa = line.split('|').filter((p, i) => {
    const m = /^\s*(gambar|video)\s*:\s*(https:\/\/\S+)\s*$/i.exec(p);
    if (m) {
      media[m[1].toLowerCase() as 'gambar' | 'video'] = m[2];
      return false;
    }
    if (i === 0) return true; // bagian pertama selalu teks soal
    const a = /^\s*audio\s*:\s*(\S.*?)\s*$/i.exec(p);
    if (a) {
      media.audio = a[1].replace(/\s+/g, ' ');
      return false;
    }
    const b = /^\s*(?:bahasa|lang)\s*:\s*([a-z]{2}(?:-[A-Za-z]{2})?)\s*$/i.exec(p);
    if (b) {
      media.bahasa = b[1];
      return false;
    }
    return true;
  });
  if (!media.audio) delete media.bahasa;
  return { ...parseInti(sisa.join('|')), ...media };
}

export const idYoutube = (u = ''): string => /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(u)?.[1] || '';

export function urlGambar(u = ''): string {
  const d = /drive\.google\.com\/(?:file\/d\/|(?:open|uc)\?(?:[^#]*&)?id=)([\w-]{10,})/.exec(u);
  return d ? `https://drive.google.com/thumbnail?id=${d[1]}&sz=w1200` : u;
}

/** Judul tampilan singkat: bagian kontekstual sebelum rincian, maks. 60 karakter. */
export function ringkasJudul(j: string): string {
  const s = j.split(/\s*(?::|\(|;|,)\s*/)[0].trim() || j;
  return s.length > 60 ? `${s.slice(0, 60).replace(/\s+\S*$/, '')}…` : s;
}

/** Gambar dan video soal untuk HTML materi. Sandbox tanpa popup: video hanya bisa diputar. */
export function mediaSoal(s: Media): string {
  const attr = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const yt = idYoutube(s.video);
  return (
    (s.gambar ? `<img src="${attr(urlGambar(s.gambar))}" alt="Gambar soal" style="display:block;max-width:100%;margin:8px auto">` : '') +
    (yt ? `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" title="Video soal" sandbox="allow-scripts allow-same-origin allow-presentation" allow="encrypted-media" referrerpolicy="strict-origin-when-cross-origin" style="display:block;width:100%;aspect-ratio:16/9;border:0;margin:8px 0"></iframe>` : '')
  );
}

function parseInti(line: string): Soal {
  const parts = line.split('|').map((p) => p.trim());
  const q = parts[0];
  const akhir = parts[parts.length - 1];
  if (parts.length >= 2) {
    const bs = parts.length === 2 ? /^kunci\s*[:=]?\s*(benar|salah)$/i.exec(akhir) : null;
    if (bs) return { tipe: 'bs', q, benar: bs[1].toLowerCase() === 'benar' };
    const isian = parts.length === 2 ? /^isian\s*[:=]\s*(.+)$/i.exec(akhir) : null;
    if (isian) return { tipe: 'isian', q, jawab: isian[1].split(';').map((j) => j.trim()).filter(Boolean) };
  }
  const m = parts.length >= 4 ? /^kunci\s*[:=]?\s*([A-Ha-h](?:\s*(?:,|;|&|dan)\s*[A-Ha-h])*)$/i.exec(akhir) : null;
  if (m) {
    const opsi = parts.slice(1, -1).map((o) => o.replace(/^[A-Ha-h]\s*[.)]\s*/, ''));
    const huruf = m[1].replace(/dan/gi, ',').match(/[A-Ha-h]/g) || [];
    const kunci = Array.from(new Set(huruf.map((h) => h.toUpperCase().charCodeAt(0) - 65))).sort();
    if (kunci.every((k) => k < opsi.length)) {
      return kunci.length > 1 ? { tipe: 'pgk', q, opsi, kunci } : { tipe: 'pg', q, opsi, kunci: kunci[0] };
    }
  }
  if (parts.length >= 3) {
    // Tanda " = " (berspasi) dicari dulu agar tautan gambar yang memuat "=" (mis. ?id=) tidak terpotong.
    const pasangan = parts.slice(1).map((p) => /^(.+?)\s+=\s+(.+)$/.exec(p) || /^(.+?)\s*=\s*(.+)$/.exec(p));
    if (pasangan.every(Boolean)) return { tipe: 'jodoh', q, pasangan: pasangan.map((p) => [p![1], p![2]]) };
  }
  const [tanya, ...rest] = line.split('=>');
  const jawab = rest.join('=>').trim();
  return { tipe: 'uraian', q: tanya.trim(), ...(jawab ? { jawab } : {}) };
}

export function parseSoal(text?: string): Soal[] {
  return barisSoal(text).map(parseSoalBaris);
}

/** Jenis kegiatan: satu per baris atau dipisah titik koma; awalan nomor/bullet dibuang. */
export function parseJenis(text?: string): string[] {
  return (text || '')
    .split(/\r?\n|;/)
    .map((l) => l.replace(/^\s*(?:\d+\s*[.)]|[-•*])\s*/, '').trim())
    .filter(Boolean);
}
