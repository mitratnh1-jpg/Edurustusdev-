import { isApp } from './appMode';
import { MAKS_JADWAL, sahJadwal, urut, type Jadwal } from './jadwal';

export const PAKET_ANDROID = 'com.rutusdev.edu.hadir';

export const diAndroidApp = () => isApp() && /Android/i.test(navigator.userAgent);

export function barisPengingat(list: Jadwal[]) {
  return urut(list.filter(sahJadwal)).slice(0, MAKS_JADWAL).map((j) => [j.hari, j.mulai, j.kelas.slice(0, 60), j.mapel.slice(0, 120), j.ruang.slice(0, 60)] as const);
}

export function sandi(teks: string): string {
  let biner = '';
  for (const b of new TextEncoder().encode(teks)) biner += String.fromCharCode(b);
  return btoa(biner).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function tautanPengingat(list: Jadwal[]): string {
  return `intent://reminder?d=${sandi(JSON.stringify({ v: 1, j: barisPengingat(list) }))}#Intent;scheme=hadirguru;package=${PAKET_ANDROID};end`;
}
