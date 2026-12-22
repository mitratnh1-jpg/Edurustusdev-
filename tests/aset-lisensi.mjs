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
ok(manifes.aset.length === 4 && manifes.aset.every(a => wajib.every(k => String(a[k] || '').length > 0)), 'empat karakter punya nama, penulis, lisensi, tanggal, berkas asal, SHA-256, dan catatan modifikasi');
const src = path.join(root, 'aset-sumber/karakter-kart-02/characters');
ok(manifes.aset.every(a => {
  const id = a.nama.split(' ')[0].toLowerCase();
  return crypto.createHash('sha256').update(fs.readFileSync(path.join(src, `${id}_front.png`))).digest('hex') === a.sha256_berkas_asal;
}), 'SHA-256 berkas asal cocok dengan salinan di aset-sumber');
ok(fs.readdirSync(src).length === 24, 'paket sumber lengkap: 4 karakter x 4 pose + 8 pose cermin berhuruf benar');
ok(!fs.existsSync(path.join(root, 'aset-sumber/kenney-car-kit')) && !JSON.stringify(manifes).includes('Kenney'), 'implementasi lama (Kenney) sudah dihapus');
const total = manifes.turunan.reduce((s, t) => s + fs.statSync(path.join(root, t.berkas)).size, 0);
ok(manifes.turunan.length === 26 && total <= 450 * 1024, `26 berkas turunan dengan total ${(total / 1024).toFixed(1)} KB (maks 450 KB)`);
ok(['rutu', 'kira', 'arka', 'dina'].every(id => fs.existsSync(path.join(root, `web/public/assets/kart/${id}.webp`))) && fs.existsSync(path.join(root, 'web/public/assets/kart/bayangan.webp')), 'sheet empat pembalap dan bayangan ada');
ok(['rutu', 'kira', 'arka', 'dina'].every(id => fs.existsSync(path.join(root, `web/public/assets/kart/${id}-kepala.webp`)) && fs.existsSync(path.join(root, `web/public/assets/kart/${id}-tokoh.webp`))), 'potret kepala dan kepala tokoh empat karakter bersama ada');
ok(fs.readFileSync(path.join(root, 'docs/LISENSI-ASET.md'), 'utf8').includes('Shared Character Pack 02'), 'dokumen lisensi menyebut paket karakter');
ok(['rutu', 'kira', 'arka', 'dina'].every(id => { const f = path.join(root, `web/public/assets/kart/${id}-roda.png`); if (!fs.existsSync(f)) return false; const b = fs.readFileSync(f); return b.readUInt32BE(16) === 256 && b.readUInt32BE(20) === 64; }), 'atlas pelek berputar 256x64 (4 pelek) ada untuk empat pembalap');
ok(!fs.existsSync(path.join(root, 'aset-sumber/roda-kart')), 'roda piksel pihak ketiga tidak dipakai lagi; pelek dipotong dari sprite sendiri');
process.exit(fail ? 1 : 0);
