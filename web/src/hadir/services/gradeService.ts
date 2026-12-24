import { getSupabase } from '../lib/supabase';
import { ambilSemua } from './semuaBaris';
import { GradeRecord } from '../types';
import { batasWaktu, galatSimpan } from './galatSimpan';

export async function fetchGrades(userId: string, classId?: string): Promise<GradeRecord[]> {
  const supabase = getSupabase();
  const data = await ambilSemua((dari, sampai) => {
    let query = supabase.from('grades').select('*').eq('user_id', userId);
    if (classId) query = query.eq('class_id', classId);
    return query.order('id').range(dari, sampai);
  }, 'Gagal memuat data nilai.');

  return data.map(barisNilai);
}

const barisNilai = (row: any): GradeRecord => ({
  id: row.id,
  classId: row.class_id,
  studentId: row.student_id,
  formatif: Array.isArray(row.formatif) ? row.formatif : [],
  sts: row.sts !== null ? Number(row.sts) : null,
  sas: row.sas !== null ? Number(row.sas) : null,
  deskripsi: row.deskripsi_merdeka || '',
  updatedAt: row.updated_at || new Date().toISOString(),
});

const PER_BACA = 100;
const PER_TULIS = 200;

export async function fetchGradesByStudents(userId: string, classId: string, studentIds: string[]): Promise<GradeRecord[]> {
  const hasil: GradeRecord[] = [];
  for (let i = 0; i < studentIds.length; i += PER_BACA) {
    const { data, error, status } = await getSupabase()
      .from('grades')
      .select('*')
      .eq('user_id', userId)
      .eq('class_id', classId)
      .in('student_id', studentIds.slice(i, i + PER_BACA))
      .abortSignal(batasWaktu());
    if (error || !Array.isArray(data)) throw new Error(`Gagal memuat data nilai (${status}).`);
    hasil.push(...data.map(barisNilai));
  }
  return hasil;
}

const NAMA_KOLOM: Record<string, (g: GradeRecord) => [string, unknown]> = {
  formatif: (g) => ['formatif', g.formatif],
  sts: (g) => ['sts', g.sts],
  sas: (g) => ['sas', g.sas],
  deskripsi: (g) => ['deskripsi_merdeka', g.deskripsi],
};

export async function writeGradeColumns(userId: string, grades: GradeRecord[], kolom: string[]): Promise<void> {
  for (let i = 0; i < grades.length; i += PER_TULIS) {
    const baris = grades.slice(i, i + PER_TULIS).map((g) => ({
      id: g.id,
      user_id: userId,
      class_id: g.classId,
      student_id: g.studentId,
      ...Object.fromEntries(kolom.map((k) => NAMA_KOLOM[k](g))),
      updated_at: g.updatedAt,
    }));
    const { error, status } = await getSupabase()
      .from('grades')
      .upsert(baris, { onConflict: 'class_id,student_id' })
      .abortSignal(batasWaktu());
    if (error) throw galatSimpan(error, status, 'Nilai belum bisa disimpan.');
  }
}
