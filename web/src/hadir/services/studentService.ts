import { getSupabase } from '../lib/supabase';
import { ambilSemua } from './semuaBaris';
import { Student } from '../types';

/**
 * Ambil murid milik guru. Jika `classId` diberikan, hanya murid rombel tersebut
 * yang dimuat (dipakai untuk lazy loading per kelas aktif).
 */
const STUDENT_COLUMNS = 'id,nisn,no_urut,nama,gender,class_id,kontak_ortu,catatan,created_at';

export async function fetchStudents(userId: string, classId?: string): Promise<Student[]> {
  const supabase = getSupabase();
  const data = await ambilSemua((dari, sampai) => {
    let query = supabase.from('students').select(STUDENT_COLUMNS).eq('user_id', userId);
    if (classId) query = query.eq('class_id', classId);
    return query.order('no_urut', { ascending: true }).order('id').range(dari, sampai);
  }, 'Gagal memuat data murid.');

  return data.map((row) => ({
    id: row.id,
    nisn: row.nisn,
    noUrut: Number(row.no_urut) || 1,
    nama: row.nama,
    gender: (row.gender as 'L' | 'P') || 'L',
    classId: row.class_id,
    kontakOrtu: row.kontak_ortu || '',
    catatan: row.catatan || '',
    createdAt: row.created_at || undefined,
  }));
}

/** Jumlah seluruh murid milik guru (tanpa mengunduh barisnya). */
export async function countStudents(userId: string): Promise<number> {
  const supabase = getSupabase();
  const { count, error } = await supabase
    .from('students')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) {
    console.error('[studentService] countStudents error:', error);
    throw new Error(error.message || 'Gagal menghitung jumlah murid.');
  }
  return count ?? 0;
}

export async function createStudent(userId: string, std: Omit<Student, 'id'> & { id?: string }): Promise<Student | null> {
  const supabase = getSupabase();
  const id = std.id || crypto.randomUUID();

  const { data, error } = await supabase
    .from('students')
    .insert({
      id,
      user_id: userId,
      class_id: std.classId,
      nisn: std.nisn,
      no_urut: std.noUrut,
      nama: std.nama,
      gender: std.gender,
      kontak_ortu: std.kontakOrtu,
      catatan: std.catatan || '',
    })
    .select()
    .single();

  if (error || !data) {
    console.error('[studentService] createStudent error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return null;
  }

  return {
    id: data.id,
    nisn: data.nisn,
    noUrut: Number(data.no_urut),
    nama: data.nama,
    gender: data.gender,
    classId: data.class_id,
    kontakOrtu: data.kontak_ortu,
    catatan: data.catatan,
    createdAt: data.created_at || undefined,
  };
}

export async function createStudentsBatch(userId: string, students: Omit<Student, 'id'>[]): Promise<Student[]> {
  const supabase = getSupabase();
  const rows = students.map((s) => ({
    id: crypto.randomUUID(),
    user_id: userId,
    class_id: s.classId,
    nisn: s.nisn,
    no_urut: s.noUrut,
    nama: s.nama,
    gender: s.gender,
    kontak_ortu: s.kontakOrtu,
    catatan: s.catatan || '',
  }));

  const { data, error } = await supabase.from('students').insert(rows).select();

  if (error || !data) {
    console.error('[studentService] createStudentsBatch error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return [];
  }

  return data.map((row) => ({
    id: row.id,
    nisn: row.nisn,
    noUrut: Number(row.no_urut),
    nama: row.nama,
    gender: row.gender,
    classId: row.class_id,
    kontakOrtu: row.kontak_ortu,
    catatan: row.catatan,
    createdAt: row.created_at || undefined,
  }));
}

export async function updateStudent(std: Student): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase
    .from('students')
    .update({
      nisn: std.nisn,
      no_urut: std.noUrut,
      nama: std.nama,
      gender: std.gender,
      kontak_ortu: std.kontakOrtu,
      catatan: std.catatan,
    })
    .eq('id', std.id);

  if (error) {
    console.error('[studentService] updateStudent error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

export async function updateStudentsBatch(students: Student[], userId?: string): Promise<boolean> {
  if (!students || students.length === 0) return true;
  const supabase = getSupabase();
  const rows = students.map((std) => ({
    id: std.id,
    ...(userId ? { user_id: userId } : {}),
    class_id: std.classId,
    no_urut: std.noUrut,
    nama: std.nama,
    nisn: std.nisn,
    gender: std.gender,
    kontak_ortu: std.kontakOrtu,
    catatan: std.catatan || '',
  }));

  const { error } = await supabase
    .from('students')
    .upsert(rows, { onConflict: 'id' });

  if (error) {
    console.error('[studentService] updateStudentsBatch error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

const PER_KIRIM = 50;

export interface IsiMurid {
  presensi: number;
  nilai: number;
  tabungan: number;
}

export async function countStudentData(studentIds: string[]): Promise<IsiMurid> {
  const supabase = getSupabase();
  const hitung = async (tabel: string) => {
    let n = 0;
    for (let i = 0; i < studentIds.length; i += PER_KIRIM) {
      const { count, error } = await supabase
        .from(tabel)
        .select('id', { count: 'exact', head: true })
        .in('student_id', studentIds.slice(i, i + PER_KIRIM));
      if (error) throw new Error('Jumlah presensi dan nilai belum bisa dihitung. Coba lagi sebentar.');
      n += count ?? 0;
    }
    return n;
  };
  const [presensi, nilai, tabungan] = await Promise.all([hitung('attendance_records'), hitung('grades'), hitung('finances')]);
  return { presensi, nilai, tabungan };
}

export async function deleteStudents(studentIds: string[]): Promise<boolean> {
  const supabase = getSupabase();
  for (let i = 0; i < studentIds.length; i += PER_KIRIM) {
    const { error } = await supabase.from('students').delete().in('id', studentIds.slice(i, i + PER_KIRIM));
    if (error) {
      console.error('[studentService] deleteStudents error:', error);
      if (error?.code === 'P0001') throw new Error(error.message);
      return false;
    }
  }
  return true;
}

export async function deleteStudent(studentId: string): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase.from('students').delete().eq('id', studentId);

  if (error) {
    console.error('[studentService] deleteStudent error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}
