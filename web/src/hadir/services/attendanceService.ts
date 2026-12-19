import { getSupabase } from '../lib/supabase';
import { AttendanceSession, AttendanceRecord, AttendanceStatus } from '../types';

const SESSION_COLUMNS =
  'id,class_id,pertemuan_ke,tanggal,mapel,jam_pelajaran,materi,kegiatan,catatan_kegiatan,created_at';
const RECORD_COLUMNS = 'id,session_id,student_id,status,keterangan,updated_at';
const BATCH_CHUNK_SIZE = 200;

export async function fetchAttendanceSessions(
  userId: string,
  classId?: string
): Promise<AttendanceSession[]> {
  const supabase = getSupabase();
  let query = supabase.from('attendance_sessions').select(SESSION_COLUMNS).eq('user_id', userId);
  if (classId) query = query.eq('class_id', classId);
  const { data, error } = await query.order('pertemuan_ke', { ascending: true });

  if (error) {
    console.error('[attendanceService] fetchAttendanceSessions error:', error);
    throw new Error(error.message || 'Gagal memuat sesi presensi.');
  }

  return (data || []).map((row) => {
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
    };
  });
}

// Batas aman: URL PostgREST tidak membengkak dan tiap request di bawah limit 1000 baris.
const RECORD_SESSION_CHUNK = 20;
const RECORD_PAGE_SIZE = 1000;

async function fetchRecordRows(sessionIds: string[]) {
  const supabase = getSupabase();
  const rows: any[] = [];
  for (let from = 0; ; from += RECORD_PAGE_SIZE) {
    const { data, error } = await supabase
      .from('attendance_records')
      .select(RECORD_COLUMNS)
      .in('session_id', sessionIds)
      .order('id', { ascending: true })
      .range(from, from + RECORD_PAGE_SIZE - 1);

    if (error) {
      console.error('[attendanceService] fetchAttendanceRecords error:', error);
      throw new Error(error.message || 'Gagal memuat data presensi.');
    }
    rows.push(...(data || []));
    if (!data || data.length < RECORD_PAGE_SIZE) break;
  }
  return rows;
}

/**
 * Ambil catatan presensi hanya untuk sesi yang diminta. ID sesi dipecah per
 * chunk dan tiap chunk dipaginasi supaya tidak terpotong limit baris Supabase.
 */
export async function fetchAttendanceRecords(sessionIds: string[] = []): Promise<AttendanceRecord[]> {
  if (!sessionIds || sessionIds.length === 0) {
    return [];
  }

  const chunks: string[][] = [];
  for (let i = 0; i < sessionIds.length; i += RECORD_SESSION_CHUNK) {
    chunks.push(sessionIds.slice(i, i + RECORD_SESSION_CHUNK));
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

export async function createAttendanceSession(
  userId: string,
  session: Omit<AttendanceSession, 'id'> & { id?: string }
): Promise<AttendanceSession | null> {
  const supabase = getSupabase();
  const id = session.id || crypto.randomUUID();

  const materi = session.materi || '';
  const kegiatan = session.kegiatan || '';
  const jamPelajaran = session.jamPelajaran || '07:15 - 09:15 WIB';
  const catatanKegiatan = materi && kegiatan ? `${materi} — ${kegiatan}` : materi || session.catatan || '';

  const { data, error } = await supabase
    .from('attendance_sessions')
    .insert({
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
    })
    .select()
    .single();

  if (error || !data) {
    console.error('[attendanceService] createAttendanceSession error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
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
  let { error } = await supabase
    .from('attendance_records')
    .upsert(rows, { onConflict: 'session_id,student_id' });

  if (isConflictTargetError(error)) {
    const fallback = await supabase.from('attendance_records').upsert(rows, { onConflict: 'id' });
    error = fallback.error;
  }
  return error;
}

export async function upsertAttendanceRecord(
  record: Omit<AttendanceRecord, 'id'> & { id?: string }
): Promise<AttendanceRecord | null> {
  const id = record.id || crypto.randomUUID();
  const updatedAt = new Date().toISOString();
  const keterangan = record.keterangan || '';

  const error = await upsertRows([
    {
      id,
      session_id: record.sessionId,
      student_id: record.studentId,
      status: record.status,
      keterangan,
      updated_at: updatedAt,
    },
  ]);

  if (error) {
    console.error('[attendanceService] upsertAttendanceRecord error:', error);
    if (error?.code === 'P0001') throw new Error(error.message);
    return null;
  }

  return {
    id,
    sessionId: record.sessionId,
    studentId: record.studentId,
    status: record.status,
    keterangan,
    updatedAt,
  };
}

export async function upsertAttendanceRecordsBatch(
  records: (Omit<AttendanceRecord, 'id'> & { id?: string })[]
): Promise<boolean> {
  if (!records || records.length === 0) return true;
  const updatedAt = new Date().toISOString();
  const rows = records.map((r) => ({
    id: r.id || crypto.randomUUID(),
    session_id: r.sessionId,
    student_id: r.studentId,
    status: r.status,
    keterangan: r.keterangan || '',
    updated_at: updatedAt,
  }));

  for (let i = 0; i < rows.length; i += BATCH_CHUNK_SIZE) {
    const error = await upsertRows(rows.slice(i, i + BATCH_CHUNK_SIZE));
    if (error) {
      console.error('[attendanceService] upsertAttendanceRecordsBatch error:', error);
      if (error?.code === 'P0001') throw new Error(error.message);
      return false;
    }
  }
  return true;
}
