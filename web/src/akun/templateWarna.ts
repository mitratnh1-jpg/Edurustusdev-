export type Jenis = 'lesson-planner' | 'learning-media-studio' | 'quiz-studio' | 'worksheet-studio' | 'game-studio' | 'assessment-studio';

export type JenisMeta = { nama: string; singkat: string; app_name: string; tombol: string; bg: string; bd: string; tx: string; kata: string };

export const JENIS: Record<Jenis, JenisMeta> = {
  'lesson-planner': { nama: 'Perangkat ajar (ATP, RPP)', singkat: 'RPP/ATP', app_name: 'Lesson Planner', tombol: 'Gunakan di Lesson Planner', bg: '#FEF9C3', bd: '#CA8A04', tx: '#713F12', kata: 'rpp atp modul ajar perangkat ajar lesson planner' },
  'learning-media-studio': { nama: 'Slide materi', singkat: 'Slide', app_name: 'Learning Media Studio', tombol: 'Gunakan sebagai slide', bg: '#DBEAFE', bd: '#2563EB', tx: '#1E3A8A', kata: 'slide materi presentasi media pembelajaran' },
  'quiz-studio': { nama: 'Kuis', singkat: 'Kuis', app_name: 'Quiz Studio', tombol: 'Gunakan sebagai kuis', bg: '#DCFCE7', bd: '#16A34A', tx: '#14532D', kata: 'kuis quiz soal asesmen formatif' },
  'worksheet-studio': { nama: 'LKPD', singkat: 'LKPD', app_name: 'Worksheet Studio', tombol: 'Gunakan sebagai LKPD', bg: '#FFEDD5', bd: '#EA580C', tx: '#7C2D12', kata: 'lkpd lembar kerja peserta didik murid worksheet' },
  'assessment-studio': { nama: 'Asesmen', singkat: 'Asesmen', app_name: 'Assessment Studio', tombol: 'Gunakan template', bg: '#FFE4E6', bd: '#E11D48', tx: '#881337', kata: 'asesmen kisi kisi kartu soal' },
  'game-studio': { nama: 'Game', singkat: 'Game', app_name: 'Game Studio', tombol: 'Gunakan template', bg: '#EDE9FE', bd: '#7C3AED', tx: '#4C1D95', kata: 'game permainan belajar' },
};

export const urutJenis: Jenis[] = ['lesson-planner', 'learning-media-studio', 'quiz-studio', 'worksheet-studio', 'game-studio'];

const NETRAL: JenisMeta = { nama: 'Lainnya', singkat: 'Lainnya', app_name: '', tombol: 'Gunakan', bg: '#F4F1EE', bd: '#A8A29E', tx: '#292524', kata: '' };
export const metaJenis = (app: string): JenisMeta => (JENIS as Record<string, JenisMeta>)[app] || NETRAL;

export const normal = (x: string): string => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
