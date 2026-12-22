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
writeFileSync(entry, ['engine3d/fisikaPulau', 'engine3d/gaitPulau', 'engine3d/islandWorld', 'engine3d/petualanganPulau', 'contentAdapter'].map(f => `export * from '${root}/${f}';`).join('\n')
  + `\nexport { geometriBatu, petaTinggiBatu, createExplorerModel } from '${root}/engine3d/islandAssets';\nexport * as THREE from 'three';\n`);
const out = join(dir, 'out.mjs');
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), createLinearGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
await build({ entryPoints: [entry], bundle: true, outfile: out, format: 'esm', platform: 'node', logLevel: 'error', absWorkingDir: process.cwd(), nodePaths: [process.cwd() + '/node_modules'] });
const M = await import(out);
const T = M.THREE;

const misi = n => Array.from({ length: n }, (_, i) => ({ id: `m${n}${i}` }));
const zona = M.buildIslandZones(misi(12));
const layout = M.buildIslandLayout(zona);
const geo = M.geometriBatu();
const peta = M.petaTinggiBatu(geo);
const dunia = () => M.buatDunia(layout, peta);
const dt = M.LANGKAH_FISIKA;
const jalan = (d, k, tuju, detik, laju = 7, zonaBuka = 5, tiap) => {
  for (let t = 0; t < detik; t += dt) {
    const dx = tuju.x - k.x, dz = tuju.z - k.z, l = Math.hypot(dx, dz);
    M.langkahPenjelajah(d, k, { x: l > 0.05 ? dx / l : 0, z: l > 0.05 ? dz / l : 0, laju, tenagaLompat: 7.1 }, zonaBuka);
    tiap?.(k, t);
  }
};

