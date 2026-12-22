import * as THREE from 'three';
import { aturJembatan, pulihkanPeti, type DuniaFisik, type Penjelajah } from './fisikaPulau';
import { createBayangan, createBushInstanced, createGrassAndFlowers, createPalms, createRocks, createRuinPillar } from './islandAssets';
import {
  ARCA,
  CERMIN,
  JEMBATAN,
  KAWASAN,
  PECAHAN_PETA,
  PELAT,
  PRASASTI,
  RAHASIA,
  SATWA_POS,
  TINGGI_CAHAYA,
  TUAS,
  ULASAN,
  WARGA,
  babPadaZ,
  groundHeightAt,
  type IslandLayout,
} from './islandWorld';
import {
  buatBahan,
  createArca,
  createBatuUlasan,
  createCermin,
  createHartaRahasia,
  createJejakCahaya,
  createLingkungan,
  createPecahan,
  createPelat,
  createSatwa,
  createTanaman,
  createTuas,
  createWarga,
} from './nusantaraAssets';
import {
  SATWA,
  SUDUT_ARAH,
  TANDA_TUAS,
  URUTAN_ARAH,
  arcaTepat,
  jejakCahaya,
  pelatTertekan,
  ulasanUntukBab,
  type KeadaanPetualangan,
} from './petualanganPulau';

export type JenisAksi = 'bicara' | 'tuas' | 'arca' | 'cermin' | 'prasasti' | 'rahasia' | 'amati' | 'ulasan' | 'peti';
export interface Aksi { id: string; jenis: JenisAksi; indeks: number; label: string; }
export type Peristiwa = { jenis: 'pecahan' | 'pelat'; indeks: number } | { jenis: 'basah' };

export interface AdeganPulau {
  grup: THREE.Group[];
  mercusuarNyala: number;
  cariAksi: (px: number, py: number, pz: number, zona: number) => Aksi | null;
  kembalikanPeti: () => void;
  perbarui: (dt: number, t: number, tubuh: Penjelajah, zona: number, main: boolean) => Peristiwa[];
  aturPandang: (z: number, jarak: number, rinci: number) => void;
}

const KECIL = new Set(['pakis', 'keladi', 'rotan']);

