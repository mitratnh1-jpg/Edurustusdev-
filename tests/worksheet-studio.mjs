// Uji Worksheet Studio: template Excel, pembaca Excel/CSV/Markdown, dan prompt (excel.js). Jalankan: node tests/worksheet-studio.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
const D = fileURLToPath(new URL('../web/public/tools/worksheet-studio/', import.meta.url));
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + m); if (!c) fail++; };
vm.runInThisContext(fs.readFileSync(D + '../jalur-prompt.js', 'utf8')); vm.runInThisContext(fs.readFileSync(D + 'excel.js', 'utf8')); const X = globalThis.WSX;
const buf = u => u.buffer.slice(u.byteOffset, u.byteOffset + u.length);

// ---------- Template Excel ----------
const tpl = X.template();
ok(tpl[0] === 0x50 && tpl[1] === 0x4b, 'Template: berkas ZIP/XLSX');
const sheets = await X.readXlsx(buf(tpl));
ok(Object.keys(sheets).join(',') === 'Petunjuk,Info,Blok,Jenis,Contoh', 'Template: urutan sheet Petunjuk, Info, Blok, Jenis, Contoh');
ok(sheets.Blok.length === 1 && sheets.Blok[0][0] === 'Jenis' && sheets.Blok[0].length === 6, 'Template: sheet Blok hanya berisi kepala kolom');
ok(sheets.Jenis.length === X.SP.length + 1, 'Template: sheet Jenis memuat semua jenis blok');
const empty = X.sheetsToWs(sheets);
ok(empty.ws.blocks.length === 0 && empty.ws.level === 'Umum' && empty.ws.idMode === 'nama', 'Template kosong: tanpa blok, jenjang Umum');
const filled = { ...sheets, Blok: sheets.Contoh }; const r1 = X.sheetsToWs(filled);
ok(r1.ws.blocks.length === 14 && r1.warnings.length === 0, 'Contoh dibaca 14 blok tanpa peringatan: ' + JSON.stringify(r1.warnings));
const bt = t => r1.ws.blocks.find(b => b.type === t);
ok(bt('mc').opts.length === 4 && bt('mc').opts[0] === '*Air' && bt('mc').req === true, 'Excel: pilihan ganda (sel multibaris, tanda *, wajib)');
ok(bt('sort').cats.join() === 'Organik,Anorganik' && bt('sort').items.length === 3, 'Excel: mengelompokkan (kategori di kolom D)');
ok(bt('table').cols.join() === 'Hasil,Keterangan' && bt('table').rows.length === 2, 'Excel: tabel (baris di C, kolom di D)');
ok(bt('checklist').gate === true && bt('essay').req === true && bt('mc').req === true, 'Excel: kolom Wajib dan Kunci langkah');
ok(bt('short').keys === 'tumbuhan, rumput, padi' && bt('blank').text.includes('[Jakarta]'), 'Excel: kata kunci dan isian kalimat');

