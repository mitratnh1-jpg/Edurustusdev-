import { KARAKTER_BERSAMA, type KarakterId } from '../karakterBersama';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { petaTinggiDariSegitiga, type PetaTinggi } from './fisikaPulau';
import { TINGGI_ANKEL, BETIS, PAHA } from './gaitPulau';
import {
  GUA,
  type IslandGate,
  type IslandLayout,
  KAWASAN,
  LEBAR_MEDAN,
  PANJANG_MEDAN,
  SEGMEN_X,
  SEGMEN_Z,
  WATER_LEVEL,
  groundHeightAt,
  isOnPathway,
  islandHalfWidthAtZ,
  jarakSungai,
} from './islandWorld';

export interface ExplorerRig {
  group: THREE.Group;
  bayangan: THREE.Mesh;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  eyeGroup: THREE.Group;
  mouth: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  cheekL: THREE.Mesh;
  cheekR: THREE.Mesh;
  scarfTailPivot: THREE.Group;
  scarfTipPivot: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftElbow: THREE.Object3D;
  rightElbow: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftKnee: THREE.Object3D;
  rightKnee: THREE.Object3D;
  leftAnkle: THREE.Object3D;
  rightAnkle: THREE.Object3D;
  coatMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  scarfMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
}

export interface GateRig {
  def: IslandGate;
  group: THREE.Group;
  leftDoor: THREE.Mesh;
  rightDoor: THREE.Mesh;
  runeMat: THREE.MeshStandardMaterial;
  openProgress: number;
}

export interface CheckpointRig {
  missionId: string;
  zoneIndex: number;
  group: THREE.Group;
  gem: THREE.Mesh;
  gemMat: THREE.MeshStandardMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  glowMat: THREE.MeshBasicMaterial;
  solved: boolean;
}

export interface ChestRig {
  group: THREE.Group;
  lidPivot: THREE.Group;
  glowLight: THREE.PointLight;
  openProgress: number;
}

export interface LighthouseRig {
  group: THREE.Group;
  beamPivot: THREE.Group;
}

export interface KunangRig {
  points: THREE.Points;
  update: (dt: number, elapsed: number, cx: number, cy: number, cz: number) => void;
}

function std(color: string, roughness = 0.7, metalness = 0.0, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function sstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function shadowed<T extends THREE.Mesh>(m: T, cast = true, receive = false): T {
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function sphere(r: number, mat: THREE.Material, sx = 1, sy = 1, sz = 1, seg = 16): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, Math.floor(seg * 0.7))), mat);
  m.scale.set(sx, sy, sz);
  return m;
}

function roundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function createGlowTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)'): THREE.CanvasTexture {
  const size = 64;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, outer);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrainTexture(baseHex: string, speckHex: string, maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = speckHex;
    for (let i = 0; i < 420; i++) {
      const px = (i * 73) % size;
      const py = (i * 41 + Math.floor(i / 5) * 19) % size;
      const r = 1 + (i % 3);
      ctx.globalAlpha = 0.04 + (i % 4) * 0.02;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  return tex;
}

export function createContactShadow(radius: number, opacity = 0.34): THREE.Mesh {
  const size = 64;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0, `rgba(10, 22, 34, ${opacity})`);
    grad.addColorStop(1, 'rgba(10, 22, 34, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(cv);
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  return mesh;
}

export function buildIslandTerrain(maxAniso: number): { grup: THREE.Group; texture: THREE.CanvasTexture } {
  const geo = new THREE.PlaneGeometry(LEBAR_MEDAN, PANJANG_MEDAN, SEGMEN_X, SEGMEN_Z);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cSand = new THREE.Color('#f6dfa8');
  const cWetSand = new THREE.Color('#d9bc86');
  const cShallow = new THREE.Color('#8fd3c2');
  const cPath = new THREE.Color('#e3c98f');
  const cStone = new THREE.Color('#c9c1ab');
  const cForest = new THREE.Color('#3f9c50');
  const cGrass = new THREE.Color('#6cc46a');
  const cCave = new THREE.Color('#6d7679');
  const cPeak = new THREE.Color('#7fbf6f');
  const cRock = new THREE.Color('#9aa39f');
  const cMud = new THREE.Color('#a98f63');
  const col = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = groundHeightAt(x, z);
    pos.setY(i, y);

    const bercak = Math.sin(x * 0.55 + z * 0.23) * Math.cos(z * 0.41 - x * 0.17);
    col.copy(cGrass).lerp(cForest, sstep(39, 34, z) * sstep(12, 17, z) * (0.75 + bercak * 0.25));
    col.lerp(cPeak, sstep(-37, -42, z));
    col.lerp(cRock, sstep(-46, -56, z) * (0.35 + 0.35 * bercak));
    const gua = sstep(GUA.zMax + 0.6, GUA.zMax - 0.8, z) * sstep(GUA.zMin - 0.8, GUA.zMin + 0.6, z) * sstep(GUA.dalam + 1.4, GUA.dalam, Math.abs(x));
    col.lerp(cCave, gua);
    const pelataran = sstep(-15, -17, z) * sstep(-37, -35, z) * sstep(9.5, 7.8, Math.abs(x));
    col.lerp(cStone, pelataran * (0.72 + 0.12 * bercak));

    const beachW = Math.max(sstep(39.5, 43, z), sstep(0.32, -0.05, y) * 0.9);
    col.lerp(cSand, Math.min(1, beachW));
    const sungai = jarakSungai(x, z);
    col.lerp(cMud, sstep(5, 3.2, sungai) * 0.8);
    col.lerp(cWetSand, sstep(0.02, -0.3, y));
    col.lerp(cShallow, sstep(-0.35, -1.1, y));

    const sway = Math.sin(z * 0.15) * 0.9;
    const pathW = (1 - sstep(1.5, 2.5, Math.abs(x - sway))) * sstep(-59, -57, z) * sstep(62, 60, z) * sstep(3.3, 4.4, sungai) * (1 - gua * 0.5);
    if (pathW > 0) col.lerp(cPath, pathW * 0.85);

    col.offsetHSL(0, 0, Math.sin(x * 0.9 + z * 0.4) * 0.018 + Math.sin(z * 0.7 - x * 0.3) * 0.018 + bercak * 0.012);
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const texture = createGrainTexture('#ffffff', '#3d3324', maxAniso);
  texture.repeat.set(texture.repeat.x, texture.repeat.y * (PANJANG_MEDAN / 66));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: texture, roughness: 1, metalness: 0 });
  const grup = new THREE.Group();
  const potong = 12;
  const indeks = geo.index as THREE.BufferAttribute;
  for (let k = 0; k < potong; k++) {
    const dari = Math.round((k * SEGMEN_Z) / potong);
    const ke = Math.round(((k + 1) * SEGMEN_Z) / potong);
    const bagian = new THREE.BufferGeometry();
    for (const nama of ['position', 'normal', 'uv', 'color']) bagian.setAttribute(nama, geo.attributes[nama]);
    bagian.setIndex(new THREE.BufferAttribute(indeks.array.slice(dari * SEGMEN_X * 6, ke * SEGMEN_X * 6), 1));
    const zTengah = ((dari + ke) / 2 / SEGMEN_Z - 0.5) * PANJANG_MEDAN;
    bagian.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.5, zTengah), Math.hypot(LEBAR_MEDAN / 2, PANJANG_MEDAN / potong / 2 + 1, 3));
    const mesh = new THREE.Mesh(bagian, mat);
    mesh.receiveShadow = true;
    grup.add(mesh);
  }
  return { grup, texture };
}

