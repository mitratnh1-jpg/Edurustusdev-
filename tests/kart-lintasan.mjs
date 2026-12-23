import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let lulus = 0;
let gagal = 0;
const ok = (c, n) => { if (c) { lulus++; console.log('PASS', n); } else { gagal++; console.error('FAIL', n); } };

const gudang = new Map();
globalThis.localStorage = { getItem: k => (gudang.has(k) ? gudang.get(k) : null), setItem: (k, v) => gudang.set(k, String(v)) };

const akar = process.cwd() + '/web/src/game-studio/games/kart-racing';
const dir = mkdtempSync(join(tmpdir(), 'kart-lintasan-'));
const masuk = join(dir, 'masuk.ts');
writeFileSync(masuk, ['kart/kartPhysics', 'track/trackPath', 'track/tema', 'track/alatGambar', 'config/vehicles', 'config/difficulty', 'ai/RivalController', 'controls/bantuKemudi', 'learning/Garasi'].map(f => `export * from '${akar}/${f}';`).join('\n'));
const keluar = join(dir, 'keluar.mjs');
await build({ entryPoints: [masuk], bundle: true, outfile: keluar, format: 'esm', platform: 'node', logLevel: 'error', external: ['phaser'] });
const M = await import(keluar);

const beda = (a, b, L) => Math.min(Math.abs(a - b), L - Math.abs(a - b));

class Pena {
  constructor() { this.n = 0; this.buruk = 0; }
}
const GAMBAR = ['fillStyle', 'lineStyle', 'fillEllipse', 'strokeEllipse', 'fillCircle', 'fillRect', 'fillRoundedRect', 'strokeRoundedRect', 'fillTriangle', 'lineBetween', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'fillPath', 'strokePath'];
for (const f of GAMBAR) Pena.prototype[f] = function (...a) { this.n++; if (a.some(v => typeof v === 'number' && !Number.isFinite(v))) this.buruk++; return this; };

ok(M.DAFTAR_LINTASAN.length === 3 && new Set(M.DAFTAR_LINTASAN.map(l => l.def.id)).size === 3, 'ada tiga lintasan dengan id berbeda');

