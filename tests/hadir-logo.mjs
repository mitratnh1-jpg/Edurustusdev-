import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-')), out = path.join(tmp, 'p.mjs');
globalThis.localStorage = { getItem: () => null, setItem: () => undefined };
buildSync({ entryPoints: [fileURLToPath(new URL('../web/src/hadir/utils/printConfig.ts', import.meta.url))], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent' });
const P = await import(pathToFileURL(out).href);
const pub = f => fs.existsSync(fileURLToPath(new URL('../web/public' + f, import.meta.url)));

ok(P.TUT_WURI_LOGO_URL === '/brand/kop/tut-wuri-handayani.png' && pub(P.TUT_WURI_LOGO_URL), 'preset Tut Wuri berkas lokal');
ok(P.GARUDA_LOGO_URL === '/brand/kop/garuda.png' && pub(P.GARUDA_LOGO_URL), 'preset Garuda berkas lokal');
ok(P.SMK_LOGO_URL === '/brand/kop/smk-bermutu.png' && pub(P.SMK_LOGO_URL), 'preset SMK Bermutu berkas lokal');
ok(P.toLogoUrl(P.SMK_LOGO_URL) === P.SMK_LOGO_URL, 'preset SMK Bermutu diterima sebagai logo');
ok(P.DEFAULT_PRINT_CONFIG.logoEmbedCode === P.TUT_WURI_LOGO_URL, 'logo bawaan kop = Tut Wuri lokal');
ok(!('SMK_BISA_LOGO_SVG' in P) && !('GARUDA_LOGO_SVG' in P) && !('TUT_WURI_LOGO_SVG' in P), 'preset lama (tautan dan SVG buatan) dihapus');
ok(P.toLogoUrl('https://id.wikipedia.org/wiki/Special:FilePath/Logo_of_Ministry_of_Education_and_Culture_of_Republic_of_Indonesia.svg') === P.TUT_WURI_LOGO_URL, 'tautan Wikipedia lama diganti Tut Wuri lokal');
ok(P.toLogoUrl('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 15 L65 35 L85 45 Z"/></svg>') === P.GARUDA_LOGO_URL, 'Garuda SVG lama diganti Garuda lokal');
ok(P.toLogoUrl('data:image/svg+xml;utf8,<svg><text>SMK BISA!</text></svg>') === '', 'SMK BISA SVG lama dilepas');
ok(P.toLogoUrl('data:image/svg+xml;utf8,<svg onload="x()"></svg>') === '', 'SVG lain tetap ditolak');
ok(P.toLogoUrl('/media/edu/u/logo.webp') === '/media/edu/u/logo.webp', 'logo unggahan tetap');
const src = ['PrintConfigManualEditor.tsx', 'PrintableDocument.tsx', 'print/LetterheadPreview.tsx', 'print/LogoEmbedTab.tsx', '../utils/printConfig.ts'].map(f => fs.readFileSync(fileURLToPath(new URL('../web/src/hadir/components/' + f, import.meta.url)), 'utf8')).join('\n');
ok(!/wikipedia\.org|wikimedia\.org\/wiki\/Special|smkbisa|SMK BISA/.test(src.replace(/wiki\(pedia\|media\)/g, '')), 'tidak ada tautan logo luar atau preset SMK BISA di kode Hadir');
console.log(fail ? `\nLOGO HADIR GAGAL (${fail})` : '\nLOGO HADIR LULUS');
process.exit(fail ? 1 : 0);