export function createWaterDepthTexture(size = 384, extent = 240): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d');
  const foam = new THREE.Color('#e9fbf7');
  const lagoon = new THREE.Color('#62dccc');
  const mid = new THREE.Color('#25b6d4');
  const deepC = new THREE.Color('#0b78b4');
  const c = new THREE.Color();
  const lin = new THREE.Color();
  if (ctx) {
    const img = ctx.createImageData(size, size);
    for (let py = 0; py < size; py++) {
      const z = -extent / 2 + (py / size) * extent;
      for (let px = 0; px < size; px++) {
        const x = -extent / 2 + (px / size) * extent;
        const d = WATER_LEVEL - groundHeightAt(x, z);
        const rad = Math.hypot(x / 22, z / 74);
        c.copy(lagoon).lerp(mid, sstep(0.25, 1.1, d));
        c.lerp(foam, sstep(0.22, -0.05, d) * 0.95);
        c.lerp(deepC, sstep(1.05, 2.3, rad));
        const idx = (py * size + px) * 4;
        lin.copy(c).convertLinearToSRGB();
        img.data[idx] = Math.round(lin.r * 255);
        img.data[idx + 1] = Math.round(lin.g * 255);
        img.data[idx + 2] = Math.round(lin.b * 255);
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSkyDome(sunDir: THREE.Vector3): THREE.Group {
  const group = new THREE.Group();
  const geo = new THREE.SphereGeometry(160, 32, 18);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const horizon = new THREE.Color('#e3f5fb');
  const mid = new THREE.Color('#9edbf5');
  const top = new THREE.Color('#4aa6ea');
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = Math.max(0, pos.getY(i) / 160);
    if (t < 0.35) c.copy(horizon).lerp(mid, sstep(0, 0.35, t));
    else c.copy(mid).lerp(top, sstep(0.35, 1, t));
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const dome = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }),
  );
  dome.renderOrder = -2;
  group.add(dome);

  const glow = createGlowTexture('rgba(255,248,214,1)', 'rgba(255,230,160,0)');
  const sun = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glow,
      color: '#fff3c4',
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    }),
  );
  sun.scale.setScalar(52);
  sun.position.copy(sunDir).normalize().multiplyScalar(145);
  sun.renderOrder = -1;
  group.add(sun);
  return group;
}

export function createCloud(seed: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.28,
    roughness: 1,
    metalness: 0,
    transparent: true,
    opacity: 0.94,
  });
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 2.1],
    [2.1, -0.3, 0.2, 1.6],
    [-2.0, -0.35, -0.1, 1.5],
    [0.9, 0.55, -0.4, 1.4],
    [-0.9, 0.35, 0.5, 1.2],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    m.position.set(x, y, z);
    m.scale.y = 0.72;
    m.scale.x = 1 + hash(seed + i) * 0.12;
    g.add(m);
  });
  g.scale.setScalar(1.0 + hash(seed) * 0.8);
  return g;
}