export function buatAdegan(scene: THREE.Scene, layout: IslandLayout, dunia: DuniaFisik, batuGeo: THREE.BufferGeometry, k: () => KeadaanPetualangan) {
  const bahan = buatBahan();
  const ling = createLingkungan(bahan);
  const { grup, rinci } = ling;
  grup.forEach(g => scene.add(g));
  const milik = <T extends { z: number }>(isi: T[], bab: number) => isi.filter(b => babPadaZ(b.z) === bab);

  for (let bab = 0; bab < 5; bab++) {
    const tanaman = layout.tanaman.filter(t => t.bab === bab);
    const besar = tanaman.filter(t => !KECIL.has(t.jenis));
    const palem = milik(layout.trees, bab);
    const semak = milik(layout.bushes, bab);
    for (const m of createTanaman(besar, bahan)) grup[bab].add(m);
    for (const m of createTanaman(tanaman.filter(t => KECIL.has(t.jenis)), bahan)) rinci[bab].add(m);
    if (palem.length) grup[bab].add(createPalms(palem, bahan.daun));
    grup[bab].add(createRocks(milik(layout.rocks, bab), batuGeo));
    if (semak.length) {
      const rumpun = createBushInstanced(semak);
      rumpun.castShadow = false;
      rinci[bab].add(rumpun);
      rinci[bab].add(createGrassAndFlowers(semak, bab));
    }
    rinci[bab].add(createBayangan([
      ...besar.map(t => ({ x: t.x, z: t.z, r: (t.jenis === 'pohon' ? 1.9 : 1.2) * t.skala })),
      ...palem.map(t => ({ x: t.x, z: t.z, r: 0.95 * t.scale })),
    ]));
  }
  for (const p of layout.pillars) {
    const pilar = createRuinPillar(p.scale, p.rot);
    pilar.position.set(p.x, groundHeightAt(p.x, p.z), p.z);
    grup[babPadaZ(p.z)].add(pilar);
  }

  const taruh = <T extends THREE.Object3D>(o: T, p: { x: number; z: number }, naik = 0): T => {
    o.position.set(p.x, groundHeightAt(p.x, p.z) + naik, p.z);
    grup[babPadaZ(p.z)].add(o);
    return o;
  };
  const warga = WARGA.map(w => taruh(createWarga(w, bahan), w));
  const pecahan = PECAHAN_PETA.map((p, i) => {
    const g = taruh(createPecahan(), p, 1);
    if (i === 0) g.position.y = 1.35;
    return g;
  });
  const pelat = PELAT.map(p => { const r = createPelat(); taruh(r.mesh, p, 0.05); return r; });
  const tuas = TUAS.map((p, i) => { const r = createTuas(i, bahan); taruh(r.grup, p); return r; });
  const arca = ARCA.map(p => taruh(createArca(bahan), p, 0.54));
  const cermin = CERMIN.map(p => { const c = taruh(createCermin(bahan), p); c.position.y = TINGGI_CAHAYA; return c; });
  const cahaya = createJejakCahaya();
  grup[4].add(cahaya.grup);
  const alasRahasia = [0, 0.5, 2.7];
  const harta = RAHASIA.map((p, i) => { const h = taruh(createHartaRahasia(), p, alasRahasia[i]); if (i === 1) h.position.y = 0.52; return h; });
  const ulasan = ULASAN.map(p => (p ? taruh(createBatuUlasan(bahan), p) : null));
  const satwa = SATWA_POS.map((p, i) => { const s = createSatwa(i, bahan); taruh(s.grup, p, p.terbang || 0); return s; });

  let naikJembatan = k().teka[2] ? 1 : 0;
  aturJembatan(dunia, naikJembatan);
  const aman = { x: layout.spawnPos.x, z: layout.spawnPos.z };
  let jedaAman = 0;
  let pelatLama = [...k().pelat];
  const d = new THREE.Object3D();

  const adegan: AdeganPulau = {
    grup,
    mercusuarNyala: k().teka[4] ? 1 : 0,
    cariAksi: (px, py, pz, zona) => {
      const s = k();
      let terbaik: Aksi | null = null;
      let nilai = Infinity;
      const coba = (jenis: JenisAksi, indeks: number, label: string, p: { x: number; z: number }, batas: number, dahulu = 0) => {
        const j = Math.hypot(p.x - px, p.z - pz);
        if (j > batas || j - dahulu >= nilai) return;
        nilai = j - dahulu;
        terbaik = { id: `${jenis}-${indeks}`, jenis, indeks, label };
      };
      WARGA.forEach((w, i) => coba('bicara', i, `Bicara dengan ${w.nama}`, w, 2.3));
      if (!s.teka[2]) TUAS.forEach((p, i) => { if (!s.tarikan.includes(i)) coba('tuas', i, `Tarik tuas ${TANDA_TUAS[i]}`, p, 1.6, 0.4); });
      PRASASTI.forEach((p, i) => coba('prasasti', i, 'Baca prasasti', p, 1.9));
      if (!s.teka[3]) ARCA.forEach((p, i) => coba('arca', i, 'Putar arca', p, 2.1, 0.9));
      if (!s.teka[4]) CERMIN.forEach((p, i) => coba('cermin', i, 'Putar cermin', p, 1.9, 0.3));
      RAHASIA.forEach((p, i) => { if (!s.rahasia[i] && Math.abs(harta[i].position.y - py) < 1.2) coba('rahasia', i, 'Ambil temuan', p, 1.7, 0.6); });
      ULASAN.forEach((p, i) => { if (p && i < zona && ulasanUntukBab(s, i)) coba('ulasan', i, 'Baca Batu Ulasan', p, 2.2, 0.2); });
      SATWA_POS.forEach((p, i) => { if (!s.satwa[i]) coba('amati', i, `Amati ${SATWA[i].nama}`, p, p.terbang ? 5.4 : 3.1, p.terbang ? -2 : 0); });
      if (!terbaik && !s.teka[1]) {
        for (const q of dunia.peti.slice(1)) {
          if (Math.hypot(q.x - q.awal.x, q.z - q.awal.z) > 0.6) coba('peti', 0, 'Kembalikan peti', q, 1.9);
        }
      }
      return terbaik;
    },
    kembalikanPeti: () => pulihkanPeti(dunia, [1, 2]),
    perbarui: (dt, t, tubuh, zona, main) => {
      const s = k();
      const hasil: Peristiwa[] = [];
      const { x: px, y: py, z: pz } = tubuh;
      bahan.fokus.value.set(px, py + 1.1, pz);
      bahan.waktu.value = t;

      warga.forEach((m, i) => {
        m.position.y = groundHeightAt(WARGA[i].x, WARGA[i].z) + Math.abs(Math.sin(t * 1.5 + i)) * 0.025;
        const dx = px - WARGA[i].x, dz = pz - WARGA[i].z;
        const tuju = Math.hypot(dx, dz) < 7 ? Math.atan2(dx, dz) : 0;
        let beda = tuju - m.rotation.y;
        while (beda > Math.PI) beda -= Math.PI * 2;
        while (beda < -Math.PI) beda += Math.PI * 2;
        m.rotation.y += beda * (1 - Math.exp(-5 * dt));
      });

      pecahan.forEach((g, i) => {
        g.visible = !s.pecahan[i];
        if (!g.visible) return;
        g.children[0].rotation.y = t * 1.4 + i;
        g.children[0].position.y = Math.sin(t * 2 + i) * 0.12;
        if (main && Math.hypot(px - g.position.x, pz - g.position.z) < 1.15) hasil.push({ jenis: 'pecahan', indeks: i });
      });

      if (main && !s.teka[1]) {
        const kini = pelatTertekan(dunia.peti.slice(1));
        kini.forEach((v, i) => { if (v !== pelatLama[i]) hasil.push({ jenis: 'pelat', indeks: v ? i : -1 }); });
        pelatLama = kini;
        s.pelat = kini;
      }
      pelat.forEach((p, i) => {
        const nyala = s.pelat[i];
        p.bahan.color.set(nyala ? '#34d399' : '#f0b649');
        p.bahan.emissive.set(nyala ? '#059669' : '#b45309');
        p.bahan.emissiveIntensity = nyala ? 0.6 : 0.25 + Math.sin(t * 3 + i) * 0.12;
        p.mesh.position.y = THREE.MathUtils.damp(p.mesh.position.y, groundHeightAt(PELAT[i].x, PELAT[i].z) + (nyala ? 0 : 0.06), 10, dt);
      });

      tuas.forEach((r, i) => {
        r.tangkai.rotation.x = THREE.MathUtils.damp(r.tangkai.rotation.x, s.tarikan.includes(i) || s.teka[2] ? 0.95 : -0.55, 8, dt);
      });
      naikJembatan = THREE.MathUtils.damp(naikJembatan, s.teka[2] ? 1 : 0, 1.6, dt);
      if (s.teka[2] && naikJembatan > 0.995) naikJembatan = 1;
      aturJembatan(dunia, naikJembatan);
      ling.jembatan.position.y = JEMBATAN.atas - (1 - naikJembatan) * JEMBATAN.turun;

      arca.forEach((m, i) => {
        const tuju = SUDUT_ARAH[URUTAN_ARAH[s.arca[i]]];
        let beda = tuju - m.rotation.y;
        while (beda > Math.PI) beda -= Math.PI * 2;
        while (beda < -Math.PI) beda += Math.PI * 2;
        m.rotation.y += beda * (1 - Math.exp(-7 * dt));
        m.position.y = groundHeightAt(ARCA[i].x, ARCA[i].z) + 0.54 + (arcaTepat(s, i) && s.teka[3] ? Math.sin(t * 2 + i) * 0.03 : 0);
      });

      cermin.forEach((c, i) => {
        const tuju = Math.PI / 2 - (s.cermin[i] % 4) * (Math.PI / 4);
        let beda = tuju - c.rotation.y;
        while (beda > Math.PI / 2) beda -= Math.PI;
        while (beda < -Math.PI / 2) beda += Math.PI;
        c.rotation.y += beda * (1 - Math.exp(-9 * dt));
      });
      if (grup[4].visible) {
        const j = jejakCahaya(s.cermin, layout.lighthousePos);
        cahaya.atur(j.titik, j.sampai, t);
      }
      adegan.mercusuarNyala = THREE.MathUtils.damp(adegan.mercusuarNyala, s.teka[4] ? 1 : 0, 2, dt);

      harta.forEach((h, i) => { h.visible = !s.rahasia[i]; h.rotation.y = t * 0.8; });
      ulasan.forEach((u, i) => { if (u) u.visible = i < zona && ulasanUntukBab(s, i) !== null; });
      satwa.forEach((r, i) => { if (grup[babPadaZ(SATWA_POS[i].z)].visible) r.gerak(t); });

      if (grup[2].visible) {
        ling.airTerjun.tekstur.offset.y = (t * 0.75) % 1;
        for (let i = 0; i < 12; i++) {
          const f = (t * 1.3 + i * 0.37) % 1;
          d.position.set(-f * 0.9 + (i % 3) * 0.12, Math.sin(f * Math.PI) * 0.35, (i / 11 - 0.5) * 3.5);
          d.scale.setScalar((0.5 + (i % 4) * 0.22) * (1 - f * 0.6));
          d.updateMatrix();
          ling.airTerjun.buih.setMatrixAt(i, d.matrix);
        }
        ling.airTerjun.buih.instanceMatrix.needsUpdate = true;
      }

      jedaAman -= dt;
      if (tubuh.pijak && py > -0.02 && jedaAman <= 0 && !(Math.abs(px - JEMBATAN.x) < 1.8 && Math.abs(pz - JEMBATAN.z) < 5)) {
        aman.x = px;
        aman.z = pz;
        jedaAman = 0.35;
      }
      if (py < -0.72 && Math.abs(pz - JEMBATAN.z) < 7) {
        tubuh.x = aman.x;
        tubuh.z = aman.z;
        tubuh.y = groundHeightAt(aman.x, aman.z) + 0.3;
        tubuh.vx = tubuh.vy = tubuh.vz = 0;
        tubuh.pijak = false;
        tubuh.fase = 'turun';
        hasil.push({ jenis: 'basah' });
      }
      return hasil;
    },
    aturPandang: (z, jarak, dekat) => {
      KAWASAN.forEach((b, i) => {
        const j = Math.max(0, z - b.awal, b.akhir - z);
        grup[i].visible = j < jarak;
        rinci[i].visible = j < dekat;
      });
    },
  };
  return adegan;
}
