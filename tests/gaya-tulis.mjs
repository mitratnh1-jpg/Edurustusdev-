import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const dir = mkdtempSync(join(tmpdir(), 'gaya-'));
const entry = join(dir, 'in.ts');
writeFileSync(entry, `export { periksaKlise, ATURAN_GAYA } from '${process.cwd()}/shared/gayaTulis';\nexport { renderMd, parseVideo, plain } from '${process.cwd()}/shared/md';\nexport { pindahJenis } from '${process.cwd()}/web/src/admin/kerangka';\n`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error' });
const M = await import(out);

const t1 = M.periksaKlise('Ini bukan sekadar aplikasi, melainkan solusi terbaik di era digital ini.');
ok(t1.some((x) => x.label === 'bukan hanya X, melainkan Y'), 'pola bukan sekadar X, melainkan Y terdeteksi');
ok(t1.some((x) => x.label === 'di era digital') && t1.some((x) => x.label === 'solusi terbaik / inovatif'), 'frasa era digital dan solusi terbaik terdeteksi');
ok(M.periksaKlise('Guru memilih satu aplikasi lalu mencobanya di kelas.').length === 0, 'kalimat bersih tidak ditandai');
ok(M.periksaKlise('Tidak hanya cepat tetapi juga mudah.').length === 1, 'tidak hanya X tetapi juga Y terdeteksi');
ok(M.periksaKlise('Kami sekedar mencoba.').some((x) => x.label === 'sekadar'), 'ejaan sekedar terdeteksi');
ok(M.periksaKlise('```\nsekadar\n```').length === 0, 'blok kode diabaikan');
ok(/sekadar/.test(M.ATURAN_GAYA) && /melainkan/.test(M.ATURAN_GAYA), 'aturan gaya memuat kata terlarang');

const v = M.parseVideo('https://youtu.be/dQw4w9WgXcQ');
ok(v && v.id === 'dQw4w9WgXcQ' && v.embed.startsWith('https://www.youtube-nocookie.com/embed/'), 'youtu.be dikenali');
ok(M.parseVideo('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=5')?.id === 'dQw4w9WgXcQ', 'youtube watch dikenali');
ok(M.parseVideo('https://vimeo.com/123456789')?.provider === 'vimeo', 'vimeo dikenali');
ok(M.parseVideo('https://evil.example/watch?v=dQw4w9WgXcQ') === null, 'host asing ditolak');
ok(M.parseVideo('http://youtu.be/dQw4w9WgXcQ') === null, 'http ditolak');
ok(M.parseVideo('https://youtube.com/embed/x"onload="a') === null, 'ID tidak valid ditolak');

const r = M.renderMd('Halo\n\n@[video](https://youtu.be/dQw4w9WgXcQ "Demo <b>")\n\nAkhir');
ok(r.videos === 1 && r.html.includes('<iframe src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"') && !r.html.includes('<b>'), 'video dirender sebagai iframe dan keterangan di-escape');
const c = M.renderMd('@[video](https://youtu.be/dQw4w9WgXcQ)', { embed: false });
ok(!c.html.includes('<iframe') && c.html.includes('vid-card'), 'pratinjau admin memakai kartu tautan');
ok(M.renderMd('@[video](javascript:alert(1))').videos === 0, 'tautan javascript tidak menjadi video');
ok(!M.renderMd('[x](//evil.example/a)').html.includes('href'), 'tautan //host tidak dirender sebagai tautan internal');
ok(!M.renderMd('[x](/\\evil.example/a)').html.includes('href'), 'tautan /\\host tidak dirender sebagai tautan');
ok(M.renderMd('[Panduan](/guides/a/)').html.includes('<a href="/guides/a/">'), 'tautan internal tetap jalan');
ok(M.renderMd('[Luar](https://contoh.id)').html.includes('rel="noopener noreferrer"'), 'tautan luar tetap diberi rel');
ok(!M.plain('@[video](https://youtu.be/dQw4w9WgXcQ)\n\nIsi').includes('video'), 'plain membuang penanda video');
const g = M.renderMd('![Foto kelas](media/articles/abc/123e4567-e89b-12d3-a456-426614174000.webp "Kelas")');
ok(g.html.includes('<figure><img'), 'gambar media tetap dirender');
const p = M.pindahJenis('articles', { title: 'T', slug: 't', excerpt: 'E', body_md: 'B', author_name: 'X', status: 'published' });
ok(p.summary === 'E' && p.status === 'draft' && p.author_name === undefined, 'pindah jenis artikel ke tutorial membawa isi sebagai draft');
console.log(`\n${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