export function createKunangKunang(count = 70): KunangRig {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = hash(i + 1) * 36 - 18;
    seeds[i * 4 + 1] = hash(i + 101) * 5;
    seeds[i * 4 + 2] = hash(i + 201) * 36 - 18;
    seeds[i * 4 + 3] = 0.4 + hash(i + 301) * 0.9;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const tex = createGlowTexture('rgba(255,255,255,1)', 'rgba(255,255,255,0)');
  const mat = new THREE.PointsMaterial({
    map: tex,
    color: '#fff3b8',
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  const update = (_dt: number, elapsed: number, cx: number, cy: number, cz: number) => {
    const arr = geo.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const sx = seeds[i * 4];
      const sy = seeds[i * 4 + 1];
      const sz = seeds[i * 4 + 2];
      const sp = seeds[i * 4 + 3];
      let wx = ((sx + elapsed * 0.35 * sp + 18) % 36) - 18;
      if (wx < -18) wx += 36;
      const wy = (sy + elapsed * 0.28 * sp) % 5;
      let wz = ((sz + Math.sin(elapsed * 0.4 * sp + i) * 1.2 + 18) % 36) - 18;
      if (wz < -18) wz += 36;
      arr[i * 3] = cx + wx + Math.sin(elapsed * sp + i) * 0.4;
      arr[i * 3 + 1] = cy + 0.4 + wy;
      arr[i * 3 + 2] = cz + wz;
    }
    geo.attributes.position.needsUpdate = true;
  };
  update(0, 0, 0, 0, 0);
  return { points, update };
}

export function createExplorerModel(
  coatHex: string, scarfHex: string, hatHex: string,
  options: { skinTone?: 'cerah' | 'kuning-langsat' | 'sawo-matang' | 'gelap'; ageGroup?: 'sd' | 'smp' | 'sma-smk'; gender?: 'laki' | 'perempuan'; karakter?: KarakterId } = {},
): ExplorerRig {
  const kb = options.karakter ? KARAKTER_BERSAMA[options.karakter] : null;
  if (kb) { coatHex = kb.baju; scarfHex = kb.bajuGaris; options = { ...options, gender: kb.gender }; }
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);
  const bayangan = createContactShadow(0.74, 0.4);
  group.add(bayangan);

  const skinColors = { cerah: '#ffe6d2', 'kuning-langsat': '#f6d2ad', 'sawo-matang': '#c98e62', gelap: '#8d5a3b' } as const;
  const skinMat = std(skinColors[options.skinTone || 'sawo-matang'], 0.62);
  const hairMat = std(kb ? kb.rambut : options.gender === 'perempuan' ? '#3d1e16' : '#2d2019', 0.88);
  const aksenMat = std(kb ? kb.aksen : scarfHex, 0.5);
  const coatMat = std(coatHex, 0.68, 0.02);
  const scarfMat = std(scarfHex, 0.58);
  const hatMat = std(hatHex, 0.74, 0.02);
  const pantMat = std(kb ? kb.baju : '#314159', 0.84);
  const bootMat = std('#5c3012', 0.5, 0.05);
  const soleMat = std('#1e1b18', 0.9);
  const packMat = std('#b4541a', 0.72);
  const rollMat = std('#0f766e', 0.78);
  const buckleMat = std('#fbbf24', 0.24, 0.82);
  const strapMat = std('#5a2f12', 0.78);
  const eyeMat = std('#181326', 0.16, 0.08);
  const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const cheekMat = std('#ff98a6', 0.82);
  const mouthMat = new THREE.MeshBasicMaterial({ color: '#8a3b32' });

  const makeLeg = (xSign: number) => {
    const hip = new THREE.Group();
    hip.position.set(xSign * 0.135, 0.58, 0);
    const thigh = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.092, 0.13, 4, 10), pantMat));
    thigh.position.y = -0.12;
    const knee = new THREE.Group();
    knee.position.set(0, -PAHA, 0);
    const shin = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.12, 4, 10), pantMat));
    shin.position.y = -0.11;
    const ankle = new THREE.Group();
    ankle.position.set(0, -BETIS, 0);
    const boot = shadowed(sphere(0.122, bootMat, 1, 0.68, 1.38, 14));
    boot.position.set(0, 0, 0.05);
    const sole = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.04, 0.29, 2, 0.015), soleMat);
    sole.position.set(0, 0.02 - TINGGI_ANKEL, 0.05);
    ankle.add(boot, sole);
    knee.add(shin, ankle);
    hip.add(thigh, knee);
    return { hip, knee, ankle };
  };

  const legLeft = makeLeg(-1);
  const legRight = makeLeg(1);

  const torso = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.32, 6, 16), coatMat));
  torso.position.y = 0.92;
  torso.scale.set(1.02, 1, 0.82);

  const smallSphereGeo = new THREE.SphereGeometry(1, 10, 8);
  const chestButtons1 = new THREE.Mesh(smallSphereGeo, buckleMat);
  chestButtons1.scale.setScalar(0.032);
  chestButtons1.position.set(0, 0.98, 0.22);
  const chestButtons2 = chestButtons1.clone();
  chestButtons2.position.y = 0.86;

  const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.018, 12), buckleMat);
  badge.rotation.x = Math.PI / 2;
  badge.position.set(-0.12, 1.02, 0.215);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.268, 0.03, 8, 24), strapMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.75;
  belt.scale.set(1.02, 0.82, 1);

  const beltBuckle = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.085, 0.045, 2, 0.015), buckleMat);
  beltBuckle.position.set(0, 0.75, 0.225);

  const strapL = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.38, 3, 6), strapMat);
  strapL.position.set(-0.15, 0.98, 0.16);
  strapL.rotation.z = -0.08;
  const strapR = strapL.clone();
  strapR.position.x = 0.15;
  strapR.rotation.z = 0.08;

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.078, 10, 22), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.21;

  const scarfTailPivot = new THREE.Group();
  scarfTailPivot.position.set(0.13, 1.18, -0.18);
  const scarfSeg1 = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.16, 4, 8), scarfMat));
  scarfSeg1.position.set(0, -0.11, -0.04);
  scarfSeg1.rotation.x = 0.38;
  const scarfTipPivot = new THREE.Group();
  scarfTipPivot.position.set(0, -0.22, -0.09);
  const scarfSeg2 = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.15, 4, 8), scarfMat));
  scarfSeg2.position.set(0, -0.1, -0.04);
  scarfSeg2.rotation.x = 0.42;
  scarfTipPivot.add(scarfSeg2);
  scarfTailPivot.add(scarfSeg1, scarfTipPivot);

  const backpack = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.46, 0.24, 4, 0.1), packMat));
  backpack.position.set(0, 0.94, -0.27);
  const packFlap = new THREE.Mesh(new RoundedBoxGeometry(0.35, 0.16, 0.26, 3, 0.06), packMat);
  packFlap.position.set(0, 1.09, -0.27);
  const packBuckle = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.08, 0.04, 2, 0.015), buckleMat);
  packBuckle.position.set(0, 1.02, -0.4);
  const bedroll = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 12), rollMat));
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 1.22, -0.27);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.28, 0);
  headGroup.scale.setScalar(options.ageGroup === 'sd' ? 1.13 : options.ageGroup === 'smp' ? 1.07 : 1);
  group.scale.setScalar(options.ageGroup === 'sd' ? 0.93 : options.ageGroup === 'smp' ? 0.97 : 1);

  const head = shadowed(sphere(0.34, skinMat, 1, 0.94, 1, 24));
  head.position.y = 0.26;

  const earL = sphere(0.078, skinMat, 0.75, 1, 0.7, 10);
  earL.position.set(-0.33, 0.25, 0);
  const earR = earL.clone();
  earR.position.x = 0.33;

  const hairBack = shadowed(sphere(0.32, hairMat, 1.02, 0.85, 0.92, 16));
  hairBack.position.set(0, 0.34, -0.06);
  const bangL = new THREE.Mesh(smallSphereGeo, hairMat);
  bangL.scale.set(0.11, 0.07, 0.08);
  bangL.position.set(-0.14, 0.42, 0.26);
  const bangR = bangL.clone();
  bangR.position.x = 0.14;
  if (options.gender === 'perempuan' && kb?.id !== 'dina') {
    const ponytail = shadowed(sphere(0.15, hairMat, 0.78, 1.55, 0.9, 12));
    ponytail.position.set(-0.2, 0.08, -0.27);
    ponytail.rotation.z = -0.22;
    headGroup.add(ponytail);
    if (kb) {
      const ikat = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 8, 16), aksenMat);
      ikat.position.set(-0.17, 0.27, -0.27);
      ikat.rotation.y = Math.PI / 2;
      headGroup.add(ikat);
    }
  }
  if (kb) {
    const atas = shadowed(sphere(0.335, hairMat, 1.03, 0.62, 1.0, 18));
    atas.position.set(0, 0.47, -0.02);
    headGroup.add(atas);
    if (kb.id === 'arka') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const duri = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 6), hairMat));
        duri.position.set(Math.cos(a) * 0.2, 0.62, Math.sin(a) * 0.2 - 0.02);
        duri.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
        headGroup.add(duri);
      }
    } else if (kb.id === 'rutu') {
      const tufts: Array<[number, number, number]> = [[-0.16, 0.6, 0.12], [0.02, 0.66, 0.16], [0.18, 0.6, 0.1], [0.08, 0.64, -0.14]];
      for (const [x, y, z] of tufts) {
        const t = shadowed(sphere(0.11, hairMat, 1, 0.7, 1, 10));
        t.position.set(x, y, z);
        headGroup.add(t);
      }
    } else if (kb.id === 'dina') {
      for (const sx of [-1, 1]) {
        const sisi = shadowed(sphere(0.17, hairMat, 0.85, 1.5, 0.95, 12));
        sisi.position.set(sx * 0.3, 0.12, -0.04);
        headGroup.add(sisi);
      }
      const bando = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 28, Math.PI), aksenMat);
      bando.position.set(0, 0.3, 0.02);
      bando.rotation.x = -0.35;
      headGroup.add(bando);
    }
  }

  const eyeGroup = new THREE.Group();
  eyeGroup.position.set(0, 0.27, 0.3);
  const eyeL = sphere(0.062, eyeMat, 1, 1.26, 0.6, 12);
  eyeL.position.set(-0.115, 0, 0);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.115;
  const shineL = sphere(0.021, shineMat, 1, 1, 1, 8);
  shineL.position.set(-0.098, 0.025, 0.036);
  const shineR = shineL.clone();
  shineR.position.x = 0.132;
  eyeGroup.add(eyeL, eyeR, shineL, shineR);

  const browL = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.024, 0.024, 1, 0.01), hairMat);
  browL.position.set(-0.115, 0.375, 0.305);
  browL.rotation.z = 0.08;
  const browR = browL.clone();
  browR.position.x = 0.115;
  browR.rotation.z = -0.08;

  const cheekL = sphere(0.056, cheekMat, 1, 0.65, 0.4, 10);
  cheekL.position.set(-0.2, 0.18, 0.27);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.2;

  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 12, Math.PI), mouthMat);
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.18, 0.326);

  const crown = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hatMat));
  crown.position.y = 0.41;
  crown.scale.y = 0.88;
  const brim = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.51, 0.51, 0.04, 32), hatMat));
  brim.position.y = 0.42;
  const brimEdge = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.03, 8, 32), hatMat);
  brimEdge.rotation.x = Math.PI / 2;
  brimEdge.position.y = 0.42;
  const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 28), scarfMat);
  hatBand.rotation.x = Math.PI / 2;
  hatBand.position.y = 0.46;
  const hatBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), buckleMat);
  hatBadge.rotation.x = Math.PI / 2;
  hatBadge.position.set(0.11, 0.47, 0.325);

  headGroup.add(
    head, earL, earR, hairBack, bangL, bangR,
    eyeGroup, browL, browR, cheekL, cheekR, mouth,
  );
  if (!kb) headGroup.add(crown, brim, brimEdge, hatBand, hatBadge);

  const makeArm = (xSign: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xSign * 0.35, 1.13, 0);
    const upper = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.13, 4, 10), coatMat));
    upper.position.y = -0.1;
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.21, 0);
    const fore = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.12, 4, 10), coatMat));
    fore.position.y = -0.09;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 6, 14), scarfMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.18;
    const hand = sphere(0.082, skinMat, 1, 1, 1, 12);
    hand.position.y = -0.23;
    elbow.add(fore, cuff, hand);
    shoulder.add(upper, elbow);
    return { shoulder, elbow };
  };

  const armLeft = makeArm(-1);
  const armRight = makeArm(1);

  group.add(legLeft.hip, legRight.hip);
  bodyGroup.add(
    torso, chestButtons1, chestButtons2, badge,
    belt, beltBuckle, strapL, strapR, scarf, scarfTailPivot,
    backpack, packFlap, packBuckle, bedroll,
    headGroup, armLeft.shoulder, armRight.shoulder,
  );
  return {
    group,
    bayangan,
    bodyGroup,
    headGroup,
    eyeGroup,
    mouth,
    browL,
    browR,
    cheekL,
    cheekR,
    scarfTailPivot,
    scarfTipPivot,
    leftArm: armLeft.shoulder,
    rightArm: armRight.shoulder,
    leftElbow: armLeft.elbow,
    rightElbow: armRight.elbow,
    leftLeg: legLeft.hip,
    rightLeg: legRight.hip,
    leftKnee: legLeft.knee,
    rightKnee: legRight.knee,
    leftAnkle: legLeft.ankle,
    rightAnkle: legRight.ankle,
    coatMat,
    skinMat,
    scarfMat,
    hatMat,
  };
}

