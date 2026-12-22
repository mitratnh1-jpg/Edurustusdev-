import * as THREE from 'three';
import type { ExplorerRig } from './islandAssets';
import { TINGGI_LANGKAH, normalPijakan, pijakan, type DuniaFisik, type FaseLompat, type Permukaan } from './fisikaPulau';
import { TINGGI_ANKEL, TINGGI_PINGGUL, iramaLangkah, posisiKaki, tekukKaki } from './gaitPulau';

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;
const PINGGUL_BADAN = 0.58;
const TURUN_DASAR = TINGGI_PINGGUL - PINGGUL_BADAN;

export interface KeadaanPenjelajah {
  x: number;
  y: number;
  z: number;
  yaw: number;
  laju: number;
  fase: FaseLompat;
  vy: number;
  pulih: number;
  hentakan: number;
  dorong: number;
  sorak: boolean;
  sakit: boolean;
}

interface Kaki {
  sisi: number;
  hip: THREE.Object3D;
  knee: THREE.Object3D;
  ankle: THREE.Object3D;
  beda: number;
  maju: number;
  naik: number;
  tumpu: boolean;
  jinjit: number;
  miringX: number;
  miringZ: number;
}

export function buatAnimator(rig: ExplorerRig, dunia: DuniaFisik, saatMenapak: (bahan: Permukaan, laju: number) => void) {
  const kaki: Kaki[] = [
    { sisi: -1, hip: rig.leftLeg, knee: rig.leftKnee, ankle: rig.leftAnkle, beda: 0, maju: 0, naik: 0, tumpu: true, jinjit: 0, miringX: 0, miringZ: 0 },
    { sisi: 1, hip: rig.rightLeg, knee: rig.rightKnee, ankle: rig.rightAnkle, beda: 0, maju: 0, naik: 0, tumpu: true, jinjit: 0, miringX: 0, miringZ: 0 },
  ];
  const langkah = { maju: 0, naik: 0, tumpu: true, jinjit: 0 };
  const sendi = { pinggulX: 0, pinggulZ: 0, lutut: 0, jangkau: true };
  const pinggul = new THREE.Vector3();
  let fase = 0;
  let bobotJalan = 0;
  let turunPinggul = 0;

  const lengan = (kiriX: number, kananX: number, z: number, siku: number, sikuKanan: number, laju: number, dt: number) => {
    rig.leftArm.rotation.x = damp(rig.leftArm.rotation.x, kiriX, laju, dt);
    rig.rightArm.rotation.x = damp(rig.rightArm.rotation.x, kananX, laju, dt);
    rig.leftArm.rotation.z = damp(rig.leftArm.rotation.z, z, 10, dt);
    rig.rightArm.rotation.z = damp(rig.rightArm.rotation.z, -z, 10, dt);
    rig.leftElbow.rotation.x = damp(rig.leftElbow.rotation.x, siku, laju, dt);
    rig.rightElbow.rotation.x = damp(rig.rightElbow.rotation.x, sikuKanan, laju, dt);
  };

  return (k: KeadaanPenjelajah, elapsed: number, dt: number) => {
    const badan = rig.bodyGroup;
    const kepala = rig.headGroup;
    const skala = rig.group.scale.x || 1;
    const diUdara = k.fase === 'naik' || k.fase === 'turun';
    const jalan = !diUdara && !k.sorak && k.laju > 0.25;
    bobotJalan = damp(bobotJalan, jalan ? 1 : 0, jalan ? 16 : 13, dt);
    const irama = iramaLangkah(k.laju);
    const lari = smoothstep(k.laju, 1.8, 5.2);
    if (jalan) fase = (fase + irama.siklusPerDetik * dt) % 1;
    const ayun = Math.cos(fase * Math.PI * 2);

    let badanY = 0;
    let condong = 0;
    let putar = 0;
    const totalPulih = 0.14 + k.hentakan * 0.24;
    const jongkok = k.pulih > 0 ? Math.sin(Math.PI * clamp(1 - k.pulih / totalPulih, 0, 1)) * (0.05 + 0.13 * k.hentakan) : 0;

    if (k.sorak) {
      const lambai = Math.sin(elapsed * 12) * 0.25;
      lengan(-2.55 + lambai, -2.55 - lambai, 0.28, -0.28, -0.28, 14, dt);
      badanY = Math.sin(elapsed * 9.5) * 0.03 - 0.03;
      condong = -0.06;
      putar = Math.sin(elapsed * 4.8) * 0.12;
      kepala.rotation.x = damp(kepala.rotation.x, -0.1, 8, dt);
      kepala.rotation.y = Math.sin(elapsed * 4.8) * -0.14;
    } else if (k.sakit) {
      lengan(-0.6, -0.6, 0.08, -0.85, -0.85, 12, dt);
      condong = -0.12;
      kepala.rotation.y = Math.sin(elapsed * 34) * 0.18;
      kepala.rotation.x = damp(kepala.rotation.x, 0.1, 10, dt);
    } else if (diUdara) {
      const naik = k.fase === 'naik';
      const puncak = 1 - Math.min(1, Math.abs(k.vy) / 5);
      lengan(naik ? -1.7 : -0.9, naik ? -1.5 : -0.75, 0.25 + puncak * 0.35, -0.5, -0.5, 12, dt);
      condong = naik ? 0.12 : 0.02;
      kepala.rotation.x = damp(kepala.rotation.x, naik ? -0.12 : 0.14, 8, dt);
      kepala.rotation.y = damp(kepala.rotation.y, 0, 8, dt);
    } else if (k.dorong > 0.1 && k.laju > 0.1) {
      lengan(-1.38, -1.38, 0.02, -0.22, -0.22, 14, dt);
      condong = 0.26;
      kepala.rotation.x = damp(kepala.rotation.x, -0.12, 8, dt);
      kepala.rotation.y = damp(kepala.rotation.y, 0, 8, dt);
    } else if (jalan) {
      const lebar = lerp(0.38, 0.8, lari);
      const siku = lerp(-0.25, -1.15, lari);
      lengan(ayun * lebar, -ayun * lebar, 0.08, siku + ayun * 0.18 * lari, siku - ayun * 0.18 * lari, 24, dt);
      badanY = Math.cos(fase * Math.PI * 4 - 0.6) * lerp(0.012, 0.03, lari);
      condong = lerp(0.03, 0.15, lari);
      putar = ayun * lerp(0.05, 0.12, lari);
      kepala.rotation.x = damp(kepala.rotation.x, -0.06, 8, dt);
      kepala.rotation.y = -badan.rotation.y * 0.55;
    } else {
      const napas = Math.sin(elapsed * 2.1);
      lengan(napas * 0.07, -napas * 0.07, 0.06 + jongkok * 1.6, -0.18, -0.18, 8, dt);
      badanY = Math.sin(elapsed * 2.4) * 0.008;
      putar = Math.sin(elapsed * 0.85) * 0.05;
      kepala.rotation.x = damp(kepala.rotation.x, Math.sin(elapsed * 1.3) * 0.04, 5, dt);
      kepala.rotation.y = damp(kepala.rotation.y, Math.sin(elapsed * 0.65) * 0.24, 4, dt);
    }

    const c = Math.cos(k.yaw);
    const s = Math.sin(k.yaw);
    let terendah = 0;
    for (const f of kaki) {
      if (diUdara) {
        const naik = k.fase === 'naik';
        f.maju = damp(f.maju, f.sisi * (naik ? 0.16 : 0.07), 12, dt);
        f.naik = damp(f.naik, naik ? 0.16 + (f.sisi > 0 ? 0.06 : 0) : 0.04, 12, dt);
        f.jinjit = damp(f.jinjit, naik ? 0.55 : 0.12, 12, dt);
        f.beda = damp(f.beda, 0, 14, dt);
        f.miringX = damp(f.miringX, 0, 14, dt);
        f.miringZ = damp(f.miringZ, 0, 14, dt);
        f.tumpu = false;
        continue;
      }
      posisiKaki(fase + (f.sisi > 0 ? 0.5 : 0), irama, langkah);
      const menapak = langkah.tumpu || !jalan;
      if (menapak && !f.tumpu && jalan) saatMenapak(pijakan(dunia, k.x, k.z, k.y + 0.05).bahan, k.laju);
      f.tumpu = menapak;
      const ikut = jalan ? 1 - Math.exp(-40 * dt) : 1 - Math.exp(-14 * dt);
      f.maju += (langkah.maju * bobotJalan - f.maju) * ikut;
      f.naik += (langkah.naik * bobotJalan - f.naik) * ikut;
      f.jinjit += (langkah.jinjit * bobotJalan - f.jinjit) * ikut;
      const lx = f.sisi * 0.125;
      const wx = k.x + (lx * c + f.maju * s) * skala;
      const wz = k.z + (-lx * s + f.maju * c) * skala;
      const lantai = pijakan(dunia, wx, wz, k.y + TINGGI_LANGKAH + 0.02).y;
      let beda = (lantai - k.y) / skala;
      const menggantung = beda < -0.3;
      if (menggantung) beda = 0;
      f.beda = damp(f.beda, clamp(beda, -0.3, 0.4), 26, dt);
      let mx = 0;
      let mz = 0;
      if (!menggantung) {
        const n = normalPijakan(dunia, wx, wz, lantai);
        const maju = (n.x * s + n.z * c) / n.y;
        const samping = (n.x * c - n.z * s) / n.y;
        mx = clamp(Math.atan(maju), -0.6, 0.6);
        mz = clamp(-Math.atan(samping), -0.45, 0.45);
      }
      f.miringX = damp(f.miringX, mx, 18, dt);
      f.miringZ = damp(f.miringZ, mz, 18, dt);
      if (menapak) terendah = Math.min(terendah, f.beda);
    }

    turunPinggul = damp(turunPinggul, diUdara ? 0 : terendah, 14, dt);
    badan.position.y = damp(badan.position.y, TURUN_DASAR + turunPinggul + badanY - jongkok, k.pulih > 0 ? 40 : 22, dt);
    badan.rotation.x = damp(badan.rotation.x, condong + jongkok * 1.4, 9, dt);
    badan.rotation.y = damp(badan.rotation.y, putar, 16, dt);
    badan.scale.set(1, 1, 1);
    badan.updateMatrix();

    const tanah = pijakan(dunia, k.x, k.z, k.y + 0.1);
    const jarak = Math.max(0, k.y - tanah.y);
    rig.bayangan.position.y = 0.035 - jarak / skala;
    rig.bayangan.scale.setScalar(1 / (1 + jarak * 0.45));

    for (const f of kaki) {
      pinggul.set(f.sisi * 0.135, PINGGUL_BADAN, 0).applyMatrix4(badan.matrix);
      f.hip.position.copy(pinggul);
      const angkatTumit = f.jinjit > 0 ? Math.sin(f.jinjit) * 0.15 : 0;
      const y = f.beda + f.naik + TINGGI_ANKEL + angkatTumit;
      tekukKaki(f.sisi * 0.125 - pinggul.x, y - pinggul.y, f.maju - pinggul.z, sendi);
      f.hip.rotation.set(sendi.pinggulX, 0, sendi.pinggulZ);
      f.knee.rotation.x = sendi.lutut;
      f.ankle.rotation.set(f.miringX + f.jinjit - sendi.pinggulX - sendi.lutut, 0, f.miringZ - sendi.pinggulZ);
    }
  };
}
