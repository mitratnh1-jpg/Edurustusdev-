import { getSupabase } from '../lib/supabase';
import { TeacherProfile } from '../types';

export interface HasilSimpanProfil {
  profil: TeacherProfile;
  belumTersimpan: string[];
}

const TAMBAHAN: { kolom: string; isi: 'nuptk' | 'phone' | 'mapelUtama' | 'jabatan' | 'bio'; nama: string }[] = [
  { kolom: 'nuptk', isi: 'nuptk', nama: 'NUPTK' },
  { kolom: 'phone', isi: 'phone', nama: 'nomor WhatsApp' },
  { kolom: 'mapel_utama', isi: 'mapelUtama', nama: 'mata pelajaran utama' },
  { kolom: 'jabatan', isi: 'jabatan', nama: 'jabatan' },
  { kolom: 'bio', isi: 'bio', nama: 'bio' },
];

export async function fetchProfile(userId: string): Promise<TeacherProfile | null> {
  const { data, error } = await getSupabase().from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw new Error('Profil belum bisa dimuat. Periksa sambungan, lalu coba lagi.');
  if (!data) return null;

  return {
    name: data.nama_lengkap || '',
    email: data.email || '',
    nip: data.nip || '',
    nuptk: data.nuptk || '',
    school: data.nama_sekolah || '',
    handle: '@' + (data.email?.split('@')[0] || 'guru'),
    phone: data.phone || '',
    mapelUtama: data.mapel_utama || '',
    jabatan: data.jabatan || '',
    bio: data.bio || '',
  };
}

export async function updateProfile(userId: string, profile: TeacherProfile): Promise<HasilSimpanProfil> {
  const tabel = getSupabase().from('profiles');
  const inti = {
    id: userId,
    nip: profile.nip,
    nama_lengkap: profile.name,
    email: profile.email,
    nama_sekolah: profile.school,
    updated_at: new Date().toISOString(),
  };
  const tambahan = Object.fromEntries(TAMBAHAN.map((t) => [t.kolom, (profile[t.isi] || '').trim() || null]));
  let belumTersimpan: string[] = [];
  let { error } = await tabel.upsert({ ...inti, ...tambahan });
  if (error?.code === 'PGRST204' || error?.code === '42703') {
    belumTersimpan = TAMBAHAN.filter((t) => (profile[t.isi] || '').trim()).map((t) => t.nama);
    ({ error } = await tabel.upsert(inti));
  }
  if (error) {
    console.error('[profileService] updateProfile error:', error.code);
    if (error.code === '23514') throw new Error('Ada isian yang terlalu panjang. Persingkat, lalu simpan lagi.');
    throw new Error(error.code === 'P0001' ? error.message : 'Profil belum tersimpan. Periksa sambungan, lalu coba lagi.');
  }
  return { profil: profile, belumTersimpan };
}
