import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RUMAH_BENTUK, titikRumah } from './fisikaPulau';
import {
  AKAR_BERINGIN,
  ARCA,
  BERINGIN,
  CANDI,
  CERMIN,
  DINDING_CERUK,
  GUA,
  JEMBATAN,
  LAMPU,
  PRASASTI,
  RUMAH,
  STALAGMIT,
  STUPA,
  SUMUR,
  TEBING,
  TINGGI_CAHAYA,
  TUAS,
  UNDAK_TEBING,
  WATER_LEVEL,
  groundHeightAt,
  type JenisTanaman,
  type Tanaman,
} from './islandWorld';
import { TANDA_TUAS } from './petualanganPulau';

type V3 = [number, number, number];
interface Pose { p?: V3; r?: V3; s?: V3 | number; gelap?: number; urai?: number; }

function acak(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();

export class Rakitan {
  private bagian: THREE.BufferGeometry[] = [];

  tambah(asal: THREE.BufferGeometry, warna: string, pose: Pose = {}): this {
    const geo = asal.index ? asal.toNonIndexed() : asal.clone();
    asal.dispose();
    for (const nama of Object.keys(geo.attributes)) if (nama !== 'position' && nama !== 'normal' && nama !== 'color') geo.deleteAttribute(nama);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox as THREE.Box3;
    const n = geo.attributes.position.count;
    const c = new THREE.Color(warna);
    const isi = new Float32Array(n * 3);
    const gelap = pose.gelap ?? 0.78;
    for (let i = 0; i < n; i++) {
      const t = (geo.attributes.position.getY(i) - min.y) / Math.max(1e-4, max.y - min.y);
      const k = gelap + (1 - gelap) * t + (pose.urai ? (acak(Math.floor(i / 3) + n) - 0.5) * pose.urai : 0);
      isi[i * 3] = c.r * k;
      isi[i * 3 + 1] = c.g * k;
      isi[i * 3 + 2] = c.b * k;
    }
    if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(isi, 3));
    const s = pose.s ?? 1;
    _m.compose(
      new THREE.Vector3(...(pose.p || [0, 0, 0])),
      _q.setFromEuler(_e.set(...(pose.r || [0, 0, 0]))),
      typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s),
    );
    geo.applyMatrix4(_m);
    this.bagian.push(geo);
    return this;
  }

  gabung(lain: THREE.BufferGeometry, x: number, y: number, z: number, rot = 0): this {
    this.bagian.push(lain.clone().rotateY(rot).translate(x, y, z));
    return this;
  }

  jadi(): THREE.BufferGeometry {
    const hasil = mergeGeometries(this.bagian);
    this.bagian.forEach(b => b.dispose());
    this.bagian = [];
    return hasil;
  }
}

export interface BahanPulau {
  padat: THREE.MeshStandardMaterial;
  daun: THREE.MeshStandardMaterial;
  fokus: { value: THREE.Vector3 };
  waktu: { value: number };
}

