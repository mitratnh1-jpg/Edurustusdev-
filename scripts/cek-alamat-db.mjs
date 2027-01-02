import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const periksaAlamat = (mentah) => {
  const a = String(mentah ?? '').trim();
  const skema = a.match(/^postgres(ql)?:\/\//);
  if (!skema) return ['Alamat tidak diawali postgresql://. Salin alamat dari tombol Connect, bagian Session pooler.'];
  const sisa = a.slice(skema[0].length), at = sisa.lastIndexOf('@');
  if (at < 0) return ['Alamat tidak memuat tanda @ sebelum nama server. Salin ulang alamatnya secara utuh.'];
  const masuk = sisa.slice(0, at), tujuan = sisa.slice(at + 1), titik = masuk.indexOf(':');
  const pengguna = titik < 0 ? masuk : masuk.slice(0, titik), sandi = titik < 0 ? '' : masuk.slice(titik + 1);
  const server = tujuan.split(/[:/?]/)[0], port = (tujuan.match(/^[^/?]*:(\d+)/) || [])[1];
  const hasil = [];
  if (!sandi) hasil.push('Kata sandi belum ada di alamat.');
  if (/^\[.*\]$/.test(sandi) || /YOUR-PASSWORD/i.test(sandi)) hasil.push('Kata sandi masih berkurung siku atau masih tulisan [YOUR-PASSWORD].');
  if (/[@#/?:%\s]/.test(sandi)) hasil.push('Kata sandi memuat tanda atau spasi. Reset kata sandi, pakai huruf dan angka saja.');
  if (!server.endsWith('.pooler.supabase.com')) hasil.push('Alamat server bukan pooler. Pilih Session pooler, bukan Direct connection.');
  if (port !== '5432') hasil.push(port === '6543' ? 'Port 6543 adalah Transaction pooler. Pakai Session pooler, port 5432.' : 'Port harus 5432.');
  if (!pengguna.startsWith('postgres.')) hasil.push('Nama pengguna harus berbentuk postgres.<kode-proyek>, seperti di alamat Session pooler.');
  return hasil;
};

const SEBAB = [
  [/password authentication failed|wrong password|SASL authentication failed/i, 'Kata sandi database ditolak. Reset kata sandi lalu perbarui CLOUD_DATABASE_URL.'],
  [/tenant or user not found|ENOIDENTIFIER|ENOTFOUND.*tenant/i, 'Kode proyek atau wilayah server salah. Salin ulang alamat Session pooler.'],
  [/could not translate host name|Name or service not known/i, 'Nama server tidak ditemukan. Salin ulang alamatnya.'],
  [/circuit ?breaker|too many authentication/i, 'Terlalu banyak percobaan gagal. Tunggu beberapa menit lalu jalankan lagi.'],
  [/network is unreachable|connection refused|timeout expired|timed out/i, 'Server database tidak bisa dihubungi. Periksa Session pooler dan pembatasan jaringan.'],
  [/not allowed|no pg_hba\.conf entry|address not in/i, 'Alamat server GitHub ditolak oleh pembatasan jaringan (Network Restrictions).'],
  [/server version mismatch/i, 'Versi pg_dump lebih lama daripada database.'],
  [/permission denied for (table|schema|sequence|function) ([A-Za-z0-9_]+)/i, (m) => `Tidak ada izin membaca ${m[1]} ${m[2]}.`],
  [/row[- ]level security|query would be affected by row/i, 'Aturan akses baris menghalangi pencadangan.'],
  [/invalid (URI|connection option|percent-encoded|integer value)|missing "=" after/i, 'Bentuk alamat tidak dikenali. Salin ulang dan pakai kata sandi huruf dan angka saja.'],
  [/Cannot connect to the Docker|Unable to find image[\s\S]*Error response|toomanyrequests/i, 'Pengunduhan alat cadangan gagal. Jalankan lagi.'],
];

export const sebabGalat = (teks) => {
  for (const [pola, pesan] of SEBAB) {
    const m = String(teks).match(pola);
    if (m) return typeof pesan === 'function' ? pesan(m) : pesan;
  }
  return 'Sebabnya belum dikenali.';
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, berkas] = process.argv.slice(2);
  if (mode === 'alamat') for (const p of periksaAlamat(process.env.DATABASE_URL)) console.log(`::error::${p}`);
  if (mode === 'galat') console.log(`::error::${sebabGalat(readFileSync(berkas, 'utf8'))}`);
}
