import { getSupabase } from '../lib/supabase';
import { ambilSemua } from './semuaBaris';
import { ClassRoom, Jalur } from '../types';

const jalurDari = (row: { jalur?: Jalur[] | null; bk_murid?: Record<string, string> | null }): Pick<ClassRoom, 'jalur' | 'bkMurid'> =>
  row.jalur !== undefined ? { jalur: row.jalur, bkMurid: row.bk_murid ?? null } : {};

export async function fetchClasses(userId: string): Promise<ClassRoom[]> {
  const supabase = getSupabase();
  const data = await ambilSemua((dari, sampai) => {
    const query = supabase.from('classes').select('*').eq('user_id', userId);
    return query.order('created_at', { ascending: true }).order('id').range(dari, sampai);
  }, 'Gagal memuat data kelas.');

  return data.map((row) => ({
    id: row.id,
    nama: row.nama_kelas,
    tingkat: row.tingkat,
    jurusan: row.jurusan,
    tahunAjaran: row.tahun_ajaran || '2026/2027',
    semester: (row.semester as 'Ganjil' | 'Genap') || 'Ganjil',
    mapel: row.mapel,
    kkm: Number(row.kkm) || 75,
    formatifCount: Number(row.formatif_count) || 5,
    tpTitles: (row.tp_titles as Record<number, string>) || {},
    ...jalurDari(row),
  }));
}

export async function createClass(userId: string, cls: Omit<ClassRoom, 'id'> & { id?: string }): Promise<ClassRoom | null> {
  const supabase = getSupabase();
  const id = cls.id || crypto.randomUUID();

  const inti = {
    id,
    user_id: userId,
    nama_kelas: cls.nama,
    tingkat: cls.tingkat,
    jurusan: cls.jurusan,
    tahun_ajaran: cls.tahunAjaran,
    semester: cls.semester,
    mapel: cls.mapel,
    kkm: cls.kkm,
    formatif_count: cls.formatifCount,
    tp_titles: cls.tpTitles || {},
  };
  const tambah = (isi: object) => supabase.from('classes').insert(isi).select().single();
  let { data, error } = await tambah(cls.jalur?.length ? { ...inti, jalur: cls.jalur } : inti);
  if (error?.code === 'PGRST204' || error?.code === '42703') ({ data, error } = await tambah(inti));

  if (error || !data) {
    console.error('[classService] createClass error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return null;
  }

  return {
    id: data.id,
    nama: data.nama_kelas,
    tingkat: data.tingkat,
    jurusan: data.jurusan,
    tahunAjaran: data.tahun_ajaran,
    semester: data.semester,
    mapel: data.mapel,
    kkm: Number(data.kkm),
    formatifCount: Number(data.formatif_count),
    tpTitles: (data.tp_titles as Record<number, string>) || {},
    ...jalurDari(data),
  };
}

export async function updateClass(cls: ClassRoom): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('classes')
    .update({
      nama_kelas: cls.nama,
      tingkat: cls.tingkat,
      jurusan: cls.jurusan,
      tahun_ajaran: cls.tahunAjaran,
      semester: cls.semester,
      mapel: cls.mapel,
      kkm: cls.kkm,
      formatif_count: cls.formatifCount,
      tp_titles: cls.tpTitles || {},
    })
    .eq('id', cls.id);

  if (error) {
    console.error('[classService] updateClass error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

export async function updateClassJalur(cls: ClassRoom): Promise<void> {
  const { error } = await getSupabase()
    .from('classes')
    .update({ jalur: cls.jalur, bk_murid: cls.bkMurid ?? null })
    .eq('id', cls.id);
  if (!error) return;
  console.error('[classService] updateClassJalur error:', error.code);
  throw new Error(error.code === 'P0001' ? error.message : `Jalur kelas ${cls.nama} belum tersimpan. Periksa sambungan, lalu coba lagi.`);
}

export async function deleteClass(classId: string): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase.from('classes').delete().eq('id', classId);

  if (error) {
    console.error('[classService] deleteClass error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

export interface IsiKelas {
  murid: number;
  pertemuan: number;
  presensi: number;
  nilai: number;
  kas: number;
  jurnal: number;
  jadwal: number;
}

export async function countClassData(classId: string): Promise<IsiKelas> {
  const supabase = getSupabase();
  const hitung = async (tabel: string) => {
    const { count, error } = await supabase
      .from(tabel)
      .select('id', { count: 'exact', head: true })
      .eq('class_id', classId);
    if (error) throw new Error('Isi kelas belum bisa dihitung. Coba lagi sebentar.');
    return count ?? 0;
  };
  const hitungPresensi = async () => {
    const { count, error } = await supabase
      .from('attendance_records')
      .select('id, attendance_sessions!inner(class_id)', { count: 'exact', head: true })
      .eq('attendance_sessions.class_id', classId);
    if (error) throw new Error('Isi kelas belum bisa dihitung. Coba lagi sebentar.');
    return count ?? 0;
  };
  const [murid, pertemuan, presensi, nilai, kas, jurnal, jadwal] = await Promise.all([
    hitung('students'),
    hitung('attendance_sessions'),
    hitungPresensi(),
    hitung('grades'),
    hitung('finances'),
    hitung('journals'),
    hitung('teaching_schedules'),
  ]);
  return { murid, pertemuan, presensi, nilai, kas, jurnal, jadwal };
}

export async function deleteClassWithNotes(classId: string): Promise<boolean> {
  const supabase = getSupabase();
  for (const tabel of ['journals', 'teaching_schedules']) {
    const { error } = await supabase.from(tabel).delete().eq('class_id', classId);
    if (error) {
      console.error('[classService] deleteClassWithNotes error:', error);
      return false;
    }
  }
  return deleteClass(classId);
}
