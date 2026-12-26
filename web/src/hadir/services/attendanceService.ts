import { getSupabase } from '../lib/supabase';
import { ambilSemua } from './semuaBaris';
import { batasWaktu, galatSimpan, sementara } from './galatSimpan';
import { AttendanceSession, AttendanceRecord, AttendanceStatus, Jalur } from '../types';

const RECORD_COLUMNS = 'id,session_id,student_id,status,keterangan,updated_at';
const BATCH_CHUNK_SIZE = 200;
const HAPUS_PER_KIRIM = 50;

export async function fetchAttendanceSessions(
  userId: string,
  classId?: string
): Promise<AttendanceSession[]> {
  const supabase = getSupabase();
  const data = await ambilSemua((dari, sampai) => {
    let query = supabase.from('attendance_sessions').select('*').eq('user_id', userId);
    if (classId) query = query.eq('class_id', classId);
    return query.order('pertemuan_ke', { ascending: true }).order('id').range(dari, sampai);
  }, 'Gagal memuat sesi presensi.');

  return data.map((row) => {
    let materi = row.materi || '';
    let kegiatan = row.kegiatan || '';
    if (!materi && row.catatan_kegiatan) {
      if (row.catatan_kegiatan.includes('||')) {
        const parts = row.catatan_kegiatan.split('||');
        materi = parts[0]?.trim() || '';
        kegiatan = parts[1]?.trim() || '';
      } else if (row.catatan_kegiatan.includes(' — ')) {
        const parts = row.catatan_kegiatan.split(' — ');
        materi = parts[0]?.trim() || '';
        kegiatan = parts[1]?.trim() || '';
      } else {
        materi = row.catatan_kegiatan;
      }
    }

    return {
      id: row.id,
      classId: row.class_id,
      pertemuanKe: Number(row.pertemuan_ke) || 1,
      tanggal: row.tanggal,
      mapel: row.mapel || '',
      materi,
      kegiatan,
      jamPelajaran: row.jam_pelajaran || '',
      catatan: row.catatan_kegiatan || (materi ? `${materi} — ${kegiatan}` : ''),
      createdAt: row.created_at || new Date().toISOString(),
      jalur: (row.jalur as Jalur) || 'mapel',
    };
  });
}

// Batas aman: URL PostgREST tidak membengkak dan tiap request di bawah limit 1000 baris.
const RECORD_SESSION_CHUNK = 20;
const RECORD_SESSION_CHUNK_RINGKAS = 100;

async function fetchRecordRows(sessionIds: string[]) {
  const supabase = getSupabase();
  return ambilSemua(
    (dari, sampai) =>
      supabase
        .from('attendance_records')
        .select(RECORD_COLUMNS)
        .in('session_id', sessionIds)
        .order('id', { ascending: true })
        .range(dari, sampai),
    'Gagal memuat data presensi.'
  );
}

/**
 * Ambil catatan presensi hanya untuk sesi yang diminta. ID sesi dipecah per
 * chunk dan tiap chunk dipaginasi supaya tidak terpotong limit baris Supabase.
 */
export async function fetchAttendanceRecords(sessionIds: string[] = [], ringkas = false): Promise<AttendanceRecord[]> {
  if (!sessionIds || sessionIds.length === 0) {
    return [];
  }

  const chunks: string[][] = [];
  const isi = ringkas ? RECORD_SESSION_CHUNK_RINGKAS : RECORD_SESSION_CHUNK;
  for (let i = 0; i < sessionIds.length; i += isi) {
    chunks.push(sessionIds.slice(i, i + isi));
  }
  const data = (await Promise.all(chunks.map(fetchRecordRows))).flat();

  return data.map((row) => ({
    id: row.id,
    sessionId: row.session_id,
    studentId: row.student_id,
    status: (row.status as AttendanceStatus) || 'H',
    keterangan: row.keterangan || '',
    updatedAt: row.updated_at || new Date().toISOString(),
  }));
}

const ULANG_SESI_MS = [1000, 2500, 5000];
const BATAS_SESI_MS = 10_000;