let palmTrunkGeo: THREE.TubeGeometry | null = null;
let palmFrondGeo: THREE.PlaneGeometry | null = null;
const PALM_CROWN = new THREE.Vector3(0.85, 3.95, 0);

export function resetPalmGeometryCache(): void {
  palmTrunkGeo = null;
  palmFrondGeo = null;
}

function getPalmGeometries(): { trunk: THREE.TubeGeometry; frond: THREE.PlaneGeometry } {
  if (!palmTrunkGeo) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.1, 1.4, 0),
      new THREE.Vector3(0.45, 2.8, 0),
      PALM_CROWN.clone(),
    ]);
    const tubular = 14;
    const radial = 8;
    const trunk = new THREE.TubeGeometry(curve, tubular, 0.22, radial, false);
    const pos = trunk.attributes.position;
    const c = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const ring = Math.floor(i / (radial + 1));
      const t = ring / tubular;
      curve.getPointAt(t, c);
      p.fromBufferAttribute(pos, i).sub(c).multiplyScalar(THREE.MathUtils.lerp(1.3, 0.72, t)).add(c);
      pos.setXYZ(i, p.x, p.y, p.z);
    }
    trunk.computeVertexNormals();
    palmTrunkGeo = trunk;
  }
  if (!palmFrondGeo) {
    const L = 2.7;
    const frond = new THREE.PlaneGeometry(1, 1, 2, 10);
    const pos = frond.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const t = pos.getY(i) + 0.5;
      const w = 0.42 * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * t)));
      const x = t * L;
      const y = Math.sin(t * 1.6) * 0.55 - t * t * 1.15 - Math.abs(u * 2) * w * 0.45;
      const z = u * 2 * w;
      pos.setXYZ(i, x, y, z);
    }
    frond.computeVertexNormals();
    palmFrondGeo = frond;
  }
  return { trunk: palmTrunkGeo, frond: palmFrondGeo };
}