export function buatBahan(): BahanPulau {
  const fokus = { value: new THREE.Vector3() };
  const waktu = { value: 0 };
  const padat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.02 });
  const daun = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0, side: THREE.DoubleSide });
  daun.onBeforeCompile = shader => {
    shader.uniforms.uFokus = fokus;
    shader.uniforms.uWaktu = waktu;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uWaktu;\nvarying vec3 vDunia;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float fasa = 0.0;
        #ifdef USE_INSTANCING
          fasa = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
        #endif
        float lentur = max(0.0, position.y - 0.4) * 0.012;
        transformed.x += sin(uWaktu * 1.25 + fasa + position.y * 0.5) * lentur;
        transformed.z += cos(uWaktu * 0.95 + fasa) * lentur * 0.7;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 titikDunia = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          titikDunia = instanceMatrix * titikDunia;
        #endif
        vDunia = (modelMatrix * titikDunia).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uFokus;\nvarying vec3 vDunia;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec3 garis = uFokus - cameraPosition;
        float sejauh = dot(vDunia - cameraPosition, garis) / max(0.01, dot(garis, garis));
        if (sejauh < 0.92) {
          float s01 = clamp(sejauh, 0.0, 1.0);
          float jarak = distance(vDunia, cameraPosition + garis * s01);
          float jari = mix(3.1, 1.3, s01);
          float tampak = smoothstep(jari * 0.55, jari, jarak);
          float bintik = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          if (tampak < 0.999 && tampak <= bintik) discard;
        }`);
  };
  daun.customProgramCacheKey = () => 'daun-pulau';
  return { padat, daun, fokus, waktu };
}

function gumpal(r: number, benih: number, rinci = 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(r, rinci);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + Math.sin(x * 2.3 + benih) * 0.09 + Math.cos(z * 2.7 + y * 1.9 + benih) * 0.1;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

function helaiDaun(panjang: number, lebar: number, turun: number, ruas = 4): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(1, 1, 2, ruas);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const t = p.getY(i) + 0.5;
    const w = lebar * Math.sin(Math.PI * (0.08 + 0.92 * t) * 0.98) * 0.5;
    p.setXYZ(i, u * w, Math.sin(t * 1.5) * panjang * 0.4 - t * t * turun - Math.abs(u) * w * 0.35, t * panjang);
  }
  geo.computeVertexNormals();
  return geo;
}

function batang(dari: V3, ke: V3, r0: number, r1: number, sisi = 7): { geo: THREE.BufferGeometry; pose: Pose } {
  const a = new THREE.Vector3(...dari);
  const b = new THREE.Vector3(...ke);
  const arah = b.clone().sub(a);
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), arah.clone().normalize()));
  const tengah = a.add(b).multiplyScalar(0.5);
  return { geo: new THREE.CylinderGeometry(r1, r0, arah.length(), sisi, 1), pose: { p: [tengah.x, tengah.y, tengah.z], r: [e.x, e.y, e.z] } };
}

function kayu(r: Rakitan, dari: V3, ke: V3, r0: number, r1: number, warna: string, sisi = 7): void {
  const b = batang(dari, ke, r0, r1, sisi);
  r.tambah(b.geo, warna, b.pose);
}

function geometriTanaman(jenis: JenisTanaman): THREE.BufferGeometry {
  const r = new Rakitan();
  if (jenis === 'pohon') {
    kayu(r, [0, -0.3, 0], [0.12, 5.6, 0.05], 0.42, 0.22, '#8a6242', 9);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.3;
      kayu(r, [Math.cos(a) * 0.62, -0.25, Math.sin(a) * 0.62], [Math.cos(a) * 0.18, 1.35, Math.sin(a) * 0.18], 0.17, 0.05, '#7a5538', 5);
    }
    kayu(r, [0.1, 4.2, 0], [1.3, 5.6, 0.3], 0.12, 0.07, '#8a6242', 5);
    kayu(r, [0.05, 4, 0], [-1.1, 5.5, -0.5], 0.12, 0.07, '#8a6242', 5);
    const tajuk: [number, number, number, number, string][] = [
      [0.1, 6.5, 0, 1.75, '#3f9d4c'], [1.45, 5.95, 0.4, 1.3, '#58b657'], [-1.3, 5.9, -0.5, 1.35, '#2f8a47'],
      [0.2, 5.9, -1.4, 1.2, '#4aa650'], [-0.3, 6, 1.35, 1.2, '#6cc25d'],
    ];
    tajuk.forEach(([x, y, z, j, w], i) => r.tambah(gumpal(j, i * 1.7), w, { p: [x, y, z], s: [1, 0.72, 1], gelap: 0.62 }));
  } else if (jenis === 'bambu') {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const j = 0.14 + (i % 4) * 0.17;
      const x = Math.cos(a) * j, z = Math.sin(a) * j;
      const t = 4.6 + acak(i + 3) * 1.6;
      const cx = x + Math.cos(a) * 0.5 * (j + 0.35), cz = z + Math.sin(a) * 0.5 * (j + 0.35);
      const w = ['#7fb24a', '#95bd4f', '#6a9f45'][i % 3];
      kayu(r, [x, -0.2, z], [(x + cx) / 2, t * 0.55, (z + cz) / 2], 0.075, 0.07, w, 6);
      kayu(r, [(x + cx) / 2, t * 0.55, (z + cz) / 2], [cx, t, cz], 0.07, 0.035, w, 6);
      for (let n = 1; n < 5; n++) {
        const f = n / 5;
        r.tambah(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 5, 1, true), '#dbe39a', { p: [x + (cx - x) * f * 0.5, t * 0.55 * f, z + (cz - z) * f * 0.5] });
      }
      for (let n = 0; n < 5; n++) {
        const y = t * (0.55 + n * 0.11);
        r.tambah(helaiDaun(0.95, 0.24, 0.55, 2), n % 2 ? '#8fcf57' : '#5fae48', { p: [cx * 0.9, y, cz * 0.9], r: [0, a + n * 1.9, 0], gelap: 0.85 });
      }
    }
  } else if (jenis === 'pisang') {
    kayu(r, [0, -0.2, 0], [0.06, 2.3, 0], 0.24, 0.13, '#b7b86a', 8);
    for (let i = 0; i < 8; i++) {
      r.tambah(helaiDaun(2 + acak(i) * 0.4, 0.74, 1.25, 6), i % 2 ? '#74c95a' : '#4fb04e', { p: [0.05, 2.25, 0], r: [0, i * 0.79 + acak(i + 9) * 0.3, 0], gelap: 0.8 });
    }
    for (let i = 0; i < 9; i++) r.tambah(new THREE.CapsuleGeometry(0.06, 0.2, 2, 6), '#f4d03f', { p: [Math.cos(i * 0.7) * 0.2 + 0.22, 1.75 + Math.floor(i / 5) * 0.2, Math.sin(i * 0.7) * 0.2], r: [0.4, 0, 0.3] });
  } else if (jenis === 'kamboja') {
    kayu(r, [0, -0.2, 0], [0.05, 1.25, 0], 0.22, 0.17, '#a99b8b', 7);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257;
      const ux = Math.cos(a) * 0.95, uz = Math.sin(a) * 0.95, uy = 2.2 + (i % 2) * 0.35;
      kayu(r, [0.05, 1.15, 0], [ux, uy, uz], 0.12, 0.07, '#a99b8b', 6);
      r.tambah(gumpal(0.66, i * 2.1), i % 2 ? '#4da65a' : '#6abb63', { p: [ux, uy + 0.2, uz], s: [1, 0.62, 1], gelap: 0.68 });
      for (let b = 0; b < 4; b++) {
        const k = b * 1.57 + i;
        r.tambah(new THREE.IcosahedronGeometry(0.11, 0), b % 2 ? '#fff6d8' : '#ffd6e4', { p: [ux + Math.cos(k) * 0.46, uy + 0.44, uz + Math.sin(k) * 0.46], s: [1, 0.6, 1], gelap: 0.95 });
      }
    }
  } else if (jenis === 'mangrove') {
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.2;
      kayu(r, [Math.cos(a) * 0.62, -0.7, Math.sin(a) * 0.62], [Math.cos(a) * 0.42, 0.55, Math.sin(a) * 0.42], 0.055, 0.06, '#7d5b43', 5);
      kayu(r, [Math.cos(a) * 0.42, 0.55, Math.sin(a) * 0.42], [0, 1.15, 0], 0.06, 0.07, '#7d5b43', 5);
    }
    kayu(r, [0, 0.95, 0], [0.1, 2.5, 0], 0.17, 0.1, '#86644a', 7);
    [[0, 2.9, 0, 1.05], [0.75, 2.55, 0.3, 0.8], [-0.7, 2.5, -0.3, 0.85], [0.05, 2.5, -0.75, 0.75]].forEach(([x, y, z, j], i) =>
      r.tambah(gumpal(j, i * 3.1), ['#4d9f5b', '#6bb765', '#3d8a50', '#5bab5f'][i], { p: [x, y, z], s: [1, 0.68, 1], gelap: 0.62 }));
  } else if (jenis === 'pakis') {
    for (let i = 0; i < 9; i++) r.tambah(helaiDaun(0.85 + acak(i) * 0.3, 0.27, 0.42, 3), i % 2 ? '#4fb35a' : '#7acb61', { r: [0, i * 0.698 + acak(i + 5) * 0.3, 0], gelap: 0.7 });
  } else if (jenis === 'keladi') {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + 0.2;
      const t = 0.5 + acak(i + 2) * 0.45;
      kayu(r, [0, -0.05, 0], [Math.cos(a) * 0.28, t, Math.sin(a) * 0.28], 0.025, 0.018, '#7fb069', 4);
      r.tambah(helaiDaun(0.62, 0.52, 0.42, 3), i % 2 ? '#3fa75a' : '#63c077', { p: [Math.cos(a) * 0.24, t - 0.03, Math.sin(a) * 0.24], r: [0, Math.PI / 2 - a, 0], gelap: 0.8 });
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257 + 0.4;
      const kurva = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -0.1, 0), new THREE.Vector3(Math.cos(a) * 0.4, 1.2 + (i % 2) * 0.4, Math.sin(a) * 0.4),
        new THREE.Vector3(Math.cos(a) * 1.15, 1.75 + (i % 2) * 0.4, Math.sin(a) * 1.15), new THREE.Vector3(Math.cos(a) * 1.9, 0.9, Math.sin(a) * 1.9),
      ]);
      r.tambah(new THREE.TubeGeometry(kurva, 9, 0.035, 5), '#a98a4e');
      for (let n = 2; n < 9; n++) {
        const p = kurva.getPoint(n / 9);
        for (const sisi of [-1, 1]) r.tambah(helaiDaun(0.5, 0.11, 0.22, 2), n % 2 ? '#79c25d' : '#4fa552', { p: [p.x, p.y, p.z], r: [0, Math.PI / 2 - a + sisi * 1.15, 0], gelap: 0.85 });
      }
    }
  }
  return r.jadi();
}

export function createTanaman(daftar: Tanaman[], bahan: BahanPulau): THREE.InstancedMesh[] {
  const kelompok = new Map<JenisTanaman, Tanaman[]>();
  for (const t of daftar) kelompok.set(t.jenis, [...(kelompok.get(t.jenis) || []), t]);
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  return [...kelompok].map(([jenis, isi]) => {
    const mesh = new THREE.InstancedMesh(geometriTanaman(jenis), bahan.daun, isi.length);
    mesh.name = jenis;
    isi.forEach((t, i) => {
      d.position.set(t.x, groundHeightAt(t.x, t.z), t.z);
      d.rotation.set(0, t.rot, 0);
      d.scale.setScalar(t.skala);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, c.setScalar(0.88 + acak(i * 7 + t.x) * 0.16));
    });
    mesh.castShadow = jenis !== 'pakis' && jenis !== 'keladi' && jenis !== 'rotan';
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    return mesh;
  });
}

function karst(cx: number, y0: number, cz: number, hx: number, tinggi: number, hz: number, opsi: { puncak?: number; dalamGelap?: boolean; dalam?: boolean; atap?: boolean } = {}): THREE.BufferGeometry {
  const seg = (v: number) => Math.max(2, Math.round((v * 2) / 1.15));
  let geo: THREE.BufferGeometry = new THREE.BoxGeometry(hx * 2, tinggi, hz * 2, seg(hx), seg(tinggi / 2), seg(hz));
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-3);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = acak(Math.round((x + cx) * 7) * 3.1 + Math.round(y * 7) * 1.7 + Math.round((z + cz) * 7) * 5.3);
    const b = 0.5 + 0.5 * Math.sin((x + cx) * 0.9 + y * 1.3) * Math.cos((z + cz) * 0.8 - y * 0.7);
    const masuk = a * 0.22 + b * 0.24;
    const nx = Math.abs(x) > hx - 1e-3 ? Math.sign(x) : 0;
    const nz = Math.abs(z) > hz - 1e-3 ? Math.sign(z) : 0;
    let ny = y;
    if (y > tinggi / 2 - 1e-3) ny += (opsi.puncak || 0) * (0.25 + b * 0.75) * (nx || nz ? 0.15 : 1) * (0.55 + a * 0.6);
    else if (opsi.atap && y < -tinggi / 2 + 1e-3) ny += masuk * 0.8;
    p.setXYZ(i, x - nx * masuk, ny, z - nz * masuk);
  }
  const datar = geo.toNonIndexed();
  geo.dispose();
  datar.computeVertexNormals();
  datar.translate(cx, y0 + tinggi / 2, cz);
  const q = datar.attributes.position;
  const n = datar.attributes.normal;
  const warna = new Float32Array(q.count * 3);
  const c = new THREE.Color();
  const lumut = new THREE.Color('#6faf5c');
  for (let i = 0; i < q.count; i++) {
    const f = Math.floor(i / 3);
    c.set(opsi.dalamGelap ? '#7f8a8c' : '#b9b19c').multiplyScalar(0.78 + acak(f * 1.3 + cx) * 0.24);
    if (opsi.dalam && Math.sign(n.getX(i)) === -Math.sign(cx) && Math.abs(n.getX(i)) > 0.5 && q.getY(i) < GUA.atap + 0.4) c.multiplyScalar(0.62).lerp(new THREE.Color('#4a5f69'), 0.35);
    const layer = 0.93 + 0.07 * Math.sin(q.getY(i) * 3.2);
    c.multiplyScalar(layer);
    if (n.getY(i) > 0.55) c.lerp(lumut, 0.75);
    else if (n.getY(i) > 0.2) c.lerp(lumut, 0.3);
    if (opsi.dalamGelap && n.getY(i) < -0.3) c.multiplyScalar(0.72);
    c.toArray(warna, i * 3);
  }
  datar.setAttribute('color', new THREE.BufferAttribute(warna, 3));
  return datar;
}

const lathe = (titik: [number, number][], sisi = 12) => new THREE.LatheGeometry(titik.map(([x, y]) => new THREE.Vector2(x, y)), sisi);
const kotak = (x: number, y: number, z: number, bulat = 0) => (bulat ? new RoundedBoxGeometry(x, y, z, 2, bulat) : new THREE.BoxGeometry(x, y, z));
const stupaKecil = () => lathe([[0.36, 0], [0.36, 0.12], [0.3, 0.16], [0.29, 0.42], [0.2, 0.62], [0.1, 0.68], [0.09, 0.78], [0.04, 0.98], [0, 1.02]], 10);

function rumah(r: Rakitan, daun: Rakitan, h: (typeof RUMAH)[number], n: number): void {
  const b = RUMAH_BENTUK;
  const y = groundHeightAt(h.x, h.z);
  const di = (lx: number, ly: number, lz: number): V3 => { const p = titikRumah(h, lx, lz); return [p.x, y + ly, p.z]; };
  const taruh = (geo: THREE.BufferGeometry, warna: string, lx: number, ly: number, lz: number, gelap = 0.86, miring = 0) =>
    r.tambah(geo, warna, { p: di(lx, ly, lz), r: [0, h.rot, miring], gelap });
  const dinding = ['#e2b97f', '#d9a86c', '#e8c694'][n];
  const atap = ['#a4532f', '#8f4a2c', '#b8683a'][n];
  taruh(kotak(b.dekHx * 2, 0.16, b.dekHz * 2), '#a9713f', 0, b.dek - 0.08, 0);
  taruh(kotak(b.dekHx * 2 - 0.35, 0.7, b.dekHz * 2 - 0.35), '#5b3b24', 0, 0.34, 0, 0.7);
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) taruh(new THREE.CylinderGeometry(0.13, 0.15, 1.1, 8), '#7a4f2c', sx * (b.dekHx - 0.16), 0.3, sz * (b.dekHz - 0.16));
  taruh(kotak(b.badanHx * 2, b.atap - b.dek, b.badanHz * 2), dinding, 0, (b.atap + b.dek) / 2, b.badanZ, 0.82);
  for (let i = 0; i < 9; i++) taruh(kotak(0.05, b.atap - b.dek - 0.1, 0.05), '#b98a52', -b.badanHx + 0.25 + i * ((b.badanHx * 2 - 0.5) / 8), (b.atap + b.dek) / 2, b.badanZ + b.badanHz + 0.02);
  taruh(kotak(0.86, 1.72, 0.08), '#6b3f1f', 0, b.dek + 0.86, b.badanZ + b.badanHz + 0.05);
  for (const sx of [-1, 1]) {
    taruh(kotak(0.74, 0.7, 0.08), '#fff1c9', sx * 1.3, b.dek + 1.35, b.badanZ + b.badanHz + 0.05, 0.95);
    taruh(kotak(0.86, 0.1, 0.12), '#6b3f1f', sx * 1.3, b.dek + 1.75, b.badanZ + b.badanHz + 0.05);
    taruh(kotak(0.06, 0.7, 0.12), '#6b3f1f', sx * 1.3, b.dek + 1.35, b.badanZ + b.badanHz + 0.06);
    for (const sz of [1]) taruh(new THREE.CylinderGeometry(0.09, 0.09, b.atap - b.dek, 7), '#8d5e35', sx * (b.dekHx - 0.2), (b.atap + b.dek) / 2, sz * (b.dekHz - 0.2));
    taruh(kotak(b.dekHx - 0.95, 0.09, 0.09), '#8d5e35', sx * (0.85 + (b.dekHx - 0.95) / 2), b.dek + 0.62, b.dekHz - 0.2);
  }
  taruh(kotak(1.4, 0.4, 0.56), '#8d5e35', 0, 0.2, b.dekHz + 0.28);
  const bentuk = new THREE.Shape();
  bentuk.moveTo(-3, 0); bentuk.quadraticCurveTo(-1.1, 0.5, -0.35, 1.95); bentuk.lineTo(0.35, 1.95); bentuk.quadraticCurveTo(1.1, 0.5, 3, 0); bentuk.lineTo(2.7, -0.12); bentuk.lineTo(-2.7, -0.12); bentuk.closePath();
  const kulit = new THREE.ExtrudeGeometry(bentuk, { depth: 5.6, bevelEnabled: false, curveSegments: 5 });
  kulit.translate(0, 0, -2.8);
  r.tambah(kulit, atap, { p: di(0, b.atap, -0.2), r: [0, h.rot, 0], gelap: 0.72, urai: 0.05 });
  for (const sz of [-1, 1]) {
    const p = di(0, b.atap + 1.98, -0.2 + sz * 2.8);
    r.tambah(new THREE.ConeGeometry(0.16, 0.9, 6), '#6b3f1f', { p: [p[0], p[1] + 0.25, p[2]], r: [sz * 0.35 * Math.cos(h.rot), 0, 0] });
  }
  const pot = di(-1.75, b.dek, b.dekHz - 0.5);
  r.tambah(new THREE.CylinderGeometry(0.2, 0.14, 0.3, 8), '#c2643b', { p: [pot[0], pot[1] + 0.15, pot[2]] });
  for (let i = 0; i < 6; i++) daun.tambah(helaiDaun(0.45, 0.16, 0.2, 2), '#58b45c', { p: [pot[0], pot[1] + 0.3, pot[2]], r: [0, i, 0] });
}

function warnaBatuCandi(i: number): string {
  return ['#9c978a', '#8f8b80', '#a7a294', '#878478'][i % 4];
}

function candi(r: Rakitan): void {
  const y = groundHeightAt(CANDI.x, CANDI.z);
  let bawah = -0.6;
  CANDI.teras.forEach((t, i) => {
    const tinggi = t.atas - bawah;
    r.tambah(kotak(t.hx * 2 - 0.12, tinggi, t.hz * 2 - 0.12), warnaBatuCandi(i), { p: [CANDI.x, y + bawah + tinggi / 2, CANDI.z], gelap: 0.8 });
    r.tambah(kotak(t.hx * 2, 0.16, t.hz * 2), '#b7b1a1', { p: [CANDI.x, y + t.atas - 0.08, CANDI.z] });
    r.tambah(kotak(t.hx * 2, 0.14, t.hz * 2), '#7c796e', { p: [CANDI.x, y + Math.max(0, i * 0.9) + 0.09, CANDI.z] });
    const n = Math.round(t.hx * 1.5);
    for (let k = 0; k < n; k++) {
      const x = -t.hx + ((k + 0.5) / n) * t.hx * 2;
      if (Math.abs(x) < 1.6) continue;
      for (const s of [-1, 1]) r.tambah(kotak(0.42, 0.44, 0.08), k % 2 ? '#c2bca9' : '#847f73', { p: [CANDI.x + x, y + t.atas - 0.45, CANDI.z + s * (t.hz - 0.03)] });
    }
    const m = Math.round(t.hz * 1.5);
    for (let k = 0; k < m; k++) {
      const z = -t.hz + ((k + 0.5) / m) * t.hz * 2;
      for (const s of [-1, 1]) r.tambah(kotak(0.08, 0.44, 0.42), k % 2 ? '#c2bca9' : '#847f73', { p: [CANDI.x + s * (t.hx - 0.03), y + t.atas - 0.45, CANDI.z + z] });
    }
    bawah = t.atas;
  });
  const g = CANDI.tangga;
  for (let i = 0; i < g.jumlah; i++) {
    const h = (i + 1) * g.tinggi + 0.6;
    r.tambah(kotak(g.hx * 2, h, g.dalam), i % 2 ? '#aba595' : '#b9b3a2', { p: [CANDI.x, y - 0.6 + h / 2, g.awal - (i + 0.5) * g.dalam], gelap: 0.9 });
  }
  for (const s of STUPA) r.tambah(stupaKecil(), '#a39e90', { p: [s.x, y + s.y, s.z], gelap: 0.74 });
  const b = CANDI.bilik;
  const atas3 = CANDI.teras[2].atas;
  const tinggi = b.atas - atas3;
  r.tambah(kotak(b.hx * 2, tinggi, b.hz * 2), '#a19c8e', { p: [CANDI.x, y + atas3 + tinggi / 2, b.z], gelap: 0.8 });
  r.tambah(kotak(1.15, 1.9, 0.1), '#3c3a35', { p: [CANDI.x, y + atas3 + 0.95, b.z + b.hz] });
  r.tambah(kotak(1.7, 0.3, 0.26), '#c2bca9', { p: [CANDI.x, y + atas3 + 2.05, b.z + b.hz - 0.02] });
  for (const s of [-1, 1]) r.tambah(kotak(0.24, 2, 0.2), '#c2bca9', { p: [CANDI.x + s * 0.72, y + atas3 + 1, b.z + b.hz - 0.01] });
  [[1.85, 0.34], [1.45, 0.5], [1.05, 0.5], [0.7, 0.45]].forEach(([h, t], i) => {
    const alas = y + b.atas + [0, 0.34, 0.84, 1.34][i];
    r.tambah(kotak(h * 2, t, h * 1.8), warnaBatuCandi(i + 1), { p: [CANDI.x, alas + t / 2, b.z] });
    if (i > 0 && i < 3) for (const sx of [-1, 1]) for (const sz of [-1, 1]) r.tambah(stupaKecil(), '#b1ab9b', { p: [CANDI.x + sx * (h + 0.12), alas, b.z + sz * (h * 0.9 + 0.1)], s: 0.55 });
  });
  r.tambah(stupaKecil(), '#c9c2ae', { p: [CANDI.x, y + b.atas + 1.79, b.z], s: 1.6 });
}

export interface LingkunganRig {
  grup: THREE.Group[];
  rinci: THREE.Group[];
  jembatan: THREE.Mesh;
  airTerjun: { mesh: THREE.Mesh; tekstur: THREE.CanvasTexture; buih: THREE.InstancedMesh };
}

function teksturAir(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 128;
  cv.height = 256;
  const x = cv.getContext('2d');
  if (x) {
    x.fillStyle = '#a9e4f1';
    x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = i % 3 ? 'rgba(255,255,255,0.55)' : 'rgba(64,170,205,0.45)';
      const px = acak(i) * 128, py = acak(i + 40) * 256, h = 40 + acak(i + 80) * 120;
      x.fillRect(px, py, 2 + acak(i + 7) * 5, h);
      x.fillRect(px, py - 256, 2 + acak(i + 7) * 5, h);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createLingkungan(bahan: BahanPulau): LingkunganRig {
  const grup = Array.from({ length: 5 }, () => new THREE.Group());
  const rinci = grup.map(g => { const d = new THREE.Group(); g.add(d); return d; });
  const padat = grup.map(() => new Rakitan());
  const daun = grup.map(() => new Rakitan());

  RUMAH.forEach((h, i) => rumah(padat[0], daun[0], h, i));
  const ys = groundHeightAt(SUMUR.x, SUMUR.z);
  padat[0].tambah(new THREE.CylinderGeometry(0.9, 0.95, 1.1, 14, 1, true), '#b9b2a2', { p: [SUMUR.x, ys + 0.4, SUMUR.z] })
    .tambah(new THREE.TorusGeometry(0.84, 0.13, 6, 16), '#d3ccba', { p: [SUMUR.x, ys + 0.95, SUMUR.z], r: [Math.PI / 2, 0, 0] })
    .tambah(new THREE.CircleGeometry(0.8, 14), '#2f7f97', { p: [SUMUR.x, ys + 0.62, SUMUR.z], r: [-Math.PI / 2, 0, 0], gelap: 1 });
  for (const s of [-1, 1]) kayu(padat[0], [SUMUR.x + s * 0.85, ys, SUMUR.z], [SUMUR.x + s * 0.85, ys + 2.3, SUMUR.z], 0.07, 0.07, '#7a4f2c');
  kayu(padat[0], [SUMUR.x - 1, ys + 2.2, SUMUR.z], [SUMUR.x + 1, ys + 2.2, SUMUR.z], 0.06, 0.06, '#7a4f2c');
  padat[0].tambah(new THREE.ConeGeometry(1.35, 0.75, 4), '#a4532f', { p: [SUMUR.x, ys + 2.75, SUMUR.z], r: [0, Math.PI / 4, 0] });

  const yb = groundHeightAt(BERINGIN.x, BERINGIN.z);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.698;
    kayu(daun[1], [BERINGIN.x + Math.cos(a) * 1.35, yb - 0.4, BERINGIN.z + Math.sin(a) * 1.35], [BERINGIN.x + Math.cos(a + 0.5) * 0.45, yb + 5.4, BERINGIN.z + Math.sin(a + 0.5) * 0.45], 0.5, 0.36, i % 2 ? '#8d6a4b' : '#7b5a3e', 7);
  }
  for (const a of AKAR_BERINGIN) {
    const y = groundHeightAt(a.x, a.z);
    kayu(daun[1], [a.x, y - 0.3, a.z], [BERINGIN.x + (a.x - BERINGIN.x) * 0.72, yb + 6, BERINGIN.z + (a.z - BERINGIN.z) * 0.72], 0.2, 0.11, '#96765a', 6);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * 1.1, j = 1.9 + acak(i) * 2.6;
    const x = BERINGIN.x + Math.cos(a) * j, z = BERINGIN.z + Math.sin(a) * j;
    kayu(daun[1], [x, yb + 3.2 + acak(i + 4) * 1.4, z], [x, yb + 6.6, z], 0.025, 0.035, '#a58a68', 4);
  }
  [[0, 8.2, 0, 2.7], [2.6, 7.3, 0.6, 2.1], [-2.5, 7.4, 0.9, 2.2], [0.8, 7.2, 2.7, 2.1], [0.4, 7.4, -2.7, 2.2], [-1.9, 7.1, -2.1, 1.8], [2.1, 7, -2, 1.7], [-1.7, 7, 2.7, 1.7]].forEach(([x, y, z, j], i) =>
    daun[1].tambah(gumpal(j, i * 1.3), ['#2f8648', '#4aa355', '#3c944c', '#5cb45b'][i % 4], { p: [BERINGIN.x + x, yb + y, BERINGIN.z + z], s: [1, 0.66, 1], gelap: 0.58 }));

  const gz = (GUA.zMin + GUA.zMax) / 2;
  const ghz = (GUA.zMax - GUA.zMin) / 2;
  const lebar = (GUA.luar - GUA.dalam) / 2;
  for (const s of [-1, 1]) padat[2].gabung(karst(s * (GUA.dalam + lebar), -1, gz, lebar, GUA.atas + 1, ghz, { puncak: 3.6, dalam: true }), 0, 0, 0);
  padat[2].gabung(karst(0, GUA.atap, gz, GUA.dalam + 0.5, GUA.atas - GUA.atap, ghz, { puncak: 2.2, dalamGelap: true, atap: true }), 0, 0, 0);
  padat[2].gabung(karst(TEBING.x, -2, TEBING.z, TEBING.hx, TEBING.atas + 2, TEBING.hz, { puncak: 2 }), 0, 0, 0);
  padat[2].gabung(karst(UNDAK_TEBING.x, -2, UNDAK_TEBING.z, UNDAK_TEBING.hx, UNDAK_TEBING.atas + 2, UNDAK_TEBING.hz), 0, 0, 0);
  for (const t of DINDING_CERUK) padat[2].gabung(karst(t.x, -2, t.z, t.hx, t.atas + 2, t.hz, { puncak: 0.3 }), 0, 0, 0);
  for (const s of STALAGMIT) {
    const y = groundHeightAt(s.x, s.z);
    padat[2].tambah(new THREE.ConeGeometry(s.r, s.t, 7, 3), '#c3bba6', { p: [s.x, y + s.t / 2 - 0.05, s.z], gelap: 0.66 });
  }
  for (let i = 0; i < 22; i++) {
    const x = (acak(i + 60) * 2 - 1) * 5.2;
    const t = Math.abs(x) > 2.6 ? 0.9 + acak(i + 11) * 1.3 : 0.45;
    daun[2].tambah(new THREE.ConeGeometry(0.16 + acak(i) * 0.2, t, 6), '#b8b19d', { p: [x, GUA.atap + 0.12 - t / 2, GUA.zMin + 0.7 + acak(i + 90) * (GUA.zMax - GUA.zMin - 1.4)], r: [Math.PI, 0, 0], gelap: 0.8 });
  }
  const kristal = new Rakitan();
  for (let i = 0; i < 14; i++) {
    const s = i % 2 ? 1 : -1;
    const z = GUA.zMin + 0.9 + ((i + 0.5) / 14) * (GUA.zMax - GUA.zMin - 1.8);
    const y = groundHeightAt(s * 5.3, z) + (i % 3) * 1.1;
    for (let k = 0; k < 3; k++) {
      kristal.tambah(new THREE.ConeGeometry(0.17 + acak(i + k) * 0.08, 1.1 + acak(i * 3 + k) * 0.5, 5), ['#5eead4', '#93c5fd', '#c4b5fd'][(i + k) % 3], { p: [s * (GUA.dalam + 0.18), y + 0.25, z + (k - 1) * 0.2], r: [(k - 1) * 0.45, 0, s * (0.75 + acak(k + i) * 0.3)], gelap: 0.9 });
    }
  }
  grup[2].add(new THREE.Mesh(kristal.jadi(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#3fb6c9', emissiveIntensity: 0.55 })));
  for (const t of TUAS) {
    const y = groundHeightAt(t.x, t.z);
    padat[2].tambah(kotak(0.62, 0.5, 0.62, 0.08), '#9aa1a6', { p: [t.x, y + 0.2, t.z] }).tambah(new THREE.CylinderGeometry(0.19, 0.24, 0.3, 10), '#d59b3c', { p: [t.x, y + 0.58, t.z] });
    kayu(padat[2], [t.x, y, t.z - 0.62], [t.x, y + 1.5, t.z - 0.62], 0.05, 0.05, '#7a4f2c', 6);
  }
  const lebah = [2, 3];
  PRASASTI.forEach((p, i) => {
    const y = groundHeightAt(p.x, p.z);
    const r = padat[lebah[i]];
    r.tambah(kotak(1.18, 1.75, 0.46, 0.14), '#a7a79d', { p: [p.x, y + 0.75, p.z], gelap: 0.74 }).tambah(kotak(0.9, 1.05, 0.06), '#e6dcc0', { p: [p.x, y + 0.95, p.z + 0.23], gelap: 0.95 });
    for (let b = 0; b < 5; b++) r.tambah(kotak(0.66 - (b % 2) * 0.16, 0.055, 0.03), '#6f5a3b', { p: [p.x, y + 1.32 - b * 0.18, p.z + 0.27] });
  });

  candi(padat[3]);
  for (const a of ARCA) {
    const y = groundHeightAt(a.x, a.z);
    padat[3].tambah(new THREE.CylinderGeometry(0.72, 0.82, 0.62, 12), '#8f8b80', { p: [a.x, y + 0.19, a.z] }).tambah(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 12), '#c2bca9', { p: [a.x, y + 0.5, a.z] });
  }
  [...CERMIN, LAMPU].forEach(c => {
    const y = groundHeightAt(c.x, c.z);
    padat[4].tambah(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 10), '#9b9a92', { p: [c.x, y + 0.15, c.z] }).tambah(new THREE.CylinderGeometry(0.12, 0.17, TINGGI_CAHAYA - y - 0.6, 8), '#d59b3c', { p: [c.x, (y + TINGGI_CAHAYA - 0.6) / 2, c.z] });
  });
  padat[4].tambah(kotak(0.9, 0.8, 0.8, 0.1), '#3b4a5c', { p: [LAMPU.x, TINGGI_CAHAYA, LAMPU.z] }).tambah(new THREE.ConeGeometry(0.7, 0.45, 4), '#d59b3c', { p: [LAMPU.x, TINGGI_CAHAYA + 0.62, LAMPU.z], r: [0, Math.PI / 4, 0] });

  grup.forEach((g, i) => {
    if (i !== 0 && i !== 1 && i !== 2 && i !== 3 && i !== 4) return;
    if (i !== 1) {
      const m = new THREE.Mesh(padat[i].jadi(), bahan.padat);
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    if (i < 3) {
      const m = new THREE.Mesh(daun[i].jadi(), bahan.daun);
      m.castShadow = i !== 2;
      m.receiveShadow = true;
      g.add(m);
    }
  });

  const papan = new Rakitan();
  for (let i = 0; i < 12; i++) papan.tambah(kotak(JEMBATAN.hx * 2, 0.16, 0.64), i % 2 ? '#b57c46' : '#a56d3a', { p: [0, -0.08, -JEMBATAN.hz + 0.36 + i * ((JEMBATAN.hz * 2 - 0.72) / 11)] });
  for (const s of [-1, 1]) {
    papan.tambah(kotak(0.14, 0.14, JEMBATAN.hz * 2), '#7a4f2c', { p: [s * (JEMBATAN.hx - 0.12), -0.22, 0] });
    for (let i = 0; i < 5; i++) papan.tambah(new THREE.CylinderGeometry(0.06, 0.07, 0.8, 6), '#7a4f2c', { p: [s * (JEMBATAN.hx - 0.02), 0.3, -JEMBATAN.hz + 0.3 + i * ((JEMBATAN.hz * 2 - 0.6) / 4)] });
    papan.tambah(kotak(0.07, 0.07, JEMBATAN.hz * 2 - 0.5), '#d9b27c', { p: [s * (JEMBATAN.hx - 0.02), 0.66, 0] });
  }
  const jembatan = new THREE.Mesh(papan.jadi(), bahan.padat);
  jembatan.castShadow = jembatan.receiveShadow = true;
  jembatan.position.set(JEMBATAN.x, JEMBATAN.atas - JEMBATAN.turun, JEMBATAN.z);
  grup[2].add(jembatan);

  const tekstur = teksturAir();
  const lembar = new THREE.PlaneGeometry(3.4, 1, 6, 16);
  const lp = lembar.attributes.position;
  const xBibir = DINDING_CERUK[0].x - DINDING_CERUK[0].hx - 0.12;
  for (let i = 0; i < lp.count; i++) {
    const t = 0.5 - lp.getY(i);
    const y = TEBING.atas + 0.1 - t * (TEBING.atas + 0.1 - WATER_LEVEL);
    const maju = Math.min(1, t * 4.5);
    lp.setXYZ(i, TEBING.x - TEBING.hx + 0.6 - (TEBING.x - TEBING.hx + 0.6 - xBibir) * Math.sin(maju * Math.PI / 2), y, TEBING.z + lp.getX(i));
  }
  lembar.computeVertexNormals();
  const air = new THREE.Mesh(lembar, new THREE.MeshStandardMaterial({ map: tekstur, transparent: true, opacity: 0.86, side: THREE.DoubleSide, roughness: 0.3, emissive: '#8fd9ec', emissiveIntensity: 0.18, depthWrite: false }));
  const buih = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, transparent: true, opacity: 0.85 }), 12);
  buih.position.set(xBibir - 0.1, WATER_LEVEL, TEBING.z);
  buih.frustumCulled = false;
  grup[2].add(air, buih);

  return { grup, rinci, jembatan, airTerjun: { mesh: air, tekstur, buih } };
}

export function createWarga(w: { baju: string; ikat: string; rambut: string }, bahan: BahanPulau): THREE.Mesh {
  const r = new Rakitan();
  const kulit = '#c98e62';
  for (const s of [-1, 1]) {
    r.tambah(new THREE.CapsuleGeometry(0.11, 0.3, 3, 8), '#4b3a2c', { p: [s * 0.14, 0.3, 0] });
    r.tambah(new THREE.SphereGeometry(0.13, 8, 6), '#3a2618', { p: [s * 0.14, 0.08, 0.05], s: [1, 0.6, 1.4] });
    r.tambah(new THREE.CapsuleGeometry(0.085, 0.34, 3, 8), w.baju, { p: [s * 0.34, 0.86, 0.04], r: [-0.25, 0, s * 0.28] });
    r.tambah(new THREE.SphereGeometry(0.09, 8, 6), kulit, { p: [s * 0.42, 0.62, 0.12] });
    r.tambah(new THREE.SphereGeometry(0.05, 8, 6), '#1c1420', { p: [s * 0.14, 1.36, 0.355], s: [1, 1.25, 0.5], gelap: 1 });
    r.tambah(new THREE.SphereGeometry(0.018, 6, 4), '#ffffff', { p: [s * 0.14 + 0.015, 1.385, 0.38], gelap: 1 });
    r.tambah(new THREE.SphereGeometry(0.055, 8, 6), '#e79a86', { p: [s * 0.23, 1.26, 0.31], s: [1, 0.6, 0.4], gelap: 1 });
    r.tambah(new THREE.SphereGeometry(0.07, 8, 6), kulit, { p: [s * 0.4, 1.32, 0] });
  }
  r.tambah(lathe([[0.02, 0.42], [0.36, 0.42], [0.34, 0.7], [0.25, 1.05], [0.02, 1.1]], 14), w.baju);
  r.tambah(new THREE.TorusGeometry(0.33, 0.055, 6, 16), w.ikat, { p: [0, 0.66, 0], r: [Math.PI / 2, 0, 0] });
  r.tambah(new THREE.SphereGeometry(0.4, 16, 12), kulit, { p: [0, 1.32, 0], s: [1, 0.95, 0.94], gelap: 0.88 });
  r.tambah(new THREE.SphereGeometry(0.425, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.47), w.rambut, { p: [0, 1.38, -0.03], r: [-0.22, 0, 0] });
  r.tambah(new THREE.TorusGeometry(0.4, 0.06, 6, 18), w.ikat, { p: [0, 1.52, -0.02], r: [Math.PI / 2 - 0.16, 0, 0] });
  r.tambah(new THREE.ConeGeometry(0.1, 0.26, 5), w.ikat, { p: [0.1, 1.62, 0.33], r: [0.5, 0, -0.3] });
  r.tambah(new THREE.TorusGeometry(0.075, 0.014, 4, 8, Math.PI), '#7c2f28', { p: [0, 1.24, 0.372], r: [0, 0, Math.PI], gelap: 1 });
  const m = new THREE.Mesh(r.jadi(), bahan.daun);
  m.castShadow = true;
  return m;
}

export function createArca(bahan: BahanPulau): THREE.Mesh {
  const r = new Rakitan();
  r.tambah(lathe([[0.02, 0], [0.42, 0], [0.4, 0.3], [0.27, 0.75], [0.3, 0.95], [0.02, 1.02]], 12), '#9f9a8b', { gelap: 0.7 });
  r.tambah(new THREE.SphereGeometry(0.31, 14, 10), '#b0aa9a', { p: [0, 1.24, 0] });
  r.tambah(lathe([[0.31, 0], [0.33, 0.08], [0.2, 0.26], [0.06, 0.5], [0, 0.56]], 10), '#d59b3c', { p: [0, 1.38, 0] });
  for (const s of [-1, 1]) {
    r.tambah(new THREE.CapsuleGeometry(0.075, 0.36, 3, 7), '#a8a293', { p: [s * 0.28, 0.72, 0.16], r: [-0.9, 0, s * -0.3] });
    r.tambah(new THREE.SphereGeometry(0.04, 6, 5), '#2c2a26', { p: [s * 0.11, 1.27, 0.285], gelap: 1 });
    r.tambah(new THREE.SphereGeometry(0.07, 6, 5), '#d59b3c', { p: [s * 0.32, 1.2, 0] });
  }
  r.tambah(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 12), '#f2c14e', { p: [0, 0.66, 0.44], r: [Math.PI / 2, 0, 0], gelap: 1 });
  r.tambah(new THREE.ConeGeometry(0.16, 0.34, 4), '#f2c14e', { p: [0, 0.05, 0.52], r: [Math.PI / 2, 0, 0], gelap: 1 });
  const m = new THREE.Mesh(r.jadi(), bahan.padat);
  m.castShadow = true;
  return m;
}

export function createCermin(bahan: BahanPulau): THREE.Group {
  const g = new THREE.Group();
  const r = new Rakitan();
  r.tambah(new THREE.TorusGeometry(0.56, 0.07, 6, 20), '#d59b3c').tambah(new THREE.CylinderGeometry(0.06, 0.08, 0.3, 8), '#d59b3c', { p: [0, -0.68, 0] });
  const kaca = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 24), new THREE.MeshStandardMaterial({ color: '#dff3ff', roughness: 0.08, metalness: 0.9, emissive: '#7cc4e8', emissiveIntensity: 0.18 }));
  kaca.rotation.x = Math.PI / 2;
  const bingkai = new THREE.Mesh(r.jadi(), bahan.padat);
  bingkai.castShadow = true;
  g.add(bingkai, kaca);
  return g;
}

export function createTuas(tanda: number, bahan: BahanPulau): { grup: THREE.Group; tangkai: THREE.Mesh } {
  const grup = new THREE.Group();
  const r = new Rakitan();
  r.tambah(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 8), '#7a4f2c', { p: [0, 0.45, 0] }).tambah(new THREE.SphereGeometry(0.14, 10, 8), ['#0ea5e9', '#f97316', '#22c55e'][tanda], { p: [0, 0.98, 0], gelap: 0.9 });
  const tangkai = new THREE.Mesh(r.jadi(), bahan.padat);
  tangkai.position.y = 0.6;
  tangkai.castShadow = true;
  const cv = document.createElement('canvas');
  cv.width = 192;
  cv.height = 128;
  const x = cv.getContext('2d');
  if (x) {
    x.fillStyle = '#fff4d6';
    x.fillRect(0, 0, 192, 128);
    x.strokeStyle = '#7a4f2c';
    x.lineWidth = 10;
    x.strokeRect(5, 5, 182, 118);
    x.fillStyle = ['#0369a1', '#c2410c', '#15803d'][tanda];
    x.beginPath();
    if (tanda === 0) {
      x.ellipse(88, 48, 34, 18, 0, 0, 7);
      x.moveTo(116, 48); x.lineTo(146, 30); x.lineTo(146, 66); x.closePath();
    } else if (tanda === 1) {
      x.moveTo(36, 40); x.quadraticCurveTo(66, 14, 96, 48); x.quadraticCurveTo(126, 14, 156, 40); x.quadraticCurveTo(122, 38, 96, 70); x.quadraticCurveTo(70, 38, 36, 40);
    } else {
      x.moveTo(58, 66); x.quadraticCurveTo(66, 16, 134, 22); x.quadraticCurveTo(132, 74, 58, 66);
    }
    x.fill();
    x.fillStyle = '#3f2a16';
    x.font = 'bold 30px system-ui, sans-serif';
    x.textAlign = 'center';
    x.fillText(TANDA_TUAS[tanda], 96, 108);
  }
  const tekstur = new THREE.CanvasTexture(cv);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  const papan = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.65), new THREE.MeshStandardMaterial({ map: tekstur, roughness: 0.9, side: THREE.DoubleSide }));
  papan.position.set(0, 1.72, -0.6);
  grup.add(tangkai, papan);
  return { grup, tangkai };
}

export interface PelatRig { mesh: THREE.Mesh; bahan: THREE.MeshStandardMaterial; }
export function createPelat(): PelatRig {
  const bahan = new THREE.MeshStandardMaterial({ color: '#f0b649', roughness: 0.6, emissive: '#b45309', emissiveIntensity: 0.25 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.86, 0.14, 20), bahan);
  mesh.receiveShadow = true;
  const cincin = new THREE.Mesh(new THREE.TorusGeometry(1, 0.09, 6, 24), new THREE.MeshStandardMaterial({ color: '#9aa1a6', roughness: 0.9 }));
  cincin.rotation.x = Math.PI / 2;
  mesh.add(cincin);
  return { mesh, bahan };
}

export function createPecahan(): THREE.Group {
  const g = new THREE.Group();
  const r = new Rakitan();
  r.tambah(kotak(0.62, 0.46, 0.03), '#f3dfae', { gelap: 0.92 }).tambah(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), '#b98a52', { p: [0, 0.25, 0], r: [0, 0, Math.PI / 2] })
    .tambah(kotak(0.32, 0.03, 0.04), '#b45309', { p: [-0.05, 0.05, 0], r: [0, 0, 0.5] }).tambah(kotak(0.12, 0.12, 0.04), '#dc2626', { p: [0.17, -0.09, 0], r: [0, 0, 0.78] });
  const m = new THREE.Mesh(r.jadi(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#fbbf24', emissiveIntensity: 0.22 }));
  m.castShadow = true;
  g.add(m, tiangCahaya('#fde68a'));
  return g;
}

function tiangCahaya(warna: string): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.2, 0.32, 3.4, 14, 6, true).translate(0, 1.4, 0);
  const p = geo.attributes.position;
  const c = new THREE.Color(warna);
  const isi = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = Math.max(0, 1 - (p.getY(i) + 0.3) / 3.4) ** 1.6 * 0.3;
    isi[i * 3] = c.r * k; isi[i * 3 + 1] = c.g * k; isi[i * 3 + 2] = c.b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(isi, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}

export function createHartaRahasia(): THREE.Group {
  const g = new THREE.Group();
  const r = new Rakitan();
  r.tambah(lathe([[0.05, 0], [0.2, 0.02], [0.3, 0.2], [0.26, 0.38], [0.12, 0.5], [0.16, 0.6], [0.05, 0.6]], 14), '#c2643b').tambah(new THREE.TorusGeometry(0.29, 0.03, 5, 16), '#f2c14e', { p: [0, 0.22, 0], r: [Math.PI / 2, 0, 0] })
    .tambah(new THREE.SphereGeometry(0.1, 8, 6), '#f2c14e', { p: [0, 0.62, 0] });
  const m = new THREE.Mesh(r.jadi(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#f59e0b', emissiveIntensity: 0.18 }));
  m.castShadow = true;
  g.add(m);
  return g;
}

export function createBatuUlasan(bahan: BahanPulau): THREE.Group {
  const g = new THREE.Group();
  const r = new Rakitan();
  r.tambah(kotak(0.95, 1.35, 0.42, 0.18), '#7b8794', { p: [0, 0.62, 0], gelap: 0.76 }).tambah(new THREE.CylinderGeometry(0.62, 0.72, 0.2, 12), '#a3adb8', { p: [0, 0.05, 0] })
    .tambah(new THREE.TorusGeometry(0.2, 0.055, 6, 14, Math.PI * 1.35), '#fef3c7', { p: [0, 0.88, 0.23], r: [0, 0, -0.55], gelap: 1 })
    .tambah(kotak(0.1, 0.2, 0.08), '#fef3c7', { p: [0.02, 0.6, 0.23], gelap: 1 }).tambah(new THREE.SphereGeometry(0.065, 8, 6), '#fef3c7', { p: [0.02, 0.4, 0.23], gelap: 1 });
  const m = new THREE.Mesh(r.jadi(), bahan.padat);
  m.castShadow = true;
  g.add(m, tiangCahaya('#c4b5fd'));
  return g;
}

export interface SatwaRig { grup: THREE.Group; gerak: (t: number) => void; }

export function createSatwa(jenis: number, bahan: BahanPulau): SatwaRig {
  const grup = new THREE.Group();
  const mesh = (r: Rakitan, dua = false) => {
    const m = new THREE.Mesh(r.jadi(), dua ? bahanSayap(bahan) : bahan.padat);
    m.castShadow = true;
    return m;
  };
  if (jenis === 0) {
    const r = new Rakitan();
    r.tambah(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#5f8f4e', { p: [0, 0.16, 0], s: [0.92, 0.72, 1.12] }).tambah(new THREE.SphereGeometry(0.5, 14, 6), '#d9cf95', { p: [0, 0.16, 0], s: [0.94, 0.22, 1.14] });
    for (let i = 0; i < 7; i++) { const a = i * 1.047; r.tambah(new THREE.CylinderGeometry(0.13, 0.15, 0.05, 6), '#7fae5e', { p: i === 6 ? [0, 0.5, 0] : [Math.cos(a) * 0.27, 0.42, Math.sin(a) * 0.32], r: i === 6 ? [0, 0, 0] : [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55] }); }
    r.tambah(new THREE.SphereGeometry(0.19, 10, 8), '#8fb573', { p: [0, 0.3, 0.72], s: [0.9, 0.85, 1.1] });
    for (const s of [-1, 1]) {
      r.tambah(new THREE.SphereGeometry(0.035, 6, 5), '#1c1420', { p: [s * 0.13, 0.36, 0.82], gelap: 1 });
      r.tambah(new THREE.SphereGeometry(0.2, 8, 6), '#8fb573', { p: [s * 0.52, 0.12, 0.3], s: [1.5, 0.25, 0.7], r: [0, s * 0.5, 0] });
      r.tambah(new THREE.SphereGeometry(0.14, 8, 6), '#8fb573', { p: [s * 0.4, 0.1, -0.46], s: [1.2, 0.25, 0.8] });
    }
    const m = mesh(r);
    grup.add(m);
    return { grup, gerak: t => { m.position.z = Math.sin(t * 0.35) * 0.5; m.rotation.y = Math.sin(t * 0.8) * 0.12; m.position.y = Math.abs(Math.sin(t * 1.6)) * 0.02; } };
  }
  if (jenis === 1) {
    const r = new Rakitan();
    r.tambah(new THREE.CapsuleGeometry(0.24, 0.42, 5, 12), '#a8653a', { p: [0, 0.68, 0], r: [Math.PI / 2, 0, 0] }).tambah(new THREE.CapsuleGeometry(0.17, 0.4, 4, 10), '#f4e1c4', { p: [0, 0.56, 0.02], r: [Math.PI / 2, 0, 0] })
      .tambah(new THREE.CapsuleGeometry(0.1, 0.22, 4, 8), '#a8653a', { p: [0, 0.9, 0.4], r: [0.5, 0, 0] }).tambah(new THREE.SphereGeometry(0.19, 12, 8), '#b87443', { p: [0, 1.12, 0.52], s: [0.86, 0.88, 1.15] })
      .tambah(new THREE.SphereGeometry(0.055, 8, 6), '#2a1a12', { p: [0, 1.09, 0.75] }).tambah(new THREE.SphereGeometry(0.08, 8, 6), '#f4e1c4', { p: [0, 0.76, -0.46] });
    for (const s of [-1, 1]) {
      for (const z of [-0.26, 0.26]) kayu(r, [s * 0.13, 0, z], [s * 0.12, 0.56, z], 0.035, 0.06, '#8f5530', 6);
      r.tambah(new THREE.SphereGeometry(0.045, 8, 6), '#1c1420', { p: [s * 0.15, 1.17, 0.62], gelap: 1 });
      r.tambah(new THREE.SphereGeometry(0.09, 8, 6), '#b87443', { p: [s * 0.17, 1.3, 0.42], s: [0.6, 1.2, 0.35], r: [0, 0, -s * 0.5] });
    }
    const m = mesh(r);
    grup.add(m);
    return { grup, gerak: t => { const f = t * 0.3; m.position.set(Math.sin(f) * 0.9, Math.max(0, Math.sin(t * 5)) * 0.05 * Math.abs(Math.cos(f)), Math.cos(f * 0.7) * 0.6); m.rotation.y = f + Math.PI / 2; } };
  }
  if (jenis === 3) {
    const r = new Rakitan();
    r.tambah(new THREE.SphereGeometry(0.27, 12, 8), '#0f766e', { p: [0, 0.6, 0], s: [0.9, 0.95, 1.25] });
    kayu(r, [0, 0.72, 0.22], [0, 1.18, 0.36], 0.12, 0.07, '#1d9a83', 8);
    r.tambah(new THREE.SphereGeometry(0.105, 10, 8), '#1fae93', { p: [0, 1.24, 0.38] }).tambah(new THREE.ConeGeometry(0.035, 0.13, 5), '#f2c14e', { p: [0, 1.23, 0.52], r: [Math.PI / 2, 0, 0] });
    for (let i = -1; i <= 1; i++) kayu(r, [0, 1.32, 0.36], [i * 0.05, 1.5, 0.32], 0.008, 0.02, '#2563eb', 4);
    for (const s of [-1, 1]) {
      kayu(r, [s * 0.09, 0, 0.02], [s * 0.09, 0.42, 0], 0.025, 0.03, '#8a7a5a', 5);
      r.tambah(new THREE.SphereGeometry(0.022, 6, 5), '#111827', { p: [s * 0.085, 1.26, 0.43], gelap: 1 });
    }
    const badan = mesh(r);
    const e = new Rakitan();
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.24;
      const ux = Math.sin(a) * 1.3, uy = Math.cos(a) * 1.3;
      kayu(e, [0, 0, 0], [ux * 0.92, uy * 0.92, 0], 0.03, 0.05, i % 2 ? '#3f9d4c' : '#5bb35a', 4);
      e.tambah(new THREE.SphereGeometry(0.16, 8, 6), '#3aa66a', { p: [ux, uy, 0], s: [1, 1.2, 0.2] }).tambah(new THREE.SphereGeometry(0.09, 8, 6), '#f2c14e', { p: [ux, uy, 0.03], s: [1, 1.1, 0.25], gelap: 1 }).tambah(new THREE.SphereGeometry(0.05, 6, 5), '#1d4ed8', { p: [ux, uy, 0.055], s: [1, 1, 0.3], gelap: 1 });
    }
    const ekor = mesh(e);
    ekor.position.set(0, 0.62, -0.26);
    badan.add(ekor);
    grup.add(badan);
    return { grup, gerak: t => { const buka = 0.55 + 0.45 * Math.sin(t * 0.5); ekor.scale.x = 0.25 + buka * 0.75; ekor.rotation.x = -1.15 + buka * 0.95; badan.rotation.y = Math.sin(t * 0.3) * 0.8 + 0.6; } };
  }
  const elang = jenis === 4;
  const hewan: { badan: THREE.Group; kiri: THREE.Mesh; kanan: THREE.Mesh; f: number }[] = [];
  const jumlah = elang ? 1 : 4;
  for (let n = 0; n < jumlah; n++) {
    const badan = new THREE.Group();
    const r = new Rakitan();
    if (elang) r.tambah(new THREE.CapsuleGeometry(0.2, 0.5, 4, 10), '#7a4a26', { r: [Math.PI / 2, 0, 0] }).tambah(new THREE.SphereGeometry(0.18, 10, 8), '#9a6234', { p: [0, 0.08, 0.5] }).tambah(new THREE.ConeGeometry(0.06, 0.18, 6), '#f2c14e', { p: [0, 0.05, 0.7], r: [Math.PI / 2 + 0.3, 0, 0] }).tambah(new THREE.ConeGeometry(0.07, 0.24, 4), '#3f2513', { p: [0, 0.28, 0.42], r: [-0.8, 0, 0] }).tambah(kotak(0.42, 0.04, 0.5), '#5d3819', { p: [0, 0, -0.56] });
    else r.tambah(new THREE.CapsuleGeometry(0.11, 0.2, 4, 8), '#4a3428', { r: [Math.PI / 2, 0, 0] }).tambah(new THREE.SphereGeometry(0.1, 8, 6), '#7a4b2d', { p: [0, 0.03, 0.24] });
    badan.add(mesh(r));
    const sayap = (s: number) => {
      const b = new THREE.BufferGeometry();
      const p = elang ? 1.35 : 0.75;
      const titik = [0, 0, 0.24, 0, 0, -0.24, p * 0.55, 0.05, 0.3, 0, 0, -0.24, p * 0.55, 0.05, -0.2, p * 0.55, 0.05, 0.3, p * 0.55, 0.05, 0.3, p * 0.55, 0.05, -0.2, p, 0, elang ? -0.12 : -0.28];
      b.setAttribute('position', new THREE.Float32BufferAttribute(titik.map((v, i) => (i % 3 === 0 ? v * s : v)), 3));
      b.computeVertexNormals();
      return mesh(new Rakitan().tambah(b, elang ? '#8a5529' : '#5a4033', { gelap: 0.9 }), true);
    };
    const kiri = sayap(-1), kanan = sayap(1);
    badan.add(kiri, kanan);
    grup.add(badan);
    hewan.push({ badan, kiri, kanan, f: n * 1.7 });
  }
  return {
    grup,
    gerak: t => {
      for (const h of hewan) {
        const kepak = elang ? Math.sin(t * 2.2) * 0.22 + 0.08 : Math.sin(t * 9 + h.f) * 0.75;
        h.kiri.rotation.z = -kepak;
        h.kanan.rotation.z = kepak;
        const a = t * (elang ? 0.42 : 0.75) + h.f;
        const j = elang ? 4.2 : 1.6 + (h.f % 1.2);
        h.badan.position.set(Math.cos(a) * j, Math.sin(a * 1.7) * 0.35 - (elang ? 0 : h.f * 0.12), Math.sin(a) * j * (elang ? 1 : 0.8));
        h.badan.rotation.set(0, -a, elang ? 0.3 : 0.12);
      }
    },
  };
}

const sayapPer = new WeakMap<BahanPulau, THREE.MeshStandardMaterial>();
function bahanSayap(b: BahanPulau): THREE.MeshStandardMaterial {
  let m = sayapPer.get(b);
  if (!m) {
    m = b.padat.clone();
    m.side = THREE.DoubleSide;
    sayapPer.set(b, m);
  }
  return m;
}

export interface CahayaRig { grup: THREE.Group; atur: (titik: { x: number; z: number }[], sampai: boolean, t: number) => void; }
export function createJejakCahaya(): CahayaRig {
  const grup = new THREE.Group();
  const bahan = new THREE.MeshBasicMaterial({ color: '#ffe58a', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const geo = new THREE.CylinderGeometry(0.09, 0.09, 1, 8, 1, true).rotateX(Math.PI / 2);
  const batangCahaya = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(geo, bahan);
    grup.add(m);
    return m;
  });
  return {
    grup,
    atur: (titik, sampai, t) => {
      bahan.color.set(sampai ? '#fff3b0' : '#ffd977');
      bahan.opacity = (sampai ? 0.85 : 0.62) + Math.sin(t * 5) * 0.08;
      batangCahaya.forEach((m, i) => {
        const a = titik[i], b = titik[i + 1];
        m.visible = Boolean(a && b);
        if (!a || !b) return;
        const dx = b.x - a.x, dz = b.z - a.z;
        m.position.set((a.x + b.x) / 2, TINGGI_CAHAYA, (a.z + b.z) / 2);
        m.rotation.y = Math.atan2(dx, dz);
        m.scale.z = Math.hypot(dx, dz);
      });
    },
  };
}
