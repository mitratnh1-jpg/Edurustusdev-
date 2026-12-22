import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

let pass = 0;
let fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('PASS', n); } else { fail++; console.log('FAIL', n); } };
const dir = mkdtempSync(join(tmpdir(), 'pulau-'));
const entry = join(dir, 'in.ts');
const root = process.cwd() + '/web/src/game-studio';
writeFileSync(entry, ['engine3d/fisikaPulau', 'engine3d/gaitPulau', 'engine3d/islandWorld'].map(f => `export * from '${root}/${f}';`).join('\n')
  + `\nexport { geometriBatu, petaTinggiBatu, createExplorerModel } from '${root}/engine3d/islandAssets';\nexport * as THREE from 'three';\n`);
const out = join(dir, 'out.mjs');
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error', absWorkingDir: process.cwd(), nodePaths: [process.cwd() + '/node_modules'] });
const M = await import(out);
const T = M.THREE;

const misi = n => Array.from({ length: n }, (_, i) => ({ id: `m${n}${i}` }));
const zona = [{ zoneTitle: 'A', missions: misi(3) }, { zoneTitle: 'B', missions: misi(4) }, { zoneTitle: 'C', missions: misi(2) }];
const layout = M.buildIslandLayout(zona);
const geo = M.geometriBatu();
const peta = M.petaTinggiBatu(geo);
const dunia = () => M.buatDunia(layout, peta);
const dt = M.LANGKAH_FISIKA;
const jalan = (d, k, tuju, detik, laju = 7, zonaBuka = 3, tiap) => {
  for (let t = 0; t < detik; t += dt) {
    const dx = tuju.x - k.x, dz = tuju.z - k.z, l = Math.hypot(dx, dz);
    M.langkahPenjelajah(d, k, { x: l > 0.05 ? dx / l : 0, z: l > 0.05 ? dz / l : 0, laju, tenagaLompat: 7.1 }, zonaBuka);
    tiap?.(k, t);
  }
};

{
  const g = new T.PlaneGeometry(46, 66, 92, 128);
  g.rotateX(-Math.PI / 2);
  for (let i = 0; i < g.attributes.position.count; i++) g.attributes.position.setY(i, M.groundHeightAt(g.attributes.position.getX(i), g.attributes.position.getZ(i)));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster();
  let maks = 0;
  for (let i = 0; i < 150; i++) {
    const x = Math.sin(i * 12.9) * 14, z = Math.cos(i * 7.3) * 25;
    ray.set(new T.Vector3(x, 20, z), new T.Vector3(0, -1, 0));
    maks = Math.max(maks, Math.abs(ray.intersectObject(mesh)[0].point.y - M.tinggiMedan(x, z)));
  }
  ok(maks < 1e-3, `tinggi pijakan sama persis dengan permukaan mesh tanah (selisih ${maks.toExponential(1)} m)`);
}
{
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster();
  const d = dunia();
  const b = d.benda.find(x => x.bentuk === 'batu');
  mesh.position.set(b.x, b.dasar, b.z); mesh.rotation.y = b.sudut; mesh.scale.setScalar(b.skala); mesh.updateMatrixWorld();
  let maks = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 200) * 0.95 * b.skala;
    const x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r;
    ray.set(new T.Vector3(x, 20, z), new T.Vector3(0, -1, 0));
    const h = ray.intersectObject(mesh)[0];
    if (!h) continue;
    n++; maks = Math.max(maks, Math.abs(h.point.y - M.tinggiBatu(b, x, z)));
  }
  ok(n > 150 && maks < 0.06, `tinggi pijakan batu mengikuti mesh batu (selisih terbesar ${(maks * 100).toFixed(1)} cm dari ${n} titik)`);
}