export async function createAttendanceSession(
  userId: string,
  session: Omit<AttendanceSession, 'id'> & { id?: string },
  saatUlang?: () => void
): Promise<AttendanceSession | null> {
  const supabase = getSupabase();
  const id = session.id || crypto.randomUUID();

  const materi = session.materi || '';
  const kegiatan = session.kegiatan || '';
  const jamPelajaran = session.jamPelajaran || '';
  const catatanKegiatan = materi && kegiatan ? `${materi} — ${kegiatan}` : materi || session.catatan || '';

  const baris = {
    id,
    user_id: userId,
    class_id: session.classId,
    pertemuan_ke: Number(session.pertemuanKe) || 1,
    tanggal: session.tanggal,
    mapel: session.mapel,
    jam_pelajaran: jamPelajaran,
    materi,
    kegiatan,
    catatan_kegiatan: catatanKegiatan,
    ...(session.jalur && session.jalur !== 'mapel' ? { jalur: session.jalur } : {}),
  };
  const simpan = () => supabase.from('attendance_sessions').insert(baris).select().abortSignal(batasWaktu(BATAS_SESI_MS)).single();
  let { data, error, status } = await simpan();
  let ulang = 0;
  for (; error && sementara(status) && ulang < ULANG_SESI_MS.length; ulang++) {
    if (!ulang) saatUlang?.();
    await new Promise((lanjut) => setTimeout(lanjut, ULANG_SESI_MS[ulang] * (0.8 + Math.random() * 0.4)));
    ({ data, error, status } = await simpan());
  }
  if (error && ulang) {
    const ada = await supabase.from('attendance_sessions').select('*').eq('id', id).abortSignal(batasWaktu(BATAS_SESI_MS)).maybeSingle();
    if (ada.data) ({ data, error } = { data: ada.data, error: null });
    else if (sementara(status)) throw new Error('Server sedang sibuk atau internet terputus. Sesi belum bisa dibuat. Isian Anda tetap ada, coba lagi sebentar lagi.');
  }

  if (error || !data) {
    console.error('[attendanceService] createAttendanceSession error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    if (error?.code === '23505') throw new Error('Absen tanggal ini sudah dibuat, mungkin dari perangkat lain. Datanya dimuat ulang.');
    return null;
  }

  return {
    id: data.id,
    classId: data.class_id,
    pertemuanKe: Number(data.pertemuan_ke),
    tanggal: data.tanggal,
    mapel: data.mapel,
    materi: data.materi || session.materi,
    kegiatan: data.kegiatan || session.kegiatan,
    jamPelajaran: data.jam_pelajaran || jamPelajaran,
    catatan: data.catatan_kegiatan || catatanKegiatan,
    createdAt: data.created_at,
    jalur: (data.jalur as Jalur) || 'mapel',
  };
}

export async function updateAttendanceSession(session: AttendanceSession): Promise<boolean> {
  const supabase = getSupabase();
  const materi = session.materi || '';
  const kegiatan = session.kegiatan || '';
  const jamPelajaran = session.jamPelajaran || '';
  const catatanKegiatan = materi && kegiatan ? `${materi} — ${kegiatan}` : materi || session.catatan || '';

  const { error } = await supabase
    .from('attendance_sessions')
    .update({
      pertemuan_ke: Number(session.pertemuanKe) || 1,
      tanggal: session.tanggal,
      mapel: session.mapel,
      jam_pelajaran: jamPelajaran,
      materi,
      kegiatan,
      catatan_kegiatan: catatanKegiatan,
    })
    .eq('id', session.id);

  if (error) {
    console.error('[attendanceService] updateAttendanceSession error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

export async function deleteAttendanceRecords(sessionId: string, studentIds: string[]): Promise<void> {
  const supabase = getSupabase();
  for (let i = 0; i < studentIds.length; i += HAPUS_PER_KIRIM) {
    const { error, status } = await supabase
      .from('attendance_records')
      .delete()
      .eq('session_id', sessionId)
      .in('student_id', studentIds.slice(i, i + HAPUS_PER_KIRIM))
      .abortSignal(batasWaktu());
    if (error) throw galatSimpan(error, status, 'Presensi belum bisa dikembalikan.');
  }
}

export async function deleteAttendanceSession(sessionId: string): Promise<boolean> {
  const supabase = getSupabase();
  const { error } = await supabase.from('attendance_sessions').delete().eq('id', sessionId);

  if (error) {
    console.error('[attendanceService] deleteAttendanceSession error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return false;
  }
  return true;
}

function isConflictTargetError(error: { code?: string; message?: string } | null): boolean {
  return Boolean(
    error &&
      (error.code === '42P10' ||
        error.message?.includes('ON CONFLICT') ||
        error.message?.includes('constraint'))
  );
}

async function upsertRows(rows: Record<string, unknown>[]) {
  const supabase = getSupabase();
  const { error, status } = await supabase
    .from('attendance_records')
    .upsert(rows, { onConflict: 'session_id,student_id' })
    .abortSignal(batasWaktu());

  if (error && isConflictTargetError(error)) {
    const fallback = await supabase
      .from('attendance_records')
      .upsert(rows, { onConflict: 'id' })
      .abortSignal(batasWaktu());
    return { error: fallback.error, status: fallback.status };
  }
  return { error, status };
}

export async function upsertAttendanceRecordsBatch(records: AttendanceRecord[]): Promise<void> {
  const rows = records.map((r) => ({
    id: r.id,
    session_id: r.sessionId,
    student_id: r.studentId,
    status: r.status,
    keterangan: r.keterangan || '',
    updated_at: r.updatedAt,
  }));

  for (let i = 0; i < rows.length; i += BATCH_CHUNK_SIZE) {
    const { error, status } = await upsertRows(rows.slice(i, i + BATCH_CHUNK_SIZE));
    if (error) throw galatSimpan(error, status, 'Presensi belum bisa disimpan.');
  }
}
