import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { cekLisensi } from '../scripts/lib-lisensi.mjs';

let fail = 0;
const ok = (c, n) => { console.log((c ? 'PASS' : 'FAIL') + ' ' + n); if (!c) fail++; };
const root = process.cwd();

ok(cekLisensi('License: (Creative Commons Zero, CC0)').ok, 'CC0 diterima');
ok(!cekLisensi('Creative Commons Attribution 4.0 (CC BY)').ok && cekLisensi('Creative Commons Attribution 4.0 (CC BY)', 'Nama Penulis').ok, 'CC-BY hanya diterima bila atribusi tercatat');
ok(!cekLisensi('Licensed under CC BY-SA 4.0').ok, 'CC-BY-SA ditolak');
ok(!cekLisensi('Creative Commons Attribution-NonCommercial').ok, 'lisensi NC ditolak');
ok(!cekLisensi('GNU General Public License v3').ok, 'GPL ditolak');
ok(!cekLisensi('All rights reserved').ok, 'lisensi tidak dikenali ditolak');

const manifes = JSON.parse(fs.readFileSync(path.join(root, 'web/public/assets/lisensi-aset.json'), 'utf8'));
const wajib = ['nama', 'penulis', 'sumber', 'lisensi', 'tanggal_unduh', 'berkas_asal', 'sha256_berkas_asal', 'modifikasi'];
ok(manifes.aset.length > 0 && manifes.aset.every(a => wajib.every(k => String(a[k] || '').length > 0)), 'setiap aset punya nama, penulis, URL, lisensi, tanggal, berkas asal, SHA-256, dan catatan modifikasi');
ok(manifes.aset.every(a => a.lisensi === 'CC0 1.0' || (a.lisensi === 'CC BY' && a.atribusi)), 'semua aset CC0 atau CC-BY beratribusi');
ok(manifes.aset.every(a => a.penulis === 'Kenney' && a.sumber.startsWith('https://kenney.nl/')), 'sumber dan penulis tercatat (Kenney)');
const glb = path.join(root, 'aset-sumber/kenney-car-kit/Models/GLB format');
ok(manifes.aset.every(a => {
  const f = a.berkas_asal.split(': ')[1];
  const p = path.join(root, 'aset-sumber/kenney-car-kit', f);
  return fs.existsSync(p) && crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') === a.sha256_berkas_asal;
}), 'SHA-256 berkas asal cocok dengan salinan di aset-sumber');
ok(fs.existsSync(glb), 'model sumber ada di aset-sumber/kenney-car-kit');
const total = manifes.turunan.reduce((s, t) => s + fs.statSync(path.join(root, t.berkas)).size, 0) + fs.statSync(path.join(root, 'web/public/assets/kart/bayangan.webp')).size;
ok(manifes.turunan.length === 18 && total <= 400 * 1024, `18 sprite sheet dengan total ${(total / 1024).toFixed(1)} KB (maks 400 KB)`);
ok(fs.readFileSync(path.join(root, 'docs/LISENSI-ASET.md'), 'utf8').includes('Kenney') && fs.readFileSync(path.join(root, 'web/src/game-studio/components/KreditView.tsx'), 'utf8').includes('Kenney.nl'), 'dokumen lisensi dan halaman Kredit menyebut Kenney');
process.exit(fail ? 1 : 0);
