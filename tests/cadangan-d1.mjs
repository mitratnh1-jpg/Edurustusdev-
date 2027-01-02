import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { periksaAlamat, sebabGalat } from '../scripts/cek-alamat-db.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), W = path.join(ROOT, 'node_modules/.bin/wrangler');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-'));
let gagal = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) gagal++; };
const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', CI: '1' };
delete env.CLOUDFLARE_API_TOKEN; delete env.CLOUDFLARE_ACCOUNT_ID;
const tempat = n => {
  const d = path.join(dir, n);
  fs.mkdirSync(d);
  fs.writeFileSync(path.join(d, 'wrangler.json'), JSON.stringify({ name: 'uji', compatibility_date: '2025-01-01', d1_databases: [{ binding: 'DB', database_name: 'uji', database_id: 'uji', migrations_dir: path.join(ROOT, 'migrations') }] }));
  return (...a) => execFileSync(W, ['d1', ...a, '--local'], { cwd: d, env, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'pipe'] });
};
const sidik = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const teks = "Baris 'kutip' é \\n; akhir\r\nBaris baru\n".replace(/'/g, "''"), potong = teks.repeat(1200);

const asal = tempat('asal');
asal('migrations', 'apply', 'uji');
const isi = path.join(dir, 'isi.sql');
fs.writeFileSync(isi, `INSERT INTO articles (id, title, slug, status, body_md) VALUES ('a1', 'Panjang', 'panjang', 'draft', '');\n` + Array.from({ length: 6 }, () => `UPDATE articles SET body_md = body_md || '${potong}' WHERE id = 'a1';\n`).join('') + `INSERT INTO articles (id, title, slug, status, body_md) VALUES ('a2', 'Pendek', 'pendek', 'draft', 'isi ''pendek''');\n`);
asal('execute', 'uji', '--file', isi, '-y');
const mentah = path.join(dir, 'mentah.sql'), siap = path.join(dir, 'siap.sql'), balik = path.join(dir, 'balik.sql');
asal('export', 'uji', '--output', mentah);
ok(fs.readFileSync(mentah, 'utf8').split('\n').some(b => Buffer.byteLength(b) > 100_000), 'ekspor uji memuat baris di atas batas perintah D1');
let ditolak = false;
try { tempat('mentah')('execute', 'uji', '--file', mentah, '-y'); } catch { ditolak = true; }
ok(ditolak, 'ekspor mentah memang ditolak saat dipulihkan');
execFileSync(process.execPath, [path.join(ROOT, 'scripts/pecah-sql.mjs'), mentah, siap], { stdio: 'inherit' });
const pulih = tempat('pulih');
pulih('execute', 'uji', '--file', siap, '-y');
pulih('export', 'uji', '--output', balik);
ok(sidik(mentah) === sidik(balik), 'hasil pulih sama persis dengan database asal');
const benar = 'postgresql://postgres.abcd:SandiUji123@aws-0-uji.pooler.supabase.com:5432/postgres';
ok(periksaAlamat(benar).length === 0 && periksaAlamat(benar + '\n').length === 0, 'alamat database yang benar lolos');
for (const [alamat, kata] of [
  [benar.replace('SandiUji123', '[SandiUji123]'), /kurung siku/],
  [benar.replace('SandiUji123', 'Sandi@Uji#1'), /tanda atau spasi/],
  [benar.replace('5432', '6543'), /Transaction pooler/],
  ['postgresql://postgres:SandiUji123@db.abcd.supabase.co:5432/postgres', /bukan pooler/],
  ['SandiUji123', /diawali postgresql/],
]) {
  const h = periksaAlamat(alamat).join(' ');
  ok(kata.test(h) && !/SandiUji123|Sandi@Uji|abcd/.test(h), `alamat salah dijelaskan tanpa membocorkan isi: ${kata.source}`);
}
const galat = 'pg_dump: error: connection to server at "uji.pooler.supabase.com" (10.0.0.1), port 5432 failed: FATAL:  password authentication failed for user "postgres"';
ok(/ditolak/.test(sebabGalat(galat)) && !/uji\.pooler|10\.0/.test(sebabGalat(galat)), 'galat kata sandi dikenali tanpa menyalin pesan mentah');
ok(/table rahasia_uji/.test(sebabGalat('pg_dump: error: ERROR:  permission denied for table rahasia_uji')) && sebabGalat('hal lain') === 'Sebabnya belum dikenali.', 'galat izin menyebut nama tabel; yang asing tidak disalin');
fs.rmSync(dir, { recursive: true, force: true });
console.log(gagal ? `\n${gagal} gagal` : '\nSemua lulus');
process.exit(gagal ? 1 : 0);