export function createPalms(trees: IslandLayout['trees'], bahan: THREE.Material): THREE.InstancedMesh {
  const { trunk, frond } = getPalmGeometries();
  const bagian: THREE.BufferGeometry[] = [];
  const isi = (asal: THREE.BufferGeometry, warna: string) => {
    const geo = asal.index ? asal.toNonIndexed() : asal.clone();
    geo.deleteAttribute('uv');
    const c = new THREE.Color(warna);
    const n = geo.attributes.position.count;
    const w = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(w, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(w, 3));
    bagian.push(geo);
    return geo;
  };
  isi(trunk, '#a9713f');
  const d = new THREE.Object3D();
  for (let f = 0; f < 8; f++) {
    d.position.copy(PALM_CROWN).y += 0.08;
    d.rotation.set(0, f * (Math.PI / 4) + hash(f + 3) * 0.25, (hash(f * 3 + 1) - 0.5) * 0.25 + 0.1);
    d.scale.setScalar(0.85 + hash(f + 11) * 0.3);
    d.updateMatrix();
    isi(frond, f % 2 ? '#52cf7a' : '#2fae5e').applyMatrix4(d.matrix);
  }
  for (let c = 0; c < 3; c++) {
    const a = c * ((Math.PI * 2) / 3) + 0.5;
    isi(new THREE.SphereGeometry(0.17, 8, 6), '#6b3f1d').translate(PALM_CROWN.x + Math.cos(a) * 0.2, PALM_CROWN.y - 0.14, Math.sin(a) * 0.2);
  }
  const geo = mergeGeometries(bagian);
  bagian.forEach(b => b.dispose());
  const mesh = new THREE.InstancedMesh(geo, bahan, Math.max(1, trees.length));
  trees.forEach((t, i) => {
    d.position.set(t.x, groundHeightAt(t.x, t.z), t.z);
    d.rotation.set(0, t.rot, 0);
    d.scale.setScalar(t.scale);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.count = trees.length;
  mesh.castShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createBayangan(titik: { x: number; z: number; r: number }[]): THREE.InstancedMesh {
  const contoh = createContactShadow(1, 0.24);
  const mesh = new THREE.InstancedMesh(contoh.geometry, contoh.material, Math.max(1, titik.length));
  const d = new THREE.Object3D();
  titik.forEach((t, i) => {
    d.position.set(t.x, groundHeightAt(t.x, t.z) + 0.04, t.z);
    d.rotation.copy(contoh.rotation);
    d.scale.setScalar(t.r);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.count = titik.length;
  mesh.renderOrder = contoh.renderOrder;
  mesh.computeBoundingSphere();
  return mesh;
}

function gumpalanBatu(radius: number, seed: number, warna: string, s: [number, number, number], p: [number, number, number]): THREE.BufferGeometry {
  let geo: THREE.BufferGeometry = new THREE.IcosahedronGeometry(radius, 2);
  geo.deleteAttribute('normal');
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo, 1e-4);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = Math.sin(v.x * 3.1 + seed) * Math.cos(v.z * 2.7 + v.x * 1.3) * 0.14 + Math.sin(v.y * 4.3 + seed * 2) * 0.06;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.scale(...s).translate(...p);
  geo.computeVertexNormals();
  const c = new THREE.Color(warna);
  const warnaTitik = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) c.toArray(warnaTitik, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(warnaTitik, 3));
  return geo;
}

export function geometriBatu(): THREE.BufferGeometry {
  const bagian = [
    gumpalanBatu(1.05, 1.3, '#8b95a3', [1.2, 0.74, 1], [0, 0.42, 0]),
    gumpalanBatu(0.6, 4.1, '#a3adb8', [1, 1, 1], [0.7, 0.27, 0.42]),
    gumpalanBatu(0.5, 2.2, '#4fa35c', [1.2, 0.4, 1], [-0.25, 0.92, -0.1]),
  ];
  const geo = mergeGeometries(bagian);
  bagian.forEach(b => b.dispose());
  return geo;
}

export function petaTinggiBatu(geo: THREE.BufferGeometry): PetaTinggi {
  return petaTinggiDariSegitiga(geo.attributes.position.array, geo.index!.array, 1.55);
}

export function createRocks(rocks: IslandLayout['rocks'], geo: THREE.BufferGeometry): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geo, std('#ffffff', 0.9, 0.02, { vertexColors: true }), Math.max(1, rocks.length));
  const d = new THREE.Object3D();
  rocks.forEach((r, i) => {
    d.position.set(r.x, groundHeightAt(r.x, r.z) - 0.08, r.z);
    d.rotation.y = r.rot;
    d.scale.setScalar(r.scale);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.count = rocks.length;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createCrate(sisi: number): THREE.Group {
  const g = new THREE.Group();
  const kayu = std('#b9803f', 0.78, 0.02);
  const rangka = std('#7a4a20', 0.8, 0.02);
  const isi = shadowed(new THREE.Mesh(new RoundedBoxGeometry(sisi * 0.94, sisi * 0.94, sisi * 0.94, 2, 0.03), kayu), true, true);
  isi.position.y = sisi / 2;
  const bilah: THREE.BufferGeometry[] = [];
  const t = sisi * 0.13;
  const e = sisi / 2 - t / 2;
  for (const a of [-e, e]) for (const b of [-e, e]) {
    bilah.push(new THREE.BoxGeometry(sisi, t, t).translate(0, a, b));
    bilah.push(new THREE.BoxGeometry(t, sisi, t).translate(a, 0, b));
    bilah.push(new THREE.BoxGeometry(t, t, sisi).translate(a, b, 0));
  }
  const kerangka = shadowed(new THREE.Mesh(mergeGeometries(bilah), rangka), true, true);
  bilah.forEach(x => x.dispose());
  kerangka.position.y = sisi / 2;
  g.add(isi, kerangka);
  return g;
}

export function createRuinPillar(scale: number, rot: number): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = rot;
  g.scale.setScalar(scale);
  const stone = std('#d6cdb8', 0.88, 0.02);
  const stoneDark = std('#bdb39b', 0.9, 0.02);
  const moss = std('#5aa163', 0.9);

  const plinth = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.5, 1.25, 4, 0.16), stoneDark), true, true);
  plinth.position.y = 0.25;
  const shaft = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 2.3, 20), stone));
  shaft.position.y = 1.55;
  const ringLow = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.07, 8, 24), stoneDark);
  ringLow.rotation.x = Math.PI / 2;
  ringLow.position.y = 0.58;
  const ringHigh = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.07, 8, 24), stoneDark);
  ringHigh.rotation.x = Math.PI / 2;
  ringHigh.position.y = 2.62;
  const cap = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.34, 1.1, 4, 0.14), stoneDark));
  cap.position.y = 2.88;
  const mossTop = sphere(0.5, moss, 1.1, 0.42, 1.0, 10);
  mossTop.position.set(0.08, 3.05, 0);
  const mossLow = sphere(0.3, moss, 1, 0.6, 1, 12);
  mossLow.position.set(0.3, 0.55, 0.28);
  g.add(plinth, shaft, ringLow, ringHigh, cap, mossTop, mossLow);
  return g;
}

