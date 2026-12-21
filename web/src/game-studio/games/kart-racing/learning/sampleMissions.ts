import type { Mission } from '../../../types';

const q = (id: string, prompt: string, options: string[], correctIndex: number, explanation: string): Mission => ({
  id,
  title: prompt.slice(0, 32),
  kind: 'mcq',
  prompt,
  options,
  correctIndex,
  points: 100,
  explanation,
  category: 'Contoh',
  x: 0,
  y: 0,
});

export const SAMPLE_MISSIONS: Mission[] = [
  q('kart-s1', 'Ibu kota Indonesia adalah ...', ['Bandung', 'Jakarta', 'Surabaya', 'Medan'], 1, 'Jakarta adalah ibu kota Indonesia saat ini.'),
  q('kart-s2', 'Hasil dari 7 x 8 adalah ...', ['54', '56', '58', '64'], 1, '7 dikali 8 sama dengan 56.'),
  q('kart-s3', 'Planet terdekat dari Matahari adalah ...', ['Venus', 'Bumi', 'Merkurius', 'Mars'], 2, 'Merkurius adalah planet yang paling dekat dengan Matahari.'),
  q('kart-s4', 'Air membeku pada suhu ... derajat Celsius.', ['0', '10', '50', '100'], 0, 'Titik beku air pada tekanan normal adalah 0 derajat Celsius.'),
  q('kart-s5', 'Lawan kata dari "tinggi" adalah ...', ['Lebar', 'Rendah', 'Panjang', 'Besar'], 1, 'Lawan kata tinggi adalah rendah.'),
  q('kart-s6', 'Proklamasi kemerdekaan Indonesia dibacakan pada tahun ...', ['1942', '1945', '1950', '1965'], 1, 'Proklamasi dibacakan pada 17 Agustus 1945.'),
];