{
  const g = new T.PlaneGeometry(M.LEBAR_MEDAN, M.PANJANG_MEDAN, M.SEGMEN_X, M.SEGMEN_Z);
  g.rotateX(-Math.PI / 2);
  for (let i = 0; i < g.attributes.position.count; i++) g.attributes.position.setY(i, M.groundHeightAt(g.attributes.position.getX(i), g.attributes.position.getZ(i)));
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster();
  let maks = 0;
  for (let i = 0; i < 150; i++) {
    const x = Math.sin(i * 12.9) * 14, z = Math.cos(i * 7.3) * 62;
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
  ok(n > 150 && maks < 0.06 * b.skala, `tinggi pijakan batu mengikuti mesh batu (selisih terbesar ${(maks * 100).toFixed(1)} cm pada batu berskala ${b.skala.toFixed(2)})`);
}

const pusat = [
  ...layout.trees.map(t => ({ n: 'pohon', x: t.x, z: t.z, r: 0.2 * t.scale })),
  ...layout.rocks.map(t => ({ n: 'batu', x: t.x, z: t.z, r: 0.55 * t.scale })),
  ...layout.pillars.map(t => ({ n: 'pilar', x: t.x, z: t.z, r: 0.45 * t.scale })),
  ...layout.checkpoints.map(t => ({ n: 'pos misi', x: t.x, z: t.z, r: 0.4 })),
  { n: 'mercusuar', ...layout.lighthousePos, r: 1.95 },
  { n: 'peti harta', ...layout.chestPos, r: 0.5 },
  { n: 'sumur', ...M.SUMUR, r: 0.8 },
  { n: 'beringin', ...M.BERINGIN, r: 1.2 },
  ...M.ARCA.map(t => ({ n: 'arca', x: t.x, z: t.z, r: 0.5 })),
  ...M.CERMIN.map(t => ({ n: 'cermin', x: t.x, z: t.z, r: 0.3 })),
  ...M.TUAS.map(t => ({ n: 'tuas', x: t.x, z: t.z, r: 0.25 })),
  ...M.WARGA.map(t => ({ n: 'warga', x: t.x, z: t.z, r: 0.3 })),
  ...M.PRASASTI.map(t => ({ n: 'prasasti', x: t.x, z: t.z, r: 0.2 })),
  ...M.STALAGMIT.map(t => ({ n: 'stalagmit', x: t.x, z: t.z, r: 0.2 })),
  ...layout.tanaman.filter(t => ['pohon', 'bambu', 'kamboja', 'mangrove', 'pisang'].includes(t.jenis)).map(t => ({ n: t.jenis, x: t.x, z: t.z, r: t.jenis === 'bambu' ? 0.35 * t.skala : 0.12 * t.skala })),
];
{
  const tembus = [];
  for (const p of pusat) for (let a = 0; a < 16; a++) {
    const d = dunia();
    const s = (a / 16) * Math.PI * 2;
    const mulai = { x: p.x + Math.cos(s) * 4, z: p.z + Math.sin(s) * 4 };
    if (Math.abs(mulai.x) > Math.min(M.ISLAND_PLAY_HALF_X, M.islandHalfWidthAtZ(mulai.z) - 0.6)) continue;
    const k = M.buatPenjelajah(d, mulai.x, mulai.z);
    let min = 9;
    jalan(d, k, { x: p.x - Math.cos(s) * 4, z: p.z - Math.sin(s) * 4 }, 1.6, 8.2, 5, q => { if (p.n !== 'batu' || q.y < M.tinggiBatu(d.benda.find(b => b.bentuk === 'batu' && b.x === p.x && b.z === p.z), q.x, q.z) - 0.05) min = Math.min(min, Math.hypot(q.x - p.x, q.z - p.z)); });
    if (min < p.r + 0.3) tembus.push(`${p.n}@${p.x},${p.z.toFixed(1)}:${min.toFixed(2)}`);
  }
  ok(!tembus.length, `tidak ada yang tembus dari 16 arah pada ${pusat.length} benda ${tembus.slice(0, 4).join(' ')}`);
}
{
  const d = dunia();
  let acak = 11;
  const rng = () => { acak = (acak * 16807) % 2147483647; return acak / 2147483647; };
  const awal = M.KAWASAN.map(b => b.mulai);
  const k = M.buatPenjelajah(d, awal[0].x, awal[0].z);
  let arah = 0, lompat = 0, dalam = 0, melayang = 0, macet = 0, lx = 0, lz = 0, nan = false, loncatan = 0, ySebelum = k.y;
  for (let n = 0; n < 60 * 240; n++) {
    if (n % 40 === 0) arah = rng() * Math.PI * 2;
    if (n % 1200 === 0) { const b = awal[(n / 1200) % 5]; Object.assign(k, M.buatPenjelajah(d, b.x, b.z)); ySebelum = k.y; }
    if (rng() < 0.01) { M.mintaLompat(k); lompat++; }
    M.langkahPenjelajah(d, k, { x: Math.cos(arah), z: Math.sin(arah), laju: 8.2, tenagaLompat: 7.4 }, 5);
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
  const k = M.buatPenjelajah(d, 0, 42);
  jalan(d, k, { x: 0, z: 28 }, 4, 7, 1);
  ok(k.z > layout.gates[0].z + 0.8, `gerbang terkunci menahan pemain (berhenti di z ${k.z.toFixed(2)})`);
  for (const x of [-15, -11, -7.2, -4, 4, 7.2, 11, 15]) {
    const q = M.buatPenjelajah(d, x, 42);
    for (let t = 0; t < 5; t += dt) { if (Math.random() < 0.1) M.mintaLompat(q); M.langkahPenjelajah(d, q, { x: 0, z: -1, laju: 7, tenagaLompat: 7.4 }, 1); }
    if (q.z < layout.gates[0].z) ok(false, `gerbang terkunci bocor di x ${x}`);
  }
  d.pintu[0].buka = 0;
  const p = M.buatPenjelajah(d, 0, 41);
  jalan(d, p, { x: 0, z: 28 }, 2, 7, 2);
  ok(p.z > layout.gates[0].z + 0.4, 'daun pintu yang belum bergeser tetap padat');
  d.pintu[0].buka = 1;
  jalan(d, p, { x: 0, z: 33 }, 2, 7, 2);
  ok(p.z < 34.5, 'pintu yang sudah terbuka bisa dilewati');
}
{
  const d = dunia();
  const k = M.buatPenjelajah(d, 0, 61);
  const y0 = k.y;
  let puncak = 0, udara = 0, fase = [];
  M.mintaLompat(k);
  for (let n = 0; n < 90; n++) {
    M.langkahPenjelajah(d, k, { x: 0, z: 0, laju: 0, tenagaLompat: 7.1 }, 5);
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
    const x = Math.sin(i * 5.1) * 12, z = Math.cos(i * 3.7) * 58;
    if (M.jarakSungai(x, z) < 4) continue;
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
  jalan(d, k, { x: q.x - 3, z: q.z }, 1);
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
    const k = M.buatPenjelajah(d, 0, 60);
    let sisa = 0;
    for (let t = 0; t < 3 - 1e-9; t += 1 / fps) {
      sisa += 1 / fps;
      while (sisa >= dt - 1e-9) { M.langkahPenjelajah(d, k, { x: 0.3, z: -0.95, laju: 7, tenagaLompat: 7 }, 5); sisa -= dt; }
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
    const x = Math.sin(i * 3.3) * 13, z = 61 - (i % 90) * 1.33, y = M.pijakan(d, x, z, 1).y, yaw = i * 0.7;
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
  const k = M.buatPenjelajah(d, 0, 58);
  const t0 = performance.now();
  for (let i = 0; i < 6000; i++) M.langkahPenjelajah(d, k, { x: Math.sin(i / 90), z: Math.cos(i / 130), laju: 7, tenagaLompat: 7 }, 5);
  const ms = (performance.now() - t0) / 6000;
  ok(ms < 0.2, `satu langkah fisika ${ms.toFixed(4)} ms`);
}

{
  let buruk = [];
  for (let n = 0; n <= 20; n++) {
    const z = M.buildIslandZones(misi(n));
    const l = M.buildIslandLayout(z);
    if (z.length !== 5 || l.checkpoints.length !== n || l.gates.length !== 4) buruk.push(`${n}:susunan`);
    const d = M.buatDunia(l, peta);
    if (d.peti.length !== 3) buruk.push(`${n}:peti hilang`);
    l.checkpoints.forEach((c, i) => {
      if (M.babPadaZ(c.z) !== c.zoneIndex) buruk.push(`${n}:bab ${c.mission.id}`);
      const dekat = [...M.WARGA, ...M.TUAS, ...M.ARCA, ...M.CERMIN, ...M.PRASASTI, ...M.PELAT, ...M.ULASAN.filter(Boolean), M.SUMUR, M.LAMPU, ...M.STALAGMIT, ...d.peti, ...l.checkpoints.slice(0, i)].find(p => Math.hypot(p.x - c.x, p.z - c.z) < 1.9);
      if (dekat) buruk.push(`${n}:${c.x},${c.z} berhimpit ${dekat.x},${dekat.z}`);
      if (M.jarakSungai(c.x, c.z) < 3.6) buruk.push(`${n}:${c.x},${c.z} di sungai`);
    });
  }
  buruk = [...new Set(buruk.map(b => b.split(':')[1]))];
  ok(!buruk.length, `0 sampai 20 misi selalu tersusun dalam lima bab tanpa berhimpit ${buruk.slice(0, 5).join(' | ')}`);
}
const capai = (d, mulai, tujuan, zonaBuka, z0, z1, radius = 1.7) => {
  const g = 0.5, kunci = (x, z) => `${Math.round(x / g)},${Math.round(z / g)}`;
  const lihat = new Set([kunci(mulai.x, mulai.z)]);
  const antre = [mulai];
  const sisa = new Set(tujuan);
  while (antre.length && sisa.size) {
    const p = antre.shift();
    for (const t of sisa) if (Math.hypot(t.x - p.x, t.z - p.z) < (t.radius || radius)) sisa.delete(t);
    for (const [ax, az] of [[g, 0], [-g, 0], [0, g], [0, -g]]) {
      const x = p.x + ax, z = p.z + az;
      if (z > z0 || z < z1 || lihat.has(kunci(x, z))) continue;
      const k = M.buatPenjelajah(d, p.x, p.z);
      k.y = p.y ?? k.y;
      for (let t = 0; t < 0.34; t += dt) {
        const dx = x - k.x, dz = z - k.z, l = Math.hypot(dx, dz);
        M.langkahPenjelajah(d, k, { x: l > 0.05 ? dx / l : 0, z: l > 0.05 ? dz / l : 0, laju: 4, tenagaLompat: 7 }, zonaBuka);
      }
      if (Math.hypot(k.x - x, k.z - z) > 0.2 || k.y < -0.72) continue;
      lihat.add(kunci(x, z));
      antre.push({ x, z, y: k.y });
    }
  }
  return [...sisa];
};
{
  const l = M.buildIslandLayout(M.buildIslandZones(misi(20)));
  const d = M.buatDunia(l, peta);
  M.aturJembatan(d, 1);
  d.pintu.forEach(p => { p.buka = 1; });
  M.KAWASAN.forEach((b, i) => {
    const dalam = p => M.babPadaZ(p.z) === i;
    const tujuan = [
      ...l.checkpoints.filter(dalam), ...M.WARGA.filter(dalam), ...M.TUAS.filter(dalam), ...M.ARCA.filter(dalam), ...M.CERMIN.filter(dalam), ...M.PRASASTI.filter(dalam),
      ...M.ULASAN.filter(p => p && dalam(p)), ...M.RAHASIA.filter(dalam), ...M.SATWA_POS.filter(dalam).map(p => ({ ...p, radius: 3 })), ...M.PELAT.filter(dalam), ...(i ? [] : M.PECAHAN_PETA.map(p => ({ ...p, radius: 1.1 }))),
      ...(i === 4 ? [{ ...l.chestPos, radius: 2.6 }] : [{ x: 0, z: M.Z_GERBANG[i] - 1.5, radius: 1 }]),
    ];
    const gagal = capai(d, b.mulai, tujuan, 5, i ? M.Z_GERBANG[i - 1] - 0.6 : 70, i < 4 ? M.Z_GERBANG[i] - 3 : -62);
    ok(!gagal.length, `bab ${i + 1}: ${tujuan.length} tujuan terjangkau jalan kaki tanpa melompat ${gagal.map(t => `${t.x},${t.z}`).join(' | ')}`);
  });
  M.aturJembatan(d, 0);
  const seberang = { x: 0, z: -1.2, radius: 1 };
  ok(capai(d, M.KAWASAN[2].mulai, [seberang], 5, 13, -4).length === 1, 'sungai tidak bisa diseberangi sebelum jembatan naik');
  let lolos = 0, coba = 0;
  const selatan = M.KAWASAN[2].awal - 0.9;
  for (let i = 0; i < 1500; i++) {
    const ceruk = i % 3 === 0;
    const x = ceruk ? 13.6 : -17 + ((i * 0.618) % 1) * 34;
    const z = ceruk ? 5 + ((i * 0.377) % 1) * 4.5 : 9.2 + ((i * 0.377) % 1) * (selatan - 9.2);
    const k = M.buatPenjelajah(d, x, z);
    const tuju = { x: x + (((i * 0.733) % 1) - 0.5) * 12, z: -1 };
    const saat = ((i * 0.917) % 1) * 1.1;
    let lompat = false;
    coba++;
    for (let t = 0; t < 3.2 && k.y > -0.72; t += dt) {
      if (!lompat && t > saat) { M.mintaLompat(k); lompat = true; }
      const dx = tuju.x - k.x, dz = tuju.z - k.z, l = Math.hypot(dx, dz) || 1;
      M.langkahPenjelajah(d, k, { x: dx / l, z: dz / l, laju: 7, tenagaLompat: 7.4 }, 5);
    }
    if (k.y > -0.72 && k.z < 5 - 2.6 && !(k.x > 12.5 && k.z > 1)) lolos++;
  }
  ok(!lolos, `${coba} percobaan melompati sungai dari tepian dan ceruk air terjun tetap tercebur (lolos ${lolos})`);
}
{
  const d = dunia();
  const dorong = (q, titik) => {
    for (const t of titik) {
      const sx = Math.sign(t.x - q.x) * (Math.abs(t.x - q.x) > 0.3 ? 1 : 0), sz = sx ? 0 : Math.sign(t.z - q.z);
      const k = M.buatPenjelajah(d, q.x - sx * 1.3, q.z - sz * 1.3);
      for (let w = 0; w < 9; w += dt) {
        if (sx ? (t.x - q.x) * sx < 0.1 : (t.z - q.z) * sz < 0.1) break;
        M.langkahPenjelajah(d, k, { x: sx || (q.x - k.x) * 2, z: sz || (q.z - k.z) * 2, laju: 5, tenagaLompat: 7 }, 5);
      }
      jalan(d, k, k, 0.6);
    }
  };
  dorong(d.peti[1], [{ x: -4, z: 21.4 }]);
  ok(M.pelatTertekan(d.peti.slice(1)).filter(Boolean).length === 1, `peti pertama bisa didorong lurus ke batu pijak (${d.peti[1].x.toFixed(1)}, ${d.peti[1].z.toFixed(1)})`);
  dorong(d.peti[2], [{ x: 9.2, z: 29 }, { x: 9.2, z: 21.4 }]);
  ok(M.pelatTertekan(d.peti.slice(1)).every(Boolean), `peti kedua bisa dibelokkan ke batu pijak (${d.peti[2].x.toFixed(1)}, ${d.peti[2].z.toFixed(1)})`);
}
{
  let gagal = 0;
  for (let b = 0; b < 72; b++) {
    const k = M.keadaanAwal(`game-${b}`);
    const kunci = M.kunciTuas(k.benih);
    if (M.tarikTuas(k, kunci[1]) !== 'salah' || k.tarikan.length) gagal++;
    const hasil = kunci.map(t => M.tarikTuas(k, t));
    if (hasil.join() !== 'maju,maju,terbuka') gagal++;
    if (new Set(kunci).size !== 3) gagal++;
    const arah = M.kunciArca(k.benih);
    if (new Set(arah).size !== 3 || [0, 1, 2].some(i => M.arcaTepat(k, i))) gagal++;
    let benar = false;
    arah.forEach((a, i) => { for (let n = 0; n < 4 && !M.arcaTepat(k, i); n++) benar = M.putarArca(k, i); });
    if (!benar) gagal++;
    const teks = M.isiPrasasti(k, 0)[1];
    const urut = kunci.map(t => teks.indexOf(M.TANDA_TUAS[t]));
    if (!(urut[0] >= 0 && urut[0] < urut[1] && urut[1] < urut[2])) gagal++;
  }
  ok(!gagal, 'tuas dan arca bisa diselesaikan dari petunjuk prasasti pada 72 permainan berbeda');
  const tujuan = layout.lighthousePos;
  const solusi = [];
  for (let n = 0; n < 64; n++) { const c = [n & 3, (n >> 2) & 3, n >> 4]; if (M.jejakCahaya(c, tujuan).sampai) solusi.push(c.join()); }
  ok(solusi.length === 1 && solusi[0] === '1,3,3' && !M.jejakCahaya([0, 2, 0], tujuan).sampai, `cermin punya tepat satu jawaban (${solusi.join(' | ')})`);
}
{
  const z = M.buildIslandZones(misi(10));
  const semua = Object.fromEntries(misi(10).map(m => [m.id, true]));
  const satu = Object.fromEntries(z[0].missions.map(m => [m.id, true]));
  ok(M.babTerbuka(z, {}, [true, true, true, true, true]) === 1 && M.babTerbuka(z, semua, [false, true, true, true, true]) === 1 && M.babTerbuka(z, satu, [true, false, false, false, false]) === 2 && M.babTerbuka(z, semua, [true, true, true, true, false]) === 5, 'gerbang terbuka hanya bila misi dan teka-teki bab itu selesai');
  const pulih = M.pulihkanTeka(z, { ...satu, [z[1].missions[0].id]: true, [z[2].missions[0].id]: true }, []);
  ok(pulih.join() === 'true,true,false,false,false', 'melanjutkan permainan memulihkan teka-teki yang pasti sudah dilewati');
  const kotor = M.bersihkanKoleksi({ xp: '1e9', lencana: ['peta', '<img>', 'peta'], satwa: [true, 'ya', 1], rahasia: 'x', sesi: { game: 5 } });
  ok(kotor.xp === 999999 && kotor.lencana.join() === 'peta' && kotor.satwa.join() === 'true,false,false,false,false' && kotor.sesi === null && M.bersihkanKoleksi(null).xp === 0, 'koleksi tersimpan yang rusak dibersihkan');
  const k = M.keadaanAwal('uji');
  M.catatKeliru(k, 'a', 50); M.catatKeliru(k, 'a', 50); M.catatKeliru(k, 'b', -20);
  ok(k.ulasan.length === 2 && M.ulasanUntukBab(k, 1) === 'a' && M.ulasanUntukBab(k, 0) === null && k.ulasan[1].bab === 3, 'soal yang keliru muncul lagi di bab berikutnya, sekali saja');
  ok([2, 3, 4, 5].every(n => [1, 9, 77].every(b => [...M.acakPilihan(n, b)].sort().join() === Array.from({ length: n }, (_, i) => i).join())), 'pengacakan pilihan ulasan tidak menghilangkan pilihan');
}

console.log(`\n${pass} lulus, ${fail} gagal`);
process.exit(fail ? 1 : 0);
