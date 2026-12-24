import { api, APP_NAMES, db } from './lib';
import { Zip } from './zip';
import { semuaHasil } from './hasil';

type Baris = Record<string, any>;
const HADIR: [string, string][] = [['classes', 'kelas'], ['students', 'murid'], ['attendance_sessions', 'sesi-presensi'], ['attendance_records', 'presensi'], ['grades', 'nilai'], ['journals', 'jurnal'], ['finances', 'kas'], ['teaching_schedules', 'jadwal-mengajar'], ['profiles', 'profil-guru']];
const LEMBAR = 1000;

async function tabel(nama: string): Promise<Baris[]> {
  const semua: Baris[] = [];
  for (let dari = 0; ; dari += LEMBAR) {
    const { data, error } = await db().from(nama).select('*').order('id').range(dari, dari + LEMBAR - 1);
    if (error) throw new Error(error.message);
    semua.push(...(data || []));
    if ((data || []).length < LEMBAR) return semua;
  }
}

const sel = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  const teks = typeof v === 'object' ? JSON.stringify(v) : String(v), aman = typeof v === 'string' && /^[=+\-@\t\r]/.test(teks) ? "'" + teks : teks;
  return /[",\n\r;]/.test(aman) ? '"' + aman.replace(/"/g, '""') + '"' : aman;
};
export const keCsv = (rows: Baris[]): string => {
  const kolom = [...new Set(rows.flatMap(r => Object.keys(r)))];
  return '\ufeff' + [kolom.join(','), ...rows.map(r => kolom.map(k => sel(r[k])).join(','))].join('\r\n');
};

async function ambil(path: string): Promise<Response> {
  for (let i = 0; ; i++) {
    try { return await api(path); }
    catch (e) {
      if (i >= 3 || !/tunggu|terlalu banyak/i.test(e instanceof Error ? e.message : '')) throw e;
      await new Promise(r => setTimeout(r, 20_000));
    }
  }
}

async function hadir(z: Zip, gagal: string[]): Promise<number> {
  const isi: Record<string, Baris[]> = {};
  let n = 0;
  for (const [nama, label] of HADIR) {
    try { isi[nama] = await tabel(nama); } catch { gagal.push('Hadir: ' + label); }
  }
  const peta = (t: string, k: string) => new Map((isi[t] || []).map(x => [x.id, x[k]]));
  const kelas = peta('classes', 'nama_kelas'), murid = peta('students', 'nama'), sesi = peta('attendance_sessions', 'tanggal'), sesiKelas = peta('attendance_sessions', 'class_id');
  for (const [nama, label] of HADIR) {
    if (!isi[nama]) continue;
    const rows = isi[nama].map(r => {
      const idKelas = r.class_id || (r.session_id ? sesiKelas.get(r.session_id) : undefined);
      return { ...(idKelas ? { nama_kelas: kelas.get(idKelas) ?? '' } : {}), ...(r.student_id ? { nama_murid: murid.get(r.student_id) ?? '' } : {}), ...(r.session_id ? { tanggal_sesi: sesi.get(r.session_id) ?? '' } : {}), ...r };
    });
    n += nama === 'profiles' ? 0 : rows.length;
    if (rows.length) z.tambah('hadir', label, '.csv', keCsv(rows));
  }
  z.tambah('hadir', 'semua-data-hadir', '.json', JSON.stringify(isi, null, 1));
  return n;
}

async function awan(z: Zip, gagal: string[], kabar: (s: string) => void): Promise<void> {
  const d = await (await ambil('export')).json() as { docs?: Baris[]; files?: Baris[]; collectors?: Baris[] };
  z.tambah('', 'ringkasan-akun', '.json', JSON.stringify(d, null, 1));
  for (const x of d.docs || []) {
    kabar(`Mengambil cadangan ${x.title || x.slot}`);
    try {
      const b = new Uint8Array(await (await ambil(`docs/${x.app}/${x.slot}`)).arrayBuffer());
      const buka = typeof DecompressionStream !== 'undefined' && b[0] === 0x1f ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : null;
      z.tambah('cadangan', `${APP_NAMES[x.app] || x.app} - ${x.title || x.slot}`, buka ? '.json' : '.json.gz', buka || b);
    } catch { gagal.push(`Cadangan ${x.title || x.slot}`); }
  }
  for (const x of d.collectors || []) {
    if (!Number(x.results)) continue;
    kabar(`Mengambil jawaban murid ${x.label || ''}`);
    try {
      const rows = await semuaHasil<Baris & { id: string }>(async p => (await ambil(p)).json(), String(x.id), {}, j => kabar(`Mengambil jawaban murid ${x.label || ''}, ${j} kiriman`));
      z.tambah('jawaban-murid', String(x.label || x.id), '.csv', keCsv(rows.map(r => ({ nama: r.name, kelas: r.cls, nomor: r.num, judul: r.title, jenis: r.kind, nilai: r.result?.score, perlu_dicek: r.kembar ? 'Nama sama dari perangkat lain' : '', waktu: r.created_at }))));
      z.tambah('jawaban-murid', String(x.label || x.id), '.json', JSON.stringify(rows, null, 1));
      if (Number(x.results) > rows.length) gagal.push(`Sebagian jawaban murid ${x.label || ''} (hanya ${rows.length} terbaru dari ${x.results})`);
    } catch { gagal.push(`Jawaban murid ${x.label || ''}`); }
  }
  let i = 0;
  for (const x of d.files || []) {
    kabar(`Mengambil berkas ${++i} dari ${(d.files || []).length}`);
    try {
      const r = await fetch('/media/edu/' + x.key);
      if (!r.ok) throw new Error(String(r.status));
      const titik = String(x.key).lastIndexOf('.');
      z.tambah('berkas', String(x.name || x.key).replace(/\.[a-z0-9]{2,4}$/i, ''), String(x.key).slice(titik), new Uint8Array(await r.arrayBuffer()));
    } catch { gagal.push(`Berkas ${x.name || x.key}`); }
  }
}

export async function exportData(kabar: (s: string) => void = () => undefined): Promise<string[]> {
  const z = new Zip(), gagal: string[] = [];
  kabar('Mengambil data Hadir');
  const n = await hadir(z, gagal);
  try { await awan(z, gagal, kabar); }
  catch (e) {
    const pesan = e instanceof Error ? e.message : String(e);
    if (!/versi PRO/i.test(pesan)) throw e;
    if (!n && gagal.length < HADIR.length) z.tambah('', 'catatan', '.txt', 'Akun ini belum memiliki data Hadir atau data cloud.');
  }
  if (gagal.length) z.tambah('', 'TIDAK-LENGKAP', '.txt', 'Bagian berikut gagal diambil. Ulangi ekspor sebelum menghapus akun.\r\n\r\n' + gagal.join('\r\n'));
  const u = URL.createObjectURL(z.selesai()), a = document.createElement('a');
  a.href = u; a.download = 'rutusdev-edu-ekspor-' + new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10) + '.zip';
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60_000);
  return gagal;
}
