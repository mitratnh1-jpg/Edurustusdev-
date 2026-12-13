/**
 * Mengubah tautan gambar/video yang ditempel guru menjadi alamat yang bisa ditampilkan di slide Blogger.
 * Mendukung Google Drive, Google Foto (alamat gambar langsung), YouTube, dan tautan https biasa.
 */

const DRIVE_ID = /(?:\/file\/d\/|\/d\/|[?&]id=)([A-Za-z0-9_-]{10,})/;

const bersih = (v?: string): string => (v || '').trim();
const aman = (u: string): boolean => /^https:\/\//i.test(u);

export interface HasilGambar {
  url?: string;
  /** Pesan bila tautan tidak bisa dipakai langsung. */
  peringatan?: string;
}

export function gambarUrl(raw?: string): HasilGambar {
  const u = bersih(raw);
  if (!u) return {};
  if (!aman(u)) return { peringatan: 'Tautan harus diawali https://' };
  if (/^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com|goo\.gl\/photos)/i.test(u)) {
    return {
      peringatan:
        'Tautan Google Foto berupa halaman, bukan gambar. Buka fotonya, tahan atau klik kanan gambar, pilih "Salin alamat gambar" (lh3.googleusercontent.com/...), lalu tempel di sini.',
    };
  }
  if (/^https:\/\/(drive|docs)\.google\.com\//i.test(u)) {
    const m = DRIVE_ID.exec(u);
    if (!m) return { peringatan: 'ID file Google Drive tidak ditemukan pada tautan.' };
    return { url: `https://lh3.googleusercontent.com/d/${m[1]}=w1200` };
  }
  return { url: u };
}

export interface HasilVideo {
  embed?: string;
  /** Tautan biasa bila tidak bisa disematkan. */
  link?: string;
  peringatan?: string;
}

export function videoEmbed(raw?: string): HasilVideo {
  const u = bersih(raw);
  if (!u) return {};
  if (!aman(u)) return { peringatan: 'Tautan harus diawali https://' };
  const yt =
    /(?:youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i.exec(u);
  if (yt) return { embed: `https://www.youtube.com/embed/${yt[1]}?rel=0` };
  if (/^https:\/\/drive\.google\.com\//i.test(u)) {
    const m = DRIVE_ID.exec(u);
    return m ? { embed: `https://drive.google.com/file/d/${m[1]}/preview` } : { peringatan: 'ID file Google Drive tidak ditemukan pada tautan.' };
  }
  const vm = /^https:\/\/(?:www\.)?vimeo\.com\/(\d+)/i.exec(u);
  if (vm) return { embed: `https://player.vimeo.com/video/${vm[1]}` };
  return { link: u };
}