export function createBushInstanced(bushes: IslandLayout['bushes']): THREE.InstancedMesh {
  const geo = new THREE.SphereGeometry(0.6, 14, 10);
  const mat = std('#ffffff', 0.78);
  const PER = 3;
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, bushes.length * PER));
  const dummy = new THREE.Object3D();
  const baseColor = new THREE.Color('#38b25f');
  const col = new THREE.Color();
  const offs: [number, number, number, number][] = [
    [0, 0, 0, 1],
    [0.5, 0.05, 0.25, 0.72],
    [-0.42, 0.02, -0.2, 0.78],
  ];
  bushes.forEach((b, i) => {
    for (let k = 0; k < PER; k++) {
      const [ox, oy, oz, os] = offs[k];
      const x = b.x + ox * b.scale;
      const z = b.z + oz * b.scale;
      const s = b.scale * os;
      dummy.position.set(x, groundHeightAt(x, z) + 0.28 * s + oy, z);
      dummy.rotation.set(0, i * 1.1 + k, 0);
      dummy.scale.set(s * 1.15, s * 0.82, s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i * PER + k, dummy.matrix);
      col.copy(baseColor).offsetHSL(k * 0.012, 0, b.tint + k * 0.015 - 0.02);
      mesh.setColorAt(i * PER + k, col);
    }
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export function createGrassAndFlowers(bushes: IslandLayout['bushes'], bab: number): THREE.Group {
  const { awal, akhir } = KAWASAN[bab];
  const group = new THREE.Group();

  const tuftGeo = new THREE.ConeGeometry(0.09, 0.55, 5);
  tuftGeo.translate(0, 0.27, 0);
  const tuftMat = std('#ffffff', 0.85);
  const TUFTS = bab === 1 ? 170 : 110;
  const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, TUFTS * 3);
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  let n = 0;
  for (let i = 0; i < TUFTS && n < TUFTS * 3; i++) {
    const z = akhir + hash(i + 7 + bab * 997) * (Math.min(awal, 60) - akhir);
    const hw = islandHalfWidthAtZ(z) - 1.2;
    const x = (hash(i + 501 + bab * 991) * 2 - 1) * hw;
    const y = groundHeightAt(x, z);
    if (y < 0.12 || isOnPathway(x, z) || (z > 41 && Math.abs(x) < 8) || jarakSungai(x, z) < 3.9 || (z < GUA.zMax + 0.6 && z > GUA.zMin - 0.6) || (Math.abs(x) < 8.4 && z < -14 && z > -37)) continue;
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 0.1;
      d.position.set(x + ox, y - 0.02, z + (k % 2) * 0.06);
      d.rotation.set((hash(i * 3 + k) - 0.5) * 0.5, hash(i + k) * 6, (hash(i * 5 + k) - 0.5) * 0.5);
      const s = 0.7 + hash(i + k * 13) * 0.8;
      d.scale.set(1, s, 1);
      d.updateMatrix();
      tufts.setMatrixAt(n, d.matrix);
      c.set('#3fb561').offsetHSL((hash(i + k) - 0.5) * 0.04, 0, (hash(i * 2 + k) - 0.5) * 0.12);
      tufts.setColorAt(n, c);
      n++;
    }
  }
  tufts.count = n;
  tufts.instanceMatrix.needsUpdate = true;
  if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
  tufts.computeBoundingSphere();
  group.add(tufts);

  const palette = ['#ff7eb6', '#ffd23f', '#ffffff', '#ff9f5a', '#b794f6'];
  const flowerGeo = new THREE.SphereGeometry(0.1, 8, 6);
  const flowers = new THREE.InstancedMesh(flowerGeo, std('#ffffff', 0.6, 0, { emissive: '#ffffff', emissiveIntensity: 0.05 }), Math.max(1, bushes.length * 3));
  let f = 0;
  bushes.forEach((b, i) => {
    for (let k = 0; k < 3; k++) {
      const a = hash(i * 9 + k) * Math.PI * 2;
      const r = 0.8 * b.scale + hash(i + k * 31) * 0.5;
      const x = b.x + Math.cos(a) * r;
      const z = b.z + Math.sin(a) * r;
      const y = groundHeightAt(x, z);
      if (y < 0.15 || isOnPathway(x, z)) continue;
      d.position.set(x, y + 0.14, z);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(0.8 + hash(i + k) * 0.6);
      d.updateMatrix();
      flowers.setMatrixAt(f, d.matrix);
      c.set(palette[(i + k) % palette.length]);
      flowers.setColorAt(f, c);
      f++;
    }
  });
  flowers.count = f;
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  flowers.computeBoundingSphere();
  group.add(flowers);
  return group;
}