const pusat = [
  ...layout.trees.map(t => ({ n: 'pohon', x: t.x, z: t.z, r: 0.2 * t.scale })),
  ...layout.rocks.map(t => ({ n: 'batu', x: t.x, z: t.z, r: 0.55 * t.scale })),
  ...layout.pillars.map(t => ({ n: 'pilar', x: t.x, z: t.z, r: 0.45 * t.scale })),
  ...layout.checkpoints.map(t => ({ n: 'pos misi', x: t.x, z: t.z, r: 0.4 })),
  { n: 'mercusuar', ...layout.lighthousePos, r: 1.95 },
  { n: 'peti harta', ...layout.chestPos, r: 0.5 },
];
{
  const tembus = [];
  for (const p of pusat) for (let a = 0; a < 16; a++) {
    const d = dunia();
    const s = (a / 16) * Math.PI * 2;
    const mulai = { x: p.x + Math.cos(s) * 4, z: p.z + Math.sin(s) * 4 };
    const k = M.buatPenjelajah(d, mulai.x, mulai.z);
    let min = 9;
    jalan(d, k, { x: p.x - Math.cos(s) * 4, z: p.z - Math.sin(s) * 4 }, 1.6, 8.2, 3, q => { if (p.n !== 'batu' || q.y < M.tinggiBatu(d.benda.find(b => b.bentuk === 'batu' && b.x === p.x && b.z === p.z), q.x, q.z) - 0.05) min = Math.min(min, Math.hypot(q.x - p.x, q.z - p.z)); });
    if (min < p.r + 0.3) tembus.push(`${p.n}@${p.x},${p.z.toFixed(1)}:${min.toFixed(2)}`);
  }
  ok(!tembus.length, `tidak ada yang tembus dari 16 arah pada ${pusat.length} benda ${tembus.slice(0, 4).join(' ')}`);
}
{
  const d = dunia();
  let acak = 11;
  const rng = () => { acak = (acak * 16807) % 2147483647; return acak / 2147483647; };
  const k = M.buatPenjelajah(d, 0, 25);
  let arah = 0, lompat = 0, dalam = 0, melayang = 0, macet = 0, lx = 0, lz = 0, nan = false, loncatan = 0, ySebelum = k.y;
  for (let n = 0; n < 60 * 240; n++) {
    if (n % 40 === 0) arah = rng() * Math.PI * 2;
    if (rng() < 0.01) { M.mintaLompat(k); lompat++; }
    M.langkahPenjelajah(d, k, { x: Math.cos(arah), z: Math.sin(arah), laju: 8.2, tenagaLompat: 7.4 }, 3);
    if (![k.x, k.y, k.z].every(Number.isFinite)) { nan = true; break; }
    if (k.pijak && Math.abs(k.y - ySebelum) > 0.42) loncatan++;
    ySebelum = k.y;
    if (k.y < M.tinggiMedan(k.x, k.z) - 1e-4) dalam++;
    if (k.pijak && k.y > M.pijakan(d, k.x, k.z, k.y + 0.05, 0.15).y + 0.02) melayang++;
    for (const p of pusat) if (p.n !== 'batu' && p.n !== 'pohon' && Math.hypot(k.x - p.x, k.z - p.z) < p.r && k.y < 2) macet++;
    lx = Math.max(lx, Math.abs(k.x)); lz = Math.max(lz, Math.abs(k.z));
  }
  ok(!nan && !dalam && !melayang && !macet && !loncatan, `4 menit gerak acak dengan ${lompat} lompatan: tenggelam ${dalam}, melayang ${melayang}, masuk benda ${macet}, loncatan ${loncatan}`);
}
{
  const d = dunia();
  const k = M.buatPenjelajah(d, 0, 14);
  jalan(d, k, { x: 0, z: 0 }, 4, 7, 1);
  ok(k.z > layout.gates[0].z + 0.8, `gerbang terkunci menahan pemain (berhenti di z ${k.z.toFixed(2)})`);
  for (const x of [-15, -11, -7.2, -4, 4, 7.2, 11, 15]) {
    const q = M.buatPenjelajah(d, x, 14);
    for (let t = 0; t < 5; t += dt) { if (Math.random() < 0.1) M.mintaLompat(q); M.langkahPenjelajah(d, q, { x: 0, z: -1, laju: 7, tenagaLompat: 7.4 }, 1); }
    if (q.z < layout.gates[0].z) ok(false, `gerbang terkunci bocor di x ${x}`);
  }
  d.pintu[0].buka = 0;
  const p = M.buatPenjelajah(d, 0, 13);
  jalan(d, p, { x: 0, z: 0 }, 2, 7, 2);
  ok(p.z > layout.gates[0].z + 0.4, 'daun pintu yang belum bergeser tetap padat');
  d.pintu[0].buka = 1;
  jalan(d, p, { x: 0, z: 5 }, 2, 7, 2);
  ok(p.z < 6, 'pintu yang sudah terbuka bisa dilewati');
}
{
  const d = dunia();
  const k = M.buatPenjelajah(d, 0, 0);
  const y0 = k.y;
  let puncak = 0, udara = 0, fase = [];
  M.mintaLompat(k);
  for (let n = 0; n < 90; n++) {
    M.langkahPenjelajah(d, k, { x: 0, z: 0, laju: 0, tenagaLompat: 7.1 }, 3);
    puncak = Math.max(puncak, k.y - y0);
    if (!k.pijak) udara++;
    if (fase.at(-1) !== k.fase) fase.push(k.fase);
  }
  ok(fase.join('>') === 'naik>turun>mendarat>pijak', `urutan lompat ${fase.join(' > ')}`);
  ok(puncak > 1.1 && puncak < 1.4 && udara < 48, `tinggi lompat ${puncak.toFixed(2)} m, di udara ${(udara * dt).toFixed(2)} detik`);
}
{
  const d = dunia();
  let geser = 0;
  for (let i = 0; i < 60; i++) {
    const x = Math.sin(i * 5.1) * 12, z = Math.cos(i * 3.7) * 22;
    const k = M.buatPenjelajah(d, x, z);
    jalan(d, k, k, 0.4);
    const a = [k.x, k.z];
    jalan(d, k, { x: k.x, z: k.z }, 2);
    geser = Math.max(geser, Math.hypot(k.x - a[0], k.z - a[1]));
  }
  ok(geser < 0.02, `diam di lereng tidak tergelincir (geser terbesar ${geser.toFixed(3)} m)`);
}
{
  const d = dunia();
  const q = d.peti[1];
  const k = M.buatPenjelajah(d, q.x + 2, q.z);
  const x0 = q.x;
  jalan(d, k, { x: q.x - 6, z: q.z }, 1.6);
  ok(x0 - q.x > 0.8 && k.x > q.x + q.sisi / 2 + 0.3, `peti kayu terdorong ${(x0 - q.x).toFixed(2)} m dan pemain tidak masuk ke dalamnya`);
  M.pulihkanPeti(d);
  ok(q.x === x0, 'peti kembali ke tempat awal saat permainan diulang');
  const n = M.buatPenjelajah(d, q.x, q.z);
  ok(Math.abs(n.y - (q.y + q.sisi)) < 0.01, 'bisa berdiri di atas peti kayu');
  let buruk = 0;
  for (let i = 0; i < 24; i++) {
    M.pulihkanPeti(d);
    const a = (i / 24) * Math.PI * 2;
    const w = M.buatPenjelajah(d, q.x + Math.cos(a) * 2, q.z + Math.sin(a) * 2);
    jalan(d, w, { x: q.x - Math.cos(a) * 14, z: q.z - Math.sin(a) * 14 }, 6);
    for (const p of pusat) if (Math.abs(q.x - p.x) < p.r && Math.abs(q.z - p.z) < p.r) buruk++;
  }
  ok(!buruk, 'peti yang didorong ke segala arah tidak pernah masuk ke benda lain');
}
{
  const ujung = fps => {
    const d = dunia();
    const k = M.buatPenjelajah(d, 0, 24);
    let sisa = 0;
    for (let t = 0; t < 3 - 1e-9; t += 1 / fps) {
      sisa += 1 / fps;
      while (sisa >= dt - 1e-9) { M.langkahPenjelajah(d, k, { x: 0.3, z: -0.95, laju: 7, tenagaLompat: 7 }, 3); sisa -= dt; }
    }
    return k;
  };
  const a = ujung(20), b = ujung(120);
  ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.13, 'jarak tempuh sama pada 20 dan 120 FPS');
}
{
  const d = dunia();
  let masuk = 0, n = 0;
  for (let i = 0; i < 900; i++) {
    const x = Math.sin(i * 3.3) * 13, z = 25 - (i % 90) * 0.53, y = M.pijakan(d, x, z, 1).y, yaw = i * 0.7;
    const a = { x, y: y + 1.45, z }, b = { x: x + Math.sin(yaw) * 11.4, y: y + 6.9, z: z + Math.cos(yaw) * 11.4 };
    const l = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const f = M.jarakKamera(d, a.x, a.y, a.z, b.x, b.y, b.z) / l;
    const p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f };
    M.keluarkanKamera(d, p);
    n++;
    if (p.y < M.tinggiMedan(p.x, p.z) + 0.3) masuk++;
    for (const q of d.benda) if (q.bentuk === 'tabung' && Math.hypot(p.x - q.x, p.z - q.z) < q.r && p.y > q.bawah && p.y < q.atas && Math.hypot(a.x - q.x, a.z - q.z) > q.r + 0.4) masuk++;
  }
  ok(!masuk, `kamera tidak pernah berada di dalam benda atau tanah (${n} posisi)`);
}
{
  const irama = [1, 2.5, 4, 6, 7].map(v => [v, M.iramaLangkah(v)]);
  let selip = 0;
  for (const [v, g] of irama) {
    const a = {}, b = {};
    M.posisiKaki(g.bagianTumpu * 0.3, g, a);
    M.posisiKaki(g.bagianTumpu * 0.3 + g.siklusPerDetik * 0.01, g, b);
    selip = Math.max(selip, Math.abs((b.maju - a.maju) / 0.01 + v));
  }
  ok(selip < 0.05, `kaki tumpu tidak menyeret pada laju 1 sampai 7 m/dtk (selip ${selip.toFixed(3)} m/dtk)`);
  ok(irama.every(([, g]) => g.siklusPerDetik < 4.2), `irama langkah wajar (${irama.map(([v, g]) => `${v}:${g.siklusPerDetik.toFixed(1)}`).join(' ')} siklus/dtk)`);
}
{
  const h = {};
  let salah = 0;
  for (const [dx, dy, dz] of [[0, -0.44, 0], [0.02, -0.4, 0.1], [-0.03, -0.35, -0.2], [0, -0.3, 0.25]]) {
    M.tekukKaki(dx, dy, dz, h);
    const hip = new T.Group(), knee = new T.Group(), ankle = new T.Group();
    hip.add(knee); knee.add(ankle);
    knee.position.y = -M.PAHA; ankle.position.y = -M.BETIS;
    hip.rotation.set(h.pinggulX, 0, h.pinggulZ); knee.rotation.x = h.lutut;
    hip.updateMatrixWorld(true);
    const p = ankle.getWorldPosition(new T.Vector3());
    if (p.distanceTo(new T.Vector3(dx, dy, dz)) > 0.03 || h.lutut < 0) salah++;
  }
  ok(!salah, 'IK kaki menaruh pergelangan kaki tepat di titik pijak');
}
{
  const d = dunia();
  const k = M.buatPenjelajah(d, 0, 25);
  const t0 = performance.now();
  for (let i = 0; i < 6000; i++) M.langkahPenjelajah(d, k, { x: Math.sin(i / 90), z: Math.cos(i / 130), laju: 7, tenagaLompat: 7 }, 3);
  const ms = (performance.now() - t0) / 6000;
  ok(ms < 0.2, `satu langkah fisika ${ms.toFixed(4)} ms`);
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