for (const { def } of M.DAFTAR_LINTASAN) {
  const t = M.buildTrack(def);
  const L = t.length;
  const n = def.name;
  ok(L > 9000 && L < 16000, `${n}: panjang wajar (${Math.round(L)})`);
  let sempit = Infinity;
  for (let i = 0; i < t.points.length; i += 3) for (let j = i + 1; j < t.points.length; j += 3) {
    const a = t.points[i];
    const b = t.points[j];
    if (beda(a.s, b.s, L) < 900) continue;
    sempit = Math.min(sempit, Math.hypot(a.x - b.x, a.y - b.y));
  }
  ok(sempit > def.halfWidth * 2 + 200, `${n}: jalan tidak saling menempel (jarak ${Math.round(sempit)})`);
  ok(def.laps === 3 && def.knowledgeGates.length === 3 && def.checkpoints.length === 4, `${n}: 3 putaran, 3 gerbang soal, 4 titik periksa`);
  const benda = [...def.ramps.map(r => ['landasan', r.s + r.length / 2]), ...def.itemBoxes.map(b => ['kotak', b.s]), ...(def.obstacles || []).map(o => ['rintangan', o.s])];
  ok(benda.every(([, s]) => s > 0 && s < L), `${n}: semua benda ada di dalam lintasan`);
  let rapat = '';
  for (let i = 0; i < benda.length; i++) for (let j = i + 1; j < benda.length; j++) if (beda(benda[i][1], benda[j][1], L) < 220) rapat += `${benda[i]} ${benda[j]}; `;
  for (const g of def.knowledgeGates) for (const o of def.obstacles || []) if (beda(g * L, o.s, L) < 75) rapat += `gerbang ${Math.round(g * L)} ${o.s}; `;
  ok(!rapat, `${n}: landasan, kotak, dan rintangan tidak bertumpuk ${rapat}`);
  ok((def.obstacles || []).every(o => def.halfWidth - Math.abs(o.d) + 2 * Math.abs(o.d) - o.radius > 60), `${n}: selalu ada celah aman di samping rintangan`);
  for (const sc of def.shortcuts) {
    let tekuk = Infinity;
    for (let u = 0.05; u < 1; u += 0.05) {
      const a = t.pointAt(sc.s + sc.length * u - 60);
      const b = t.pointAt(sc.s + sc.length * u + 60);
      const k = (Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty) / 120) * sc.side;
      if (k > 0) tekuk = Math.min(tekuk, 1 / k - t.limit(sc.s + sc.length * u, sc.side));
    }
    ok(tekuk > -30, `${n}: jalur pintas tidak terlipat (${Math.round(tekuk)})`);
    const a = t.pointAt(sc.s);
    const b = t.pointAt(sc.s + sc.length);
    ok(sc.side === (Math.atan2(a.tx * b.ty - a.ty * b.tx, a.tx * b.tx + a.ty * b.ty) > 0 ? 1 : -1), `${n}: jalur pintas berada di sisi dalam tikungan`);
  }
  for (const level of ['easy', 'hard']) {
    const cfgDasar = M.KART_CLASSES;
    const pembalap = [null, ...M.RIVALS].map((p, i) => {
      const s = L - def.startOffset - 70 * i;
      const q = t.pointAt(s);
      const k = M.createKart(q.x + q.nx * (i % 2 ? 38 : -38), q.y + q.ny * (i % 2 ? 38 : -38), Math.atan2(q.ty, q.tx));
      k.s = s;
      return { k, cfg: { ...cfgDasar[p ? p.kartClass : 'balanced'] }, lap: new M.LapSystem(t, s), ctl: p ? new M.RivalController(p, t, level, 50 + i) : null, finis: 0, pulih: 0, keluar: 0 };
    });
    for (let w = 0; w < 260 && pembalap.some(r => !r.finis); w += M.FIXED_DT) {
      for (const r of pembalap) {
        if (r.finis) continue;
        const tetangga = pembalap.filter(o => o !== r).map(o => ({ s: o.k.s, d: o.k.d, speed: o.k.speed }));
        const masukan = r.ctl ? r.ctl.update(r.k, r.cfg, tetangga, null, M.FIXED_DT).input : M.bantuKemudi({ steer: 0, throttle: 1, brake: 0, drift: false, turbo: false }, r.k, r.cfg, t, 1);
        M.stepKart(r.k, masukan, r.cfg, t, M.FIXED_DT);
        if (Math.abs(r.k.d) > t.limit(r.k.s, r.k.d > 0 ? 1 : -1) + 5) r.keluar++;
        if (r.k.needsRespawn) { M.respawnKart(r.k, t); r.pulih++; }
        r.lap.update(r.k.s, w);
        if (r.lap.finished) r.finis = w;
      }
    }
    ok(pembalap.every(r => r.finis > 60 && r.finis < 230), `${n} (${level}): bantuan kemudi dan rival sampai finis (${pembalap.map(r => r.finis.toFixed(0)).join('/')} dtk)`);
    ok(pembalap.every(r => r.keluar === 0 && r.pulih === 0), `${n} (${level}): tidak ada yang keluar atau macet`);
  }
  const g = new Pena();
  const tema = M.temaLintasan(def.id);
  const tempat = tema.tanah(g, t);
  tema.dekor(g, t, tempat);
  if (tema.rintangan) { tema.rintangan(g, 'log', 0, 0); tema.rintangan(g, 'rock', 0, 0); }
  ok(g.n > 1500 && g.n < 60000 && g.buruk === 0, `${n}: pemandangan tergambar tanpa angka rusak (${g.n} perintah)`);
}

{
  const id = def => M.DAFTAR_LINTASAN.find(l => l.def.id === def);
  ok(id('kota-neon') && id('rimba-candi') && M.temaLintasan('tidak-ada') === M.temaLintasan('green-valley'), 'lintasan tidak dikenal kembali ke Nusantara Greenway');
}
{
  const semua = Object.values(M.GARASI).flatMap(b => b.isi);
  ok(semua.every(x => x.tingkat >= 1 && x.tingkat <= 8) && Object.values(M.GARASI).every(b => new Set(b.isi.map(x => x.id)).size === b.isi.length), 'barang garasi memakai tingkat 1 sampai 8 dan id unik');
  const p = { lampu: 'pelangi', jejak: 'laut', bendera: 'merah-putih' };
  ok(M.sahkanGarasi(p, 1).lampu === 'mati' && M.sahkanGarasi(p, 1).jejak === 'api' && M.sahkanGarasi(p, 1).bendera === 'merah-putih', 'hiasan yang belum terbuka tidak bisa dipakai');
  ok(M.sahkanGarasi(p, 8).lampu === 'pelangi', 'hiasan terbuka sesuai tingkat');
  ok(['x', 5, null, { lampu: { a: 1 }, jejak: '<b>' }].every(v => M.sahkanGarasi(v, 8).jejak === 'api'), 'simpanan garasi rusak kembali ke bawaan');
  M.simpanGarasi({ lampu: 'biru', jejak: 'api', bendera: 'tanpa' });
  ok(M.bacaGarasi(1).lampu === 'biru', 'pilihan garasi tersimpan di perangkat');
  gudang.set('rutusdev.game-studio.kart-garasi.v1', '{rusak');
  ok(M.bacaGarasi(1).lampu === 'mati', 'simpanan yang tidak terbaca tidak merusak menu');
  ok(M.barangBaru(1, 2).length === 2 && M.barangBaru(3, 3).length === 0, 'barang baru diumumkan saat tingkat naik');
}

console.log(`\n${lulus} lulus, ${gagal} gagal`);
process.exit(gagal ? 1 : 0);