export function createZoneGate(def: IslandGate): GateRig {
  const group = new THREE.Group();
  const y = groundHeightAt(0, def.z);
  group.position.set(0, y, def.z);

  const stoneMat = std('#b9c0cb', 0.85, 0.03);
  const trimMat = std('#e4d9c0', 0.78, 0.03);
  const woodMat = std('#8a4a1f', 0.6, 0.06);
  const goldMat = std('#f6b73c', 0.28, 0.85);
  const lampMat = std('#ffe9a8', 0.3, 0, { emissive: '#ffcf5a', emissiveIntensity: 0.9 });
  const runeMat = std('#f59e0b', 0.2, 0.35, { emissive: '#f59e0b', emissiveIntensity: 0.8 });

  const sideX = def.halfWidth + 0.55;
  const cols: THREE.Object3D[] = [];
  for (const sx of [-1, 1]) {
    const col = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 4.4, 24), stoneMat));
    col.position.set(sx * sideX, 2.2, 0);
    const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.0, 0.6, 24), trimMat), true, true);
    base.position.set(sx * sideX, 0.3, 0);
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.08, 8, 24), trimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.set(sx * sideX, 0.65, 0);
    const capital = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.62, 0.5, 24), trimMat));
    capital.position.set(sx * sideX, 4.55, 0);
    const lamp = sphere(0.3, lampMat, 1, 1, 1, 14);
    lamp.position.set(sx * sideX, 5.05, 0);
    cols.push(col, base, baseRing, capital, lamp);
  }

  const lintel = shadowed(new THREE.Mesh(new RoundedBoxGeometry(def.halfWidth * 2 + 2.8, 1.05, 1.4, 5, 0.32), trimMat));
  lintel.position.set(0, 4.5, 0);

  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.08, 10, 24), goldMat);
  bezel.position.set(0, 4.5, 0.72);
  const rune = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), runeMat);
  rune.position.set(0, 4.5, 0.78);

  const doorW = def.halfWidth - 0.1;
  const doorShape = roundedRectShape(doorW, 3.9, 0.35);
  const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 8,
  });
  doorGeo.center();
  const makeDoor = (sign: number): THREE.Mesh => {
    const door = shadowed(new THREE.Mesh(doorGeo, woodMat));
    door.position.set(sign * (doorW / 2), 1.95, 0);
    const bandA = new THREE.Mesh(new RoundedBoxGeometry(doorW - 0.2, 0.14, 0.1, 2, 0.04), goldMat);
    bandA.position.set(0, 1.0, 0.2);
    const bandB = bandA.clone();
    bandB.position.y = -1.0;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.035, 8, 18), goldMat);
    handle.position.set(-sign * (doorW / 2 - 0.5), 0, 0.22);
    door.add(bandA, bandB, handle);
    return door;
  };
  const leftDoor = makeDoor(-1);
  const rightDoor = makeDoor(1);

  group.add(...cols, lintel, bezel, rune, leftDoor, rightDoor);
  return { def, group, leftDoor, rightDoor, runeMat, openProgress: 0 };
}

export function createCheckpointBeacon(missionId: string, zoneIndex: number, x: number, z: number, accent: string): CheckpointRig {
  const group = new THREE.Group();
  group.position.set(x, groundHeightAt(x, z), z);

  const stoneMat = std('#eef2f7', 0.7, 0.04);
  const brassMat = std('#f6b73c', 0.28, 0.85);
  const gemMat = std(accent, 0.12, 0.25, { emissive: accent, emissiveIntensity: 0.7 });

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.34, 28), stoneMat), true, true);
  base.position.y = 0.17;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.09, 10, 28), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.42;
  const pillar = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.7, 20), stoneMat));
  pillar.position.y = 0.8;
  const cup = shadowed(sphere(0.46, brassMat, 1, 0.55, 1, 18));
  cup.position.y = 1.2;

  const gem = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), gemMat));
  gem.position.y = 1.95;

  const ringMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.72, 48), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;

  const glowMat = new THREE.MeshBasicMaterial({
    map: createGlowTexture('rgba(255,255,255,0.9)', 'rgba(255,255,255,0)'),
    color: accent,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.08;

  group.add(base, collar, pillar, cup, gem, glow, ring);
  return { missionId, zoneIndex, group, gem, gemMat, ring, ringMat, glowMat, solved: false };
}

export function createLighthouse(x: number, z: number): LighthouseRig {
  const group = new THREE.Group();
  group.position.set(x, groundHeightAt(x, z), z);

  const whiteMat = std('#fbfdff', 0.65, 0.02);
  const redMat = std('#e5484d', 0.6, 0.03);
  const darkMat = std('#2a3648', 0.45, 0.5);
  const glassMat = std('#fff0a0', 0.15, 0.2, { emissive: '#ffcf3a', emissiveIntensity: 1.0 });

  const base = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.8, 1.2, 28), darkMat), true, true);
  base.position.y = 0.6;

  const segHeights = [2.2, 2.1, 2.0, 1.8];
  let curY = 1.2;
  segHeights.forEach((h, i) => {
    const rBot = 2.0 - i * 0.22;
    const rTop = 1.78 - i * 0.22;
    const seg = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 28), i % 2 === 0 ? whiteMat : redMat));
    seg.position.y = curY + h / 2;
    group.add(seg);
    curY += h;
  });

  const win = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.4, 4, 10), glassMat);
  win.position.set(0, 3.3, 1.78);
  const door = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.7, 4, 12), std('#7a4120', 0.6)));
  door.position.set(0, 1.9, 2.05);
  door.scale.z = 0.35;

  const deck = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.45, 0.3, 28), darkMat));
  deck.position.y = curY + 0.15;
  const rail = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.06, 8, 32), redMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = curY + 0.7;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.25, 20), glassMat);
  lantern.position.y = curY + 0.92;
  const roof = shadowed(new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.45, 24), redMat));
  roof.position.y = curY + 2.25;
  const roofKnob = sphere(0.2, std('#f6b73c', 0.3, 0.8), 1, 1, 1, 10);
  roofKnob.position.y = curY + 3.05;

  const beamPivot = new THREE.Group();
  beamPivot.position.y = curY + 0.92;
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fff0a0',
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 13, 24, 1, true), beamMat);
  beam.rotation.z = -Math.PI / 2;
  beam.position.x = 6.8;
  beamPivot.add(beam);

  group.add(base, win, door, deck, rail, lantern, roof, roofKnob, beamPivot);
  return { group, beamPivot };
}

