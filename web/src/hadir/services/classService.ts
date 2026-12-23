import { getSupabase } from '../lib/supabase';
import { ambilSemua } from './semuaBaris';
import { ClassRoom } from '../types';

const CLASS_COLUMNS = 'id,nama_kelas,tingkat,jurusan,tahun_ajaran,semester,mapel,kkm,formatif_count,tp_titles';

export async function fetchClasses(userId: string): Promise<ClassRoom[]> {
  const supabase = getSupabase();
  const data = await ambilSemua((dari, sampai) => {
    const query = supabase.from('classes').select(CLASS_COLUMNS).eq('user_id', userId);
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
  }));
}

export async function createClass(userId: string, cls: Omit<ClassRoom, 'id'> & { id?: string }): Promise<ClassRoom | null> {
  const supabase = getSupabase();
  const id = cls.id || crypto.randomUUID();

  const { data, error } = await supabase
    .from('classes')
    .insert({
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
    })
    .select()
    .single();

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
