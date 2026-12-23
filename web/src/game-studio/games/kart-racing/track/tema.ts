import type * as Phaser from 'phaser';
import type { Track, TrackDefinition } from './trackPath';
import type { Tempat } from './alatGambar';
import { GREEN_VALLEY } from './greenValley';
import { KOTA_NEON, gambarDekorKota, gambarRintanganKota, gambarTanahKota } from './kotaNeon';
import { RIMBA_CANDI, gambarDekorRimba, gambarRintanganRimba, gambarTanahRimba } from './rimbaCandi';
import { AIR_NUSANTARA, JEMBATAN_NUSANTARA, buildNusantaraProps, drawNusantaraGround, drawNusantaraLandmarks, drawNusantaraProps, type WarnaAir, type WarnaJembatan } from './NusantaraEnvironment';

type Gfx = Phaser.GameObjects.Graphics;

export interface TemaLintasan {
  latar: number;
  jalan: [number, number];
  tepi: [number, number];
  garis: number;
  pintas: [number, number];
  melayang: [number, number, number];
  kunang: number;
  air: WarnaAir;
  jembatan: WarnaJembatan;
  tanah: (g: Gfx, track: Track) => Tempat[];
  dekor: (g: Gfx, track: Track, tempat: Tempat[]) => void;
  rintangan?: (g: Gfx, kind: 'log' | 'rock', x: number, y: number) => void;
}

export interface PilihanLintasan {
  def: TrackDefinition;
  ringkas: string;
  warna: [string, string];
}

export const DAFTAR_LINTASAN: PilihanLintasan[] = [
  { def: GREEN_VALLEY, ringkas: 'Sawah, sungai, dan kampung. Cocok untuk pemula.', warna: ['#86c765', '#475160'] },
  { def: KOTA_NEON, ringkas: 'Kota malam, jalan lurus panjang, dan tikungan tajam.', warna: ['#1f2a4a', '#22d3ee'] },
  { def: RIMBA_CANDI, ringkas: 'Hutan dan candi tua, tikungan berkelok.', warna: ['#2f6f3e', '#d6c9a5'] },
];

const TEMA: Record<string, TemaLintasan> = {
  'green-valley': {
    latar: 0x86c765, jalan: [0x4b5563, 0x475160], tepi: [0xdc2626, 0xf8fafc], garis: 0xf8fafc, pintas: [0xd6b36a, 0xcfa95e],
    melayang: [0x65a30d, 0x84cc16, 0xfacc15], kunang: 0xfef08a, air: AIR_NUSANTARA, jembatan: JEMBATAN_NUSANTARA,
    tanah: drawNusantaraGround,
    dekor: (g, track, tempat) => {
      drawNusantaraProps(g, track, buildNusantaraProps(track, tempat));
      drawNusantaraLandmarks(g, track);
    },
  },
  'kota-neon': {
    latar: 0x1f2a4a, jalan: [0x2c3350, 0x303858], tepi: [0x22d3ee, 0xf472b6], garis: 0xfde047, pintas: [0x6b5b7b, 0x75658a],
    melayang: [0x67e8f9, 0xf9a8d4, 0xfde68a], kunang: 0x67e8f9,
    air: { dalam: 0x14305a, terang: 0x1d4b80, riak: 0x67e8f9 },
    jembatan: { papan: [0x475569, 0x52627a], pagar: [0x1e293b, 0x22d3ee] },
    tanah: gambarTanahKota, dekor: gambarDekorKota, rintangan: gambarRintanganKota,
  },
  'rimba-candi': {
    latar: 0x37764a, jalan: [0x8b8373, 0x958d7c], tepi: [0x5f7d4a, 0xc9c2ae], garis: 0xe7dfc8, pintas: [0xa8743f, 0xb5814a],
    melayang: [0x4d7c0f, 0x84cc16, 0xf59e0b], kunang: 0xfef08a,
    air: { dalam: 0x1f7a78, terang: 0x3aa39c, riak: 0xbdf5ec },
    jembatan: { papan: [0x7c7a70, 0x8f8c81], pagar: [0x55534b, 0xa5a297] },
    tanah: gambarTanahRimba, dekor: gambarDekorRimba, rintangan: gambarRintanganRimba,
  },
};

export function temaLintasan(id: string): TemaLintasan {
  return TEMA[id] || TEMA['green-valley'];
}