export function createTreasureChest(x: number, z: number): ChestRig {
  const group = new THREE.Group();
  group.position.set(x, groundHeightAt(x, z), z);
  group.add(createContactShadow(1.2, 0.36));

  const woodMat = std('#a9551f', 0.6, 0.05);
  const goldMat = std('#f6b73c', 0.22, 0.9);
  const coinMat = std('#ffe066', 0.2, 0.9, { emissive: '#f59e0b', emissiveIntensity: 0.5 });

  const body = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.8, 1.05, 5, 0.18), woodMat));
  body.position.y = 0.4;
  const bandL = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.86, 1.12, 3, 0.05), goldMat);
  bandL.position.set(-0.55, 0.42, 0);
  const bandR = bandL.clone();
  bandR.position.x = 0.55;

  const coins = sphere(0.7, coinMat, 1.1, 0.22, 0.72, 18);
  coins.position.y = 0.8;

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.8, -0.52);
  const lid = shadowed(new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.46, 1.08, 6, 0.22), woodMat));
  lid.position.set(0, 0.2, 0.52);
  const lidBandL = bandL.clone();
  lidBandL.scale.set(1, 0.55, 1);
  lidBandL.position.set(-0.55, 0.22, 0.52);
  const lidBandR = lidBandL.clone();
  lidBandR.position.x = 0.55;
  const clasp = sphere(0.1, goldMat, 1, 1.2, 0.8, 12);
  clasp.position.set(0, 0.08, 1.06);
  lidPivot.add(lid, lidBandL, lidBandR, clasp);

  const glowLight = new THREE.PointLight('#fde047', 0, 8);
  glowLight.position.y = 1.4;

  group.add(body, bandL, bandR, coins, lidPivot, glowLight);
  return { group, lidPivot, glowLight, openProgress: 0 };
}

export function createPierAndBoat(): { pier: THREE.Group; boat: THREE.Group } {
  const pier = new THREE.Group();
  const woodMat = std('#b57c46', 0.8, 0.02);
  const postMat = std('#6b4423', 0.9);
  const plankGeo = new RoundedBoxGeometry(3.2, 0.16, 1.12, 3, 0.06);
  const postGeo = new THREE.CylinderGeometry(0.16, 0.18, 2.2, 12);
  for (let i = 0; i < 6; i++) {
    const plank = shadowed(new THREE.Mesh(plankGeo, woodMat), true, true);
    plank.position.set(0, 0.22, 63.2 + i * 1.25);
    pier.add(plank);
    if (i % 2 === 0 || i === 5) {
      for (const sx of [-1.35, 1.35]) {
        const post = shadowed(new THREE.Mesh(postGeo, postMat));
        post.position.set(sx, -0.35, 63.2 + i * 1.25);
        const cap = sphere(0.18, postMat, 1, 0.6, 1, 10);
        cap.position.set(sx, 0.78, 63.2 + i * 1.25);
        pier.add(post, cap);
      }
    }
  }

  const boat = new THREE.Group();
  boat.position.set(4.5, -0.1, 68.5);
  const hullMat = std('#d0652b', 0.6, 0.04, { side: THREE.DoubleSide });
  const innerMat = std('#f2d6a8', 0.8);
  const sailMat = std('#ffffff', 0.55, 0, { side: THREE.DoubleSide });

  const hull = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), hullMat);
  hull.scale.set(0.95, 0.75, 1.95);
  hull.position.y = 0.62;
  hull.castShadow = true;
  const deck = new THREE.Mesh(new THREE.CircleGeometry(0.93, 24), innerMat);
  deck.rotation.x = -Math.PI / 2;
  deck.scale.set(1, 1.95, 1);
  deck.position.y = 0.5;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 40), std('#f6b73c', 0.4, 0.5));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.95, 1.95, 1);
  rim.position.y = 0.62;
  const mast = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 10), std('#6b4423', 0.9)));
  mast.position.set(0, 2.1, -0.2);

  const sailGeo = new THREE.PlaneGeometry(1.7, 2.4, 8, 10);
  const sp = sailGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const sx = sp.getX(i);
    const sy = sp.getY(i);
    const taper = 1 - ((sy + 1.2) / 2.4) * 0.55;
    sp.setXYZ(i, sx * taper * 0.6 + 0.0, sy, Math.sin((sx / 1.7 + 0.5) * Math.PI) * 0.35);
  }
  sailGeo.computeVertexNormals();
  const sail = shadowed(new THREE.Mesh(sailGeo, sailMat));
  sail.rotation.y = Math.PI / 2;
  sail.position.set(0.05, 2.3, 0.65);
  boat.add(hull, deck, rim, mast, sail);
  return { pier, boat };
}

export async function tryLoadOptionalGlb(url: string): Promise<THREE.Group | null> {
  if (!url || !/^https:\/\/.+\.glb(\?.*)?$/i.test(url)) return null;
  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(url);
    gltf.scene.traverse(node => {
      if ((node as THREE.Mesh).isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return gltf.scene;
  } catch {
    return null;
  }
}