// ---------- Excel buatan aplikasi lain (shared strings, inlineStr, boolean, entitas) ----------
function zip(files) { const parts = [], cd = []; let off = 0; for (const [n, c] of Object.entries(files)) { const nb = Buffer.from(n), raw = Buffer.from(c), def = zlib.deflateRawSync(raw); const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(8, 8); h.writeUInt32LE(def.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(nb.length, 26); parts.push(h, nb, def); const c2 = Buffer.alloc(46); c2.writeUInt32LE(0x02014b50, 0); c2.writeUInt16LE(20, 4); c2.writeUInt16LE(20, 6); c2.writeUInt16LE(8, 10); c2.writeUInt32LE(def.length, 20); c2.writeUInt32LE(raw.length, 24); c2.writeUInt16LE(nb.length, 28); c2.writeUInt32LE(off, 42); cd.push(c2, nb); off += 30 + nb.length + def.length; } const cdb = Buffer.concat(cd), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 8); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16); return Buffer.concat([...parts, cdb, e]); }
const ss = ['Jenis', 'Teks', 'Pilihan ganda', 'Siapa penemu <lampu>? & lainnya', '*Edison\nTesla', 'Judul lembar', 'Ekosistem & Kita', 'Jenjang', 'SMP/MTs'];
const sst = '<sst>' + ss.map(s => '<si><t xml:space="preserve">' + s.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</t></si>').join('') + '<si><r><t>Pilihan </t></r><r><t>jamak</t></r></si></sst>';
const wb = '<workbook xmlns:r="x"><sheets><sheet name="Info" sheetId="1" r:id="rId1"/><sheet name="Blok" sheetId="2" r:id="rId2"/></sheets></workbook>';
const rels = '<Relationships><Relationship Id="rId1" Type="t" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="t" Target="/xl/worksheets/sheet2.xml"/></Relationships>';
const s1 = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>5</v></c><c r="B1" t="s"><v>6</v></c></row><row r="2"><c r="A2" t="s"><v>7</v></c><c r="B2" t="s"><v>8</v></c></row></sheetData></worksheet>';
const s2 = '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="3"><c r="A3" t="s"><v>2</v></c><c r="B3" t="s"><v>3</v></c><c r="C3" t="s"><v>4</v></c><c r="E3" t="b"><v>1</v></c></row><row r="4"><c r="A4" t="inlineStr"><is><t>Pilihan jamak</t></is></c><c r="B4" t="inlineStr"><is><t>Pilih <b>semua</b></t></is></c><c r="C4" t="str"><v>*A;*B;C</v></c></row><row r="5"><c r="A5" t="s"><v>9</v></c><c r="B5"/></row><row r="6"><c r="A6" t="inlineStr"><is><t>Bukan jenis</t></is></c></row></sheetData></worksheet>';
const x2 = await X.readXlsx(buf(zip({ 'xl/workbook.xml': wb, 'xl/_rels/workbook.xml.rels': rels, 'xl/sharedStrings.xml': sst, 'xl/worksheets/sheet1.xml': s1, 'xl/worksheets/sheet2.xml': s2 })));
const r2 = X.sheetsToWs(x2);
ok(r2.ws.title === 'Ekosistem & Kita' && r2.ws.level === 'SMP', 'XLSX: sheet Info, entitas XML, jenjang "SMP/MTs" -> SMP');
ok(r2.ws.blocks.length === 3 && r2.ws.blocks[0].type === 'mc' && r2.ws.blocks[0].q === 'Siapa penemu <lampu>? & lainnya' && r2.ws.blocks[0].req === true, 'XLSX: baris kosong dilewati, boolean TRUE -> wajib, entitas dibaca');
ok(r2.ws.blocks[1].type === 'multi' && r2.ws.blocks[1].opts.join() === '*A,*B,C', 'XLSX: pemisah titik koma pada sel satu baris, inlineStr dan str');
ok(r2.ws.blocks[2].type === 'multi' && r2.warnings.some(w => /Baris 6/.test(w) && /dilewati/.test(w)), 'XLSX: jenis tak dikenal diberi peringatan dengan nomor baris');
ok(await X.readXlsx(buf(Buffer.from('bukan zip sama sekali, hanya teks'))).then(() => false, e => /bukan Excel/.test(e.message)), 'XLSX: berkas bukan Excel ditolak dengan pesan jelas');

// ---------- Markdown (hasil AI) ----------
const p = X.prompt({ mode: 'md', level: 'SMP', topic: 'Ekosistem', goal: 'Memahami komponen', count: 5, kinds: ['mc', 'match'] });
const fence = p.match(/FORMAT[^\n]*\n```markdown\n([\s\S]*?)\n```/); ok(!!fence, 'Prompt Markdown: memuat contoh format');
const rm = X.parseText('Berikut hasilnya:\n```markdown\n' + fence[1] + '\n```');
ok(rm.format === 'Markdown' && rm.ws.title === 'Judul lembar kerja' && rm.ws.level === 'SMP' && rm.ws.subject === 'IPA' && rm.ws.idMode === 'nama', 'Markdown: judul dan data lembar dari contoh prompt');
ok(rm.ws.blocks.length === 14 && rm.warnings.length === 0, 'Markdown: contoh prompt terbaca 14 blok tanpa peringatan: ' + rm.ws.blocks.length + ' ' + JSON.stringify(rm.warnings));
const mb = t => rm.ws.blocks.find(b => b.type === t);
ok(mb('mc').opts.join('|') === '*Jawaban benar|Pilihan lain|Pilihan lain' && mb('mc').req === true, 'Markdown: pilihan ganda dan wajib');
ok(mb('sort').cats.join() === 'Kategori A,Kategori B' && mb('table').cols.join() === 'Hasil,Keterangan' && mb('checklist').gate === true, 'Markdown: kategori, kolom, kunci langkah');
ok(mb('blank').text === 'Ibu kota Indonesia adalah [Jakarta].' && mb('short').keys === 'kata1, kata2', 'Markdown: kalimat isian dan kata kunci');
const loose = X.parseMd('# Tes\n**Jenjang:** SD\n@Pilihan ganda: Apa warna langit?\n- *Biru\n- Hijau\n@blank Ibu kota adalah [Jakarta].\n## Bagian dua\n@video https://youtu.be/dQw4w9WgXcQ\n@xyz Sesuatu\n- a\n@essay Jelaskan.\nlanjutan baris dua');
ok(loose.ws.title === 'Tes' && loose.ws.level === 'SD' && loose.ws.blocks[0].type === 'mc' && loose.ws.blocks[0].q === 'Apa warna langit?', 'Markdown longgar: **tebal**, nama jenis berbahasa Indonesia, tanda titik dua');
ok(loose.ws.blocks[1].type === 'blank' && loose.ws.blocks[1].text.includes('[Jakarta]') && loose.ws.blocks[1].q === 'Lengkapi kalimat berikut.', 'Markdown longgar: kalimat isian tanpa baris "kalimat:" diperbaiki');
ok(loose.ws.blocks[2].type === 'heading' && loose.ws.blocks[2].text === 'Bagian dua' && loose.ws.blocks[3].type === 'media', 'Markdown longgar: "##" menjadi judul bagian, alias video -> media');
ok(loose.ws.blocks.length === 5 && loose.ws.blocks[4].q === 'Jelaskan.\nlanjutan baris dua' && loose.warnings.some(w => /"xyz" tidak dikenal/.test(w)), 'Markdown longgar: jenis tak dikenal dilewati beserta isinya, baris lanjutan digabung');
const bad = X.parseMd('@mc Soal?\n- Satu\n- Dua\n@blank Isi.\n@match Pasang\n- a\n- b');
ok(bad.warnings.some(w => /belum ada jawaban benar/.test(w)) && bad.warnings.some(w => /kurung siku/.test(w)) && bad.warnings.some(w => /kiri = kanan/.test(w)), 'Pemeriksaan: peringatan jawaban benar, kurung siku, dan pasangan');
ok(X.parseMd('tidak ada blok di sini').warnings.some(w => /Tidak ada blok/.test(w)), 'Markdown tanpa blok: ada peringatan');

// ---------- JSON lama dan CSV ----------
const js = X.parseText('```json\n{"title":"J","blocks":[{"type":"essay","q":"x"}]}\n```'); ok(js.ws.schemaVersion === 1 && js.ws.blocks.length === 1, 'JSON lama masih bisa ditempel');
ok((() => { try { X.parseText('{rusak'); return false } catch (e) { return /JSON/.test(e.message) } })(), 'JSON rusak: pesan jelas');
const rows = X.parseCsv('Jenis;Teks;Daftar\r\n"Pilihan ganda";"Soal; ""satu""?";"*A\nB"\r\nUraian;Jelaskan;');
ok(rows.length === 3 && rows[1][1] === 'Soal; "satu"?' && rows[1][2] === '*A\nB', 'CSV: titik koma, kutip ganda, sel multibaris');
const file = n => ({ name: n, size: 10, text: () => Promise.resolve('Jenis,Teks\nUraian,Jelaskan'), arrayBuffer: () => Promise.resolve(buf(tpl)) });
const fc = await X.fromFile(file('tugas.csv')); ok(fc.format === 'CSV' && fc.ws.blocks.length === 1 && fc.ws.title === 'tugas', 'fromFile: CSV, judul dari nama berkas');
const fx = await X.fromFile(file('template.xlsx')); ok(fx.format === 'Excel' && fx.ws.blocks.length === 0, 'fromFile: xlsx');
ok(await X.fromFile(file('lama.xls')).then(() => false, e => /\.xlsx/.test(e.message)) && await X.fromFile(file('a.pdf')).then(() => false, e => /tidak didukung/.test(e.message)), 'fromFile: .xls dan format asing ditolak');


// ---------- Kelas, Fase, dan CP ----------
const fo = X.faseOf;
ok(fo(1) === 'A' && fo('2') === 'A' && fo('4') === 'B' && fo('6') === 'C' && fo('7A') === 'D' && fo('VIII') === 'D' && fo('IX') === 'D' && fo('X') === 'E' && fo('10') === 'E' && fo('XI') === 'F' && fo('12') === 'F' && fo('Kelas 5') === 'C', 'faseOf: kelas angka dan Romawi -> fase A sampai F');
ok(fo('13') === '' && fo('abc') === '' && fo('') === '' && fo('0') === '' && fo('Xylophone') === '', 'faseOf: nilai di luar rentang atau bukan kelas -> kosong');
const infoRows = sheets.Info.map(r => r.slice()); const setInfo = (k, v) => { infoRows.find(r => /^Kelas|^Fase|^Capaian|^Mata/.test(r[0]) && r[0].startsWith(k))[1] = v; };
setInfo('Kelas', 'VIII'); setInfo('Mata', 'IPA'); setInfo('Capaian', 'Peserta didik mampu menjelaskan ekosistem.');
const ri = X.sheetsToWs({ ...sheets, Info: infoRows }); ok(ri.ws.kelas === 'VIII' && ri.ws.fase === 'D' && ri.ws.cp.startsWith('Peserta didik') && ri.ws.subject === 'IPA', 'Excel: kelas, fase otomatis dari kelas, CP, dan mata pelajaran dari sheet Info');
setInfo('Fase', 'fase e'); ok(X.sheetsToWs({ ...sheets, Info: infoRows }).ws.fase === 'E', 'Excel: fase yang ditulis guru diutamakan dan dinormalkan');
ok(sheets.Info.some(r => r[0] === 'Capaian Pembelajaran (CP)') && sheets.Info.some(r => r[0] === 'Kelas') && sheets.Info.some(r => r[0] === 'Fase'), 'Template: sheet Info memuat baris Kelas, Fase, dan CP');
ok(rm.ws.kelas === '7' && rm.ws.fase === 'D' && rm.ws.cp.length > 5, 'Markdown: kelas, fase, dan cp terbaca dari contoh prompt');
const mk = X.parseMd('# J\nKelas: X\nCapaian Pembelajaran: Mampu menganalisis.\n@essay Jelaskan.'); ok(mk.ws.kelas === 'X' && mk.ws.fase === 'E' && mk.ws.cp === 'Mampu menganalisis.', 'Markdown: fase terisi otomatis dari kelas, "Capaian Pembelajaran" dikenali');
const pk = X.prompt({ mode: 'md', level: 'SMP', kelas: '7', fase: 'D', subject: 'IPA', cp: 'Mengidentifikasi ekosistem.', topic: 'Ekosistem', goal: '', count: 5, kinds: ['mc'] });
ok(/kelas 7 \(Fase D\), mata pelajaran IPA/.test(pk) && /Capaian Pembelajaran \(CP\): Mengidentifikasi ekosistem\./.test(pk) && /selaras dengan CP/.test(pk), 'Prompt: kelas, fase, mata pelajaran, dan CP masuk ke brief');
const pn = X.prompt({ mode: 'xlsx', level: 'SMA', topic: 'Limit', goal: '', count: 5, kinds: [] }); ok(/belum diisi/.test(pn) && /jangan mengarang kode/.test(pn) && /Kelas, Fase/.test(pn), 'Prompt: CP kosong -> AI diminta merangkum CP tanpa mengarang kode resmi');

// ---------- Prompt Excel ----------
const px = X.prompt({ mode: 'xlsx', level: 'SMK', topic: 'Sistem rem', goal: '', count: 6, kinds: ['checklist', 'table'] });
ok(/template Excel/.test(px) && /Sheet Blok/.test(px) && /Sistem rem/.test(px) && /Checklist, Tabel isian/.test(px) && /manual servis/.test(px), 'Prompt Excel: lampiran template, sheet Blok, topik, jenis, aturan SMK');
ok(!/api[ _-]?key|kunci api|sk-/i.test(px + p), 'Prompt: tanpa kunci API');

console.log(fail ? `\n${fail} GAGAL` : '\nSemua lulus'); process.exit(fail ? 1 : 0);
