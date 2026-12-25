import { build } from 'esbuild';
import fs from 'node:fs';
import http from 'node:http';
import vm from 'node:vm';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const R = process.cwd(), P = join(R, 'web/public'), dir = fs.mkdtempSync(join(tmpdir(), 'jalur-'));
vm.runInThisContext(fs.readFileSync(join(P, 'tools/jalur-prompt.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(join(P, 'tools/worksheet-studio/excel.js'), 'utf8'));
await import(join(P, 'tools/quiz-studio/core.js'));
const J = globalThis.JALUR_PROMPT, X = globalThis.WSX, QS = globalThis.QS;
await build({ stdin: { contents: `export * from '${R}/web/src/perangkat-ajar/materi/utils/slideKaya'; export * from '${R}/web/src/perangkat-ajar/materi/utils/konsepSlide'; export * from '${R}/web/src/perangkat-ajar/materi/utils/soalAI'; export { laporanOtomatis } from '${R}/web/src/perangkat-ajar/materi/utils/qualityInspector'; export { BATAS_INSPEKSI, panjangTampil, rapikanSlide } from '${R}/web/src/perangkat-ajar/materi/utils/aturanSlide'; export { barisSlideVisualPrompt } from '${R}/web/src/perangkat-ajar/materi/utils/slideModel'; export { parseSoalBaris, JENIS_SOAL } from '${R}/web/src/perangkat-ajar/materi/utils/soalLatihan';`, resolveDir: R, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'k.mjs'), logLevel: 'error', define: { 'import.meta.env': '{}' }, loader: { '.svg': 'dataurl' } });
const K = await import(join(dir, 'k.mjs'));

const en = J.baca({ teks: 'Perkenalan diri, murid pemula, 40 menit', mapel: 'Bahasa Inggris', kelas: 'VII' });
ok(en.bahasa.kode === 'en-GB' && en.jenjang === 'SMP' && en.dengar && en.dialog && en.menit === 40, 'Bahasa Inggris: listening, dialog, en-GB, jenjang dan waktu terbaca');
ok(J.baca({ teks: 'Siklus air dengan discovery learning' }).model[1] === 'Discovery Learning', 'model discovery terbaca');
ok(J.baca({ teks: 'Pakai PBL dan diskusi kelompok' }).pendukung.length === 2, 'model utama dan pendukung terbaca');
ok(J.baca({ teks: 'Belajar berpasangan', mapel: 'Bahasa Inggris' }).model[0] === 'ppp' && J.baca({ teks: 'Belajar berpasangan', mapel: 'Bahasa Inggris' }).pendukung[0] === 'Pembelajaran kooperatif', 'kerja berpasangan di mapel bahasa tetap memakai alur bahasa');
ok(J.baca({ teks: 'Cahaya' }).dipilihGuru === false && J.baca({ teks: 'Cahaya' }).model[1] === 'Pembelajaran Mendalam', 'tanpa model: dipilihkan otomatis');
const no = J.baca({ teks: 'Kosakata hewan, tanpa listening, tidak perlu ilustrasi, jangan pakai polling', mapel: 'Bahasa Inggris' });
ok(!no.dengar && !no.ilustrasi && !no.interaktif, 'larangan guru dihormati');
const noA = J.arah(no, 'slide');
ok(!/\[Dengar\]|\[Ilustrasi\]|\[Jajak\]|\[Curah\]|\[Terbuka\]/.test(noA), 'arah tidak meminta elemen yang dilarang guru');
ok(J.baca({ teks: 'Penjajahan Inggris di Jawa' }).bahasa === null && J.baca({ teks: 'Bumi, jelaskan dalam bahasa Indonesia' }).bahasa === null && J.baca({ teks: 'x', mapel: 'IPA' }).bahasa === null, 'nama negara atau bahasa pengantar tidak dianggap mapel bahasa');
const lms = J.baca({ teks: 'Buat slide media pembelajaran tentang "Siklus Air" untuk mata pelajaran IPA kelas V.' });
ok(lms.mapel === 'IPA' && lms.kelas === 5 && lms.jenjang === 'SD' && !lms.asing, 'identitas dari layar awal slide terbaca');
const smk = J.baca({ teks: 'Praktik ganti kampas rem', jenjang: 'SMK', kelas: 'XI' });
ok(smk.k3 && /\[K3\]/.test(J.arah(smk, 'slide')) && /K3/.test(J.arah(smk, 'lkpd')), 'praktik SMK memuat K3');
ok(J.baca({ teks: '15 soal HOTS' }).nSoal === 15 && /50% menalar/.test(J.arah(J.baca({ teks: '15 soal HOTS' }), 'kuis')), 'jumlah soal dan HOTS terbaca');
ok(J.arah(J.baca({ teks: 'Tonton https://youtu.be/dQw4w9WgXcQ.' }), 'lkpd').includes('https://youtu.be/dQw4w9WgXcQ') && !/dQw4w9WgXcQ\./.test(J.arah(J.baca({ teks: 'Tonton https://youtu.be/dQw4w9WgXcQ.' }), 'lkpd')), 'tautan guru disalin persis tanpa titik');
const semua = ['PBL', 'PjBL', 'discovery', 'inkuiri', 'berbasis teks', 'praktikum', 'permainan', 'jigsaw', 'debat', 'ceramah', 'mendalam', ''];
ok(semua.every((m) => ['slide', 'kuis', 'lkpd', 'json'].every((a) => ['Bahasa Arab', 'IPA', ''].every((mp) => !/undefined|\{|\}|null|NaN/.test(J.arah(J.baca({ teks: m, mapel: mp }), a))))), 'semua gabungan model, mapel, dan editor tanpa sisa templat');
const tagDikenal = (t) => (t.match(/\[(?!Slide\])([A-Z][A-Za-z0-9]+)\]/g) || []).every((x) => K.bacaBaris(x + ' isi'));
ok(semua.every((m) => tagDikenal(J.arah(J.baca({ teks: m }), 'slide'))), 'semua penanda slide yang diminta dikenal pembaca');
ok(semua.every((m) => (J.arah(J.baca({ teks: m }), 'lkpd').match(/@([a-z]+)/g) || []).every((x) => X.typeOf(x.slice(1)))), 'semua blok LKPD yang diminta dikenal pembaca');

for (const [nama, h, kode] of [['bahasa', en, 'en-GB'], ['umum', lms, 'id-ID']]) {
  const p = K.buatPromptKaya({ konteksUnit: '', permintaan: 'x', jenis: ['bacaan', 'kosakata', 'dengar', 'dialog', 'ilustrasi', 'info', 'langkah', 'jajak', 'terbuka', 'curah'], arah: J.arah(h, 'slide'), bahasa: kode });
  const contoh = /```markdown\n(\[Slide\][\s\S]*?)\n```/.exec(p)[1], d = K.drafDariTeksKaya('Tentu, berikut slidenya:\n```markdown\n' + contoh + '\n```\nSemoga membantu!');
  ok(d.temuan.length === 0 && d.draf.length >= 3 && d.jenis.jajak && d.jenis.terbuka && d.jenis.ilustrasi && d.jenis.kosakata, `contoh prompt slide ${nama} terbaca tanpa catatan: ${JSON.stringify(d.temuan)}`);
  ok(/ARAH PEMBELAJARAN/.test(p) && /dilarang ada komentar/.test(p) && p.includes(`Bahasa: ${kode}`), `prompt slide ${nama}: arah, larangan komentar, kode suara`);
  const lapor = K.laporanOtomatis(d.draf.map((x, i) => ({ id: `s${i}`, bagian: 'materi', ...x })));
  ok(lapor.length === 0 && /contoh/i.test(contoh) === (nama === 'umum') && /Refle/.test(contoh), `contoh prompt slide ${nama} lolos pemeriksa otomatis: ${lapor}`);
  ok(p.includes(`${K.BATAS_INSPEKSI.teksSlide} karakter`) && p.includes(`${K.BATAS_INSPEKSI.judul} karakter`) && p.includes(`${K.BATAS_INSPEKSI.baris} baris`), `prompt slide ${nama} menyebut batas pemeriksa otomatis`);
}

const susunKonsep = (h0, konsep) => {
  const h = K.terapkanKonsep(h0, konsep), kode = h.bahasa ? h.bahasa.kode : 'id-ID';
  return K.buatPromptKaya({ permintaan: 'x', jenis: K.jenisUntukKonsep(h.interaktif, konsep), arah: K.arahKonsep(J.arah(h, 'slide'), konsep), bahasa: kode, konsep: K.petunjukKonsep(konsep, h.interaktif) || undefined, contoh: konsep === 'biasa' && !h.interaktif ? (kode === 'id-ID' ? K.CONTOH_BIASA_UMUM : K.CONTOH_BIASA_BAHASA) : undefined });
};
for (const [nama, h] of [['bahasa', en], ['umum', lms]]) {
  const tanpa = susunKonsep(h), kelas = susunKonsep(h, 'kelas'), biasa = susunKonsep(h, 'biasa');
  ok(!/KONSEP SLIDE/.test(tanpa) && /2 sampai 4 baris \[Jajak\]/.test(tanpa), `konsep ${nama}: belum dipilih = prompt lama`);
  ok(/KONSEP SLIDE: INTERAKSI KELAS/.test(kelas) && /4 sampai 6 baris \[Jajak\]/.test(kelas) && !/2 sampai 4 baris \[Jajak\]/.test(kelas), `konsep ${nama}: Interaksi Kelas meminta lebih banyak pertanyaan`);
  const larang = /jangan menulis \[Jajak\], \[Terbuka\], atau \[Curah\]/;
  ok(/KONSEP SLIDE: SLIDE BIASA/.test(biasa) && larang.test(biasa) && !/\[(Jajak|Terbuka|Curah)\]/.test(biasa.replace(larang, '')), `konsep ${nama}: Slide biasa tidak meminta elemen interaktif di mana pun`);
  const c = /```markdown\n(\[Slide\][\s\S]*?)\n```/.exec(biasa)[1], d = K.drafDariTeksKaya(c), lapor = K.laporanOtomatis(d.draf.map((x, i) => ({ id: `s${i}`, bagian: 'materi', ...x })));
  ok(d.temuan.length === 0 && lapor.length === 0 && d.draf.length >= 5, `konsep ${nama}: contoh Slide biasa lolos pemeriksa ${JSON.stringify([d.temuan, lapor])}`);
  ok([tanpa, kelas, biasa].every((p) => !/undefined|null|NaN/.test(p)), `konsep ${nama}: prompt tanpa sisa templat`);
}
ok(/\[Jajak\]/.test(susunKonsep(J.baca({ teks: 'Siklus air, pakai polling' }), 'biasa')) && !/jangan menulis \[Jajak\]/.test(susunKonsep(J.baca({ teks: 'Siklus air, pakai polling' }), 'biasa')), 'Slide biasa: permintaan polling dari guru tetap menang');
ok(!/Pola wajib/.test(susunKonsep(no, 'kelas')), 'Interaksi Kelas: larangan polling dari guru tetap menang');
ok(K.catatanKonsep('kelas', {}).length === 1 && K.catatanKonsep('kelas', { jajak: 1 }).length === 0 && K.catatanKonsep('biasa', { curah: 2 }).length === 1 && K.catatanKonsep(undefined, {}).length === 0, 'hasil AI yang tidak sesuai konsep diberi catatan');
{
  const j = K.barisSlideVisualPrompt().join('\n');
  ok(['keyMessage', 'altText', 'purpose', 'accuracyNotes', 'worked-example', 'reflection', `${K.BATAS_INSPEKSI.teksSlide} karakter`, `${K.BATAS_INSPEKSI.labelPanjang} karakter`].every((x) => j.includes(x)), 'prompt JSON menyebut aturan pemeriksa otomatis');
  const kalimat = 'Air mengalir dari tempat tinggi ke tempat rendah. ';
  const padat = [
    { judul: 'Bacaan panjang', isi: `[Bahasa] id-ID\n[Bacaan] ${kalimat.repeat(40).trim()} | Suara: ya` },
    { judul: 'Banyak poin', isi: Array.from({ length: 21 }, (_, i) => `[Poin] Butir nomor ${i + 1}`).join('\n') },
    { judul: `Judul: ${'kata panjang '.repeat(9)}`, isi: 'Isi singkat.' },
    { judul: 'Polos', isi: kalimat.repeat(30).trim() },
  ];
  const rapi = padat.flatMap((x) => K.rapikanSlide(x)), hasil = K.laporanOtomatis(rapi.map((x, i) => ({ id: `r${i}`, bagian: 'materi', ...x })), { refleksiOtomatis: true }).filter((x) => !/latihan/.test(x));
  ok(hasil.length === 0, `slide AI yang padat dipecah sampai lolos: ${hasil}`);
  const kata = (l) => l.map((x) => x.isi).join(' ').match(/mengalir/g)?.length;
  ok(kata(rapi) === kata(padat) && [...Array(21)].every((_, i) => rapi.some((x) => x.isi.includes(`Butir nomor ${i + 1}`))), 'pemecahan tidak menghilangkan isi');
  ok(rapi.filter((x) => /^Bacaan panjang/.test(x.judul)).every((x) => x.isi.startsWith('[Bahasa] id-ID\n') && /Suara: ya/.test(x.isi)), 'bahasa dan suara ikut ke slide lanjutan');
  const bersih = { judul: 'Rapi', isi: 'Satu baris.' };
  ok(K.rapikanSlide(bersih)[0] === bersih && K.rapikanSlide({ judul: 'Q', isi: 'x'.repeat(900), kind: 'soal' }).length === 1, 'slide yang sudah rapi dan slide soal tidak disentuh');
}
for (const j of K.JENIS_SOAL) for (const kode of ['en-GB', 'id-ID']) {
  const t = K.petunjukSoalAI({ jenis: [j.id], jumlah: 6, dengar: kode }), c = /Contoh: \[Soal\] (.*)/.exec(t)[1], s = K.parseSoalBaris(c);
  ok(s.tipe === j.id && s.audio && s.bahasa === kode, `contoh soal listening ${j.label} (${kode}) terbaca bersuara`);
}
ok(!/Audio:/.test(K.petunjukSoalAI({ jenis: ['pg'], jumlah: 5 })), 'tanpa listening: petunjuk soal tidak meminta audio');

const w = X.prompt({ mode: 'md', level: 'SMP', kelas: '7', subject: 'IPA', topic: 'Ekosistem', context: 'Praktik di kebun, kelompok', count: 8, kinds: ['mc'] });
ok(/ARAH PEMBELAJARAN/.test(w) && /Praktik di kebun/.test(w) && /dilarang ada komentar/.test(w) && !/, media \(|media \(Audio/.test(w), 'prompt LKPD: cerita guru, arah, larangan komentar, tanpa blok media');
ok(/media \(Audio atau video\)/.test(X.prompt({ mode: 'md', level: 'SMP', topic: 'E', context: 'https://youtu.be/dQw4w9WgXcQ', count: 5, kinds: [] })), 'prompt LKPD: blok media dibuka bila guru memberi tautan');
ok(!/@heading|@text/.test(X.prompt({ mode: 'xlsx', level: 'SMP', topic: 'E', count: 5, kinds: [] }).split('```')[0]), 'prompt Excel LKPD memakai nama jenis, bukan @kunci');

ok(/jenjang: SD\nkelas: 5\nfase: C\nmata pelajaran: IPAS/.test(X.prompt({ mode: 'md', level: 'SD', kelas: '5', fase: 'C', subject: 'IPAS', topic: 'Air', count: 5, kinds: [] })), 'contoh LKPD memakai identitas guru');
const kuis = '# Kuis\n## Pemahaman\n1. Keluaran kode ini?\n```python\nprint(1)\n```\nA. 1\nB. 2\nC. 3\nD. 4\nANSWER: A\nEXPLANATION: Mencetak 1.';
ok(J.bersih(kuis) === kuis, 'soal berisi blok kode tidak terpotong');
const bungkus = 'Berikut kuisnya:\n```markdown\n' + kuis.replace(/```python\n|```\n/g, '') + '\n```\nSemoga membantu!', q = QS.parseMarkdown(J.bersih(bungkus));
ok(q.warnings.length === 0 && q.questions.length === 1 && q.questions[0].explanation === 'Mencetak 1.' && q.questions[0].section === 'Pemahaman', 'obrolan AI tidak ikut ke pembahasan kuis');
ok(X.parseText('Baik:\n```markdown\n# L\n@essay Jelaskan.\n```\nAda lagi?').ws.blocks[0].q === 'Jelaskan.', 'obrolan AI tidak ikut ke LKPD');
ok(J.bersih('```markdown\n# K\n1. a') === '# K\n1. a', 'jawaban AI yang terpotong tetap terbaca');

const lk = X.prompt({ mode: 'md', level: 'SMP', kelas: '7', subject: 'Bahasa Inggris', topic: 'Introducing Yourself', count: 8, kinds: [] });
ok(/dengar \(Listening\)/.test(lk) && /bahasa: en-GB/.test(lk) && !/dengar \(Listening\)/.test(w), 'prompt LKPD: blok listening hanya muncul bila diperlukan');
const lc = X.parseText('```markdown\n' + /```markdown\n([\s\S]*?)\n```/.exec(lk)[1] + '\n```'), ld = lc.ws.blocks.find((x) => x.type === 'dengar');
ok(ld && ld.lang === 'en-GB' && !lc.warnings.length, 'contoh LKPD listening terbaca tanpa peringatan ' + lc.warnings);

let chromium = null;
try { ({ chromium } = await import('playwright')); } catch { console.log('LEWATI uji peramban: Playwright tidak ada'); }
const DIST = join(R, 'web/dist');
if (chromium && fs.existsSync(DIST)) {
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
  const srv = http.createServer((rq, rs) => {
    let f = normalize(decodeURIComponent(rq.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
    const l = join(DIST, f); if (!l.startsWith(DIST) || !fs.existsSync(l) || fs.statSync(l).isDirectory()) { rs.writeHead(404); return rs.end(); }
    rs.writeHead(200, { 'content-type': MIME[extname(l)] || 'application/octet-stream' }); fs.createReadStream(l).pipe(rs);
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const B = `http://127.0.0.1:${srv.address().port}`, br = await chromium.launch();
  const buka = async (jalan, lebar) => { const c = await br.newContext({ viewport: { width: lebar, height: 900 }, serviceWorkers: 'block' }); await c.route((u) => u.hostname !== '127.0.0.1', (r) => r.abort()); const g = await c.newPage(); g.setDefaultTimeout(8000); g.salah = []; g.on('pageerror', (e) => g.salah.push(e.message)); await g.goto(B + jalan, { waitUntil: 'load' }); return g; };
  const luber = (g) => g.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const lebar of [320, 1280]) {
    const g = await buka('/tools/worksheet-studio/', lebar);
    await g.getByRole('button', { name: 'Pilih Basic' }).click(); await g.fill('#st-t', 'Ekosistem'); await g.click('#st-t-ai'); await g.fill('#st-x', 'Praktik di kebun sekolah, berkelompok, 80 menit');
    ok(/Demonstrasi dan praktik.*80 menit/.test(await g.textContent('#st-p-ai')), `LKPD ${lebar}: jalur terbaca saat mengetik`);
    await g.getByRole('button', { name: 'Buat prompt' }).click();
    ok(/ARAH PEMBELAJARAN[\s\S]*Praktik di kebun|Praktik di kebun[\s\S]*ARAH PEMBELAJARAN/.test(await g.getByLabel('Prompt untuk AI').inputValue()), `LKPD ${lebar}: prompt memuat cerita dan arah`);
    ok(await luber(g) <= 0 && !g.salah.length, `LKPD ${lebar}: tidak meluber, tanpa galat ${g.salah}`);
    await g.screenshot({ path: join(dir, `lkpd-${lebar}.png`), fullPage: true });
    await g.reload(); await g.click('#st-t-ai'); ok(/kebun sekolah/.test(await g.inputValue('#st-x')), `LKPD ${lebar}: cerita guru tersimpan`);
    await g.context().close();
  }
  for (const lebar of [320, 1280]) {
    const g = await buka('/tools/quiz-studio/', lebar);
    await g.getByRole('button', { name: /Pilih Basic|Mulai Basic/ }).first().click(); await g.waitForTimeout(400);
    await g.getByRole('navigation', { name: 'Langkah' }).getByRole('button', { name: 'Soal' }).click(); await g.getByRole('tab', { name: 'Dibantu AI' }).click();
    const ct = g.getByPlaceholder(/Ulangan siklus air/); await ct.fill('15 soal HOTS tentang siklus air dengan listening');
    const p = await g.getByLabel('Prompt AI').first().inputValue(), t = await g.textContent('body');
    ok(!/\(isi judul\)/.test(p) && /tepat 15 soal/.test(p) && /50% menalar/.test(p) && /## Pemahaman/.test(p) && /soal penalaran/.test(t) && /listening bersuara/.test(t) && !/tidak memutar suara/.test(t) && /AUDIO: /.test(p), `Kuis ${lebar}: jumlah, HOTS, bagian, dan permintaan audio`);
    const c = /FORMAT \(salin strukturnya[^\n]*\n```markdown\n([\s\S]*?)\n```/.exec(p)[1], r = QS.parseMarkdown(c); ok(r.warnings.length === 0 && r.questions.length > 0, `Kuis ${lebar}: contoh prompt terbaca tanpa peringatan ${r.warnings}`);
    ok(await luber(g) <= 0 && !g.salah.length, `Kuis ${lebar}: tidak meluber, tanpa galat ${g.salah}`);
    await g.screenshot({ path: join(dir, `kuis-${lebar}.png`), fullPage: true }); await g.context().close();
  }
  for (const lebar of [320, 1280]) {
    const g = await buka('/tools/learning-media-studio/', lebar);
    await g.getByLabel(/Judul atau topik/).fill('Introducing Yourself'); await g.getByLabel('Mata pelajaran').fill('Bahasa Inggris'); await g.getByLabel('Kelas', { exact: true }).fill('VII');
    await g.getByRole('tab', { name: 'Dibantu AI' }).click(); await g.getByRole('button', { name: 'Mulai dengan AI' }).click();
    const ta = g.getByLabel(/Ceritakan kegiatan/); await ta.waitFor(); await ta.fill((await ta.inputValue()) + ' Belajar berpasangan, 40 menit, 9 soal.');
    await g.getByText('Yang akan disusun:').waitFor(); ok(/listening bersuara · dialog bersuara · ilustrasi bergerak/.test(await g.textContent('body')), `Slide ${lebar}: jalur terbaca`);
    await g.getByRole('button', { name: /Siapkan & salin prompt/ }).click();
    const lanjut = g.getByRole('button', { name: /Mengerti|Lanjut|Setuju|Saya paham/ }).first(); if (await lanjut.isVisible().catch(() => false)) await lanjut.click();
    const px = await g.getByLabel('Prompt AI siap salin').inputValue();
    ok(/ARAH PEMBELAJARAN/.test(px) && /\[Dengar\]/.test(px) && /Audio: Hello/.test(px) && /en-GB/.test(px) && /\[Jajak\]/.test(px) && /tepat 9 soal/.test(px), `Slide ${lebar}: prompt memuat arah, listening, soal bersuara, interaksi`);
    if (lebar === 1280) fs.writeFileSync(join(dir, 'prompt-slide.txt'), px);
    ok(await luber(g) <= 0 && !g.salah.length, `Slide ${lebar}: tidak meluber, tanpa galat ${g.salah}`);
    await g.screenshot({ path: join(dir, `slide-${lebar}.png`), fullPage: true });
    await g.getByLabel('Keluaran JSON atau teks slide dari AI').fill('Tentu!\n```markdown\n' + K.CONTOH_PROMPT_BAHASA + '\n[Soal] Simak audio. Di mana Ana tinggal? | A. Sekolah | B. Pasar | C. Stasiun | D. Pantai | Kunci: B | Audio: I live near the market. | Bahasa: en-GB\n```\nSemoga membantu!');
    await g.getByRole('button', { name: 'Periksa isi' }).click(); ok(/5 slide siap dimuat.*0 catatan/.test(await g.textContent('body')) && /Pemeriksaan otomatis: lolos/.test(await g.textContent('body')), `Slide ${lebar}: jawaban AI contoh siap dimuat tanpa catatan`);
    await g.context().close();
  }
  await br.close(); srv.close(); console.log('Tangkapan layar: ' + dir);
}
console.log(`\n${pass} lulus, ${fail} gagal`); process.exit(fail ? 1 : 0);
