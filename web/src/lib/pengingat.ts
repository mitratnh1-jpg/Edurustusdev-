import { dibukaDariTwa, isApp } from './appMode';
import { MAKS_JADWAL, sahJadwal, urut, type Jadwal } from './jadwal';

export const PAKET_ANDROID = 'com.rutusdev.edu.hadir';

export const bisaPengingat = () => isApp() && /Android/i.test(navigator.userAgent) && dibukaDariTwa();

export function barisPengingat(list: Jadwal[]) {
  return urut(list.filter(sahJadwal)).slice(0, MAKS_JADWAL).map((j) => [j.hari, j.mulai, j.kelas.trim().slice(0, 60) || 'Tanpa nama kelas', j.mapel.slice(0, 120), j.ruang.slice(0, 60)] as const);
}

export function sandi(teks: string): string {
  let biner = '';
  for (const b of new TextEncoder().encode(teks)) biner += String.fromCharCode(b);
  return btoa(biner).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const tautan = (isi: string) => `intent://reminder?${isi}#Intent;scheme=hadirguru;package=${PAKET_ANDROID};end`;

export const tautanPengingat = (list: Jadwal[]) => tautan(`d=${sandi(JSON.stringify({ v: 1, j: barisPengingat(list) }))}`);

export const TAUTAN_MATIKAN = tautan('a=mati');
