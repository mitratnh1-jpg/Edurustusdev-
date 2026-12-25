import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ClipboardPaste, GraduationCap, PencilLine, Users } from 'lucide-react';
import { ClassRoom, Jalur, Student } from '../types';
import { StudentImportModal } from './StudentImportModal';
import type { NewStudentInput } from '../hooks/useStudents';
import { HARI, rentang, untukKelas, urut, type Jadwal } from '../../lib/jadwal';
import { PRI, SEC } from './common/btn';
import { belumBerperan, punyaJalur } from '../utils/jalur';
import { KartuPeran, PeranKelas } from './jalur/PeranKelas';

const JadwalForm = lazy(() => import('./jadwal/JadwalForm').then((m) => ({ default: m.JadwalForm })));
const JadwalTempel = lazy(() => import('./jadwal/JadwalTempel').then((m) => ({ default: m.JadwalTempel })));

type BaruJadwal = Omit<Jadwal, 'id'>;

interface SetupWizardProps {
  peranAwal: Jalur[] | null;
  onPeran: (pilihan: Record<string, Jalur[]> | Jalur[] | null) => Promise<boolean>;
  activeClass: ClassRoom | null;
  students: Student[];
  onCreateClass: () => void;
  onImport: (students: NewStudentInput[], mode: 'append' | 'replace') => Promise<unknown>;
  onDone: () => void;
  classes: ClassRoom[];
  jadwal: Jadwal[];
  jadwalError: string;
  mapelBawaan: string;
  sibuk: boolean;
  onSimpanJadwal: (j: BaruJadwal & { id?: string }) => Promise<boolean>;
  onTambahBanyakJadwal: (rows: BaruJadwal[], ganti: boolean) => Promise<boolean>;
}

const Step = ({ n, on, done, label }: { n: number; on: boolean; done: boolean; label: string }) => (
  <li className={`flex items-center gap-2 text-xs font-bold ${on ? 'text-slate-900' : 'text-slate-500'}`}>
    <span className={`w-7 h-7 rounded-full flex items-center justify-center border ${done ? 'bg-emerald-600 border-emerald-600 text-white' : on ? 'bg-[#0369a1] border-[#0369a1] text-white' : 'bg-white border-[#e5e0da]'}`}>{done ? '✓' : n}</span>
    {label}
  </li>
);

export const SetupWizard: React.FC<SetupWizardProps> = ({ peranAwal, onPeran, activeClass, students, onCreateClass, onImport, onDone, classes, jadwal, jadwalError, mapelBawaan, sibuk, onSimpanJadwal, onTambahBanyakJadwal }) => {
  const [mode, setMode] = useState<'pilih' | 'manual'>('pilih');
  const [teks, setTeks] = useState('');
  const [gender, setGender] = useState<'L' | 'P'>('L');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [parser, setParser] = useState(false);
  const [ke3, setKe3] = useState(() => students.length > 0);
  const [formJadwal, setFormJadwal] = useState(false);
  const [tempelJadwal, setTempelJadwal] = useState(false);
  const jadwalKelas = useMemo(() => (activeClass ? urut(untukKelas(jadwal, { id: activeClass.id, nama: activeClass.nama, mapel: activeClass.mapel })) : []), [jadwal, activeClass]);
  const adaJadwal = jadwalKelas.length > 0;
  const belum = classes.filter(belumBerperan);
  const peranSudah = classes.length ? belum.length === 0 : Boolean(peranAwal?.length);
  const mengajar = activeClass ? punyaJalur(activeClass, 'mapel') : Boolean(peranAwal?.includes('mapel'));
  const step = !peranSudah ? 1 : activeClass && mengajar && ke3 && students.length > 0 ? 3 : 2;
  const [peranSatu, setPeranSatu] = useState<Jalur[]>([]);
  const [peranBanyak, setPeranBanyak] = useState<Record<string, Jalur[]>>({});
  const peranKelas = (id: string): Jalur[] => peranBanyak[id] ?? ['mapel'];

  const simpanPeran = async () => {
    const banyak = belum.length > 1;
    const kosong = banyak ? belum.find((c) => !peranKelas(c.id).length) : undefined;
    if (kosong || (!banyak && !peranSatu.length)) { setErr(kosong ? `Pilih minimal satu peran untuk ${kosong.nama}.` : 'Pilih minimal satu peran.'); return; }
    setBusy(true); setErr('');
    const ok = await onPeran(classes.length ? Object.fromEntries(belum.map((c) => [c.id, banyak ? peranKelas(c.id) : peranSatu])) : peranSatu);
    setBusy(false);
    if (!ok) setErr('Peran belum tersimpan. Periksa sambungan, lalu coba lagi.');
  };
  const nama = teks.split(/\r?\n/).map(t => t.replace(/^\s*\d+[.)]\s*/, '').trim()).filter(Boolean);

  const simpanManual = async () => {
    if (!nama.length) { setErr('Tulis minimal satu nama murid.'); return; }
    setBusy(true); setErr('');
    const r = await onImport(nama.map(n => ({ nisn: '', nama: n.slice(0, 120), gender, kontakOrtu: '', catatan: '' })), 'append');
    setBusy(false);
    if (r) { setTeks(''); setMode('pilih'); } else setErr('Daftar murid belum tersimpan. Coba lagi.');
  };

  return (
    <section className="max-w-2xl mx-auto my-4 sm:my-8 bg-white rounded-2xl border border-[#e5e0da] shadow-sm p-5 sm:p-7" aria-labelledby="setup-judul">
      <ol className="flex flex-wrap gap-x-6 gap-y-2 mb-5">
        <Step n={1} on={step === 1} done={step > 1} label="Pilih peran" />
        <Step n={2} on={step === 2} done={students.length > 0} label="Isi data murid" />
        {(!peranSudah || mengajar) && <Step n={3} on={step === 3} done={adaJadwal} label="Isi jadwal mapel" />}
      </ol>

      {step === 1 ? (
        <div>
          <h2 id="setup-judul" className="text-lg font-bold text-slate-900">Langkah 1: pilih peran Anda{belum.length === 1 ? ` di kelas ${belum[0].nama}` : ''}</h2>
          <p className="text-sm text-slate-600 mt-1 mb-4">Boleh satu, dua, atau ketiganya. Peran menentukan cara absen dan bisa diubah kapan saja di menu Presensi.</p>
          {belum.length > 1 ? (
            <ul className="space-y-3">
              {belum.map((c) => <PeranKelas key={c.id} nama={c.nama} nilai={peranKelas(c.id)} onUbah={(v) => { setErr(''); setPeranBanyak((p) => ({ ...p, [c.id]: v })); }} />)}
            </ul>
          ) : (
            <KartuPeran nilai={peranSatu} onUbah={(v) => { setErr(''); setPeranSatu(v); }} />
          )}
          {err && <p role="alert" className="mt-3 text-sm text-red-700">{err}</p>}
          <div className="mt-5 border-t border-[#e5e0da] pt-4 flex justify-end">
            <button type="button" disabled={busy} onClick={simpanPeran} className="px-5 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#075985] font-bold text-sm text-white min-h-[44px] disabled:opacity-60 cursor-pointer">{busy ? 'Menyimpan…' : 'Simpan peran dan lanjut'}</button>
          </div>
        </div>
      ) : step === 2 && !activeClass ? (
        <div className="text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#0369a1] mx-auto flex items-center justify-center mb-3 text-white"><GraduationCap className="w-7 h-7" /></div>
          <h2 id="setup-judul" className="text-lg font-bold text-slate-900">Langkah 2: buat kelas, lalu isi muridnya</h2>
          <p className="text-sm text-slate-600 mt-1 mb-5">Presensi, nilai, jurnal, dan rekap semuanya tersimpan per kelas. Buat kelas dulu, lalu isi daftar muridnya.</p>
          <button type="button" onClick={onCreateClass} className="px-5 py-3 rounded-2xl bg-[#0369a1] hover:bg-[#075985] font-bold text-sm text-white min-h-[44px]">Buat kelas</button>
          <p className="mt-3"><button type="button" onClick={() => void onPeran(null)} className="text-xs font-bold text-sky-800 underline cursor-pointer min-h-[44px]">Ubah peran</button></p>
        </div>
      ) : step === 2 ? (
        <div>
          <h2 id="setup-judul" className="text-lg font-bold text-slate-900">Langkah 2: isi data murid kelas {activeClass?.nama}</h2>
          <p className="text-sm text-slate-600 mt-1">Daftar murid dipakai untuk presensi, buku nilai, dan dipilih murid saat mengerjakan kuis atau lembar kerja PRO, jadi nilainya bisa masuk ke Hadir.</p>
          {students.length > 0 && (
            <p role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-900"><Users className="inline w-4 h-4 mr-1" />{students.length} murid tersimpan. Tambah lagi bila perlu, atau lanjutkan.</p>
          )}
          {mode === 'pilih' ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button type="button" onClick={() => setMode('manual')} className="text-left rounded-2xl border border-[#e5e0da] p-4 hover:border-[#0369a1] min-h-[44px]">
                <PencilLine className="w-6 h-6 text-[#0369a1]" />
                <b className="block mt-2 text-sm text-slate-900">Ketik manual</b>
                <span className="block text-xs text-slate-600 mt-1">Tulis satu nama per baris. Cocok untuk kelas kecil.</span>
              </button>
              <button type="button" onClick={() => setParser(true)} className="text-left rounded-2xl border border-[#e5e0da] p-4 hover:border-[#0369a1] min-h-[44px]">
                <ClipboardPaste className="w-6 h-6 text-[#0369a1]" />
                <b className="block mt-2 text-sm text-slate-900">Tempel atau unggah (parser)</b>
                <span className="block text-xs text-slate-600 mt-1">Tempel dari Excel/Spreadsheet atau unggah berkas. NISN, jenis kelamin, dan kontak orang tua ikut terbaca.</span>
              </button>
            </div>
          ) : (
            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700" htmlFor="setup-nama">Nama murid, satu per baris</label>
              <textarea id="setup-nama" value={teks} onChange={e => setTeks(e.target.value)} rows={8} className="mt-1 w-full rounded-xl border border-[#e5e0da] p-3 text-sm" placeholder={'Ahmad Fauzi\nBunga Lestari\nCitra Dewi'} />
              <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
                <span className="text-xs font-bold text-slate-700">Jenis kelamin awal</span>
                <label className="inline-flex items-center gap-1"><input type="radio" name="setup-g" checked={gender === 'L'} onChange={() => setGender('L')} /> L</label>
                <label className="inline-flex items-center gap-1"><input type="radio" name="setup-g" checked={gender === 'P'} onChange={() => setGender('P')} /> P</label>
                <span className="text-xs text-slate-500">Bisa diubah per murid nanti.</span>
              </div>
              {err && <p role="alert" className="mt-2 text-sm text-red-700">{err}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={simpanManual} className="px-4 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#075985] font-bold text-sm text-white min-h-[44px] disabled:opacity-60">{busy ? 'Menyimpan…' : `Simpan ${nama.length || ''} murid`}</button>
                <button type="button" onClick={() => { setMode('pilih'); setErr(''); }} className="px-4 py-2.5 rounded-2xl border border-[#e5e0da] font-bold text-sm text-slate-700 min-h-[44px]">Pilih cara lain</button>
              </div>
            </div>
          )}
          <div className="mt-5 border-t border-[#e5e0da] pt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500">{students.length ? 'Data murid bisa diubah kapan saja di menu Data Murid.' : mengajar ? 'Langkah ini wajib, disusul jadwal mapel, sebelum memakai Hadir.' : 'Langkah ini wajib sebelum memakai Hadir.'}</span>
            <button type="button" disabled={!students.length} onClick={() => (mengajar ? setKe3(true) : onDone())} className="px-5 py-2.5 rounded-2xl bg-[#0369a1] hover:bg-[#075985] font-bold text-sm text-white min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed">{mengajar ? 'Lanjut: isi jadwal mapel' : 'Selesai, mulai pakai Hadir'}</button>
          </div>
        </div>
      ) : (
        <div>
          <h2 id="setup-judul" className="text-lg font-bold text-slate-900">Langkah 3: isi jadwal mapel kelas {activeClass?.nama}</h2>
          <p className="text-sm text-slate-600 mt-1">Jadwal mapel wajib diisi agar presensi, agenda mengajar, dan beranda akun saling tersambung. Setiap pertemuan presensi otomatis memakai mapel dan jam dari jadwal ini.</p>
          {adaJadwal ? (
            <div role="status" className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
              <p className="text-sm font-semibold text-emerald-900">{jadwalKelas.length} baris jadwal tersimpan untuk kelas {activeClass?.nama}.</p>
              <ul className="mt-1.5 space-y-1">
                {jadwalKelas.map((j) => <li key={j.id} className="text-xs text-emerald-950 break-words"><b>{HARI[j.hari]}</b> {rentang(j)} · {j.mapel || '-'}{j.ruang ? ` · ${j.ruang}` : ''}</li>)}
              </ul>
            </div>
          ) : jadwalError ? (
            <p role="alert" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 break-words">{jadwalError} Anda tetap bisa lanjut dan mengisi jadwal nanti di menu Jadwal.</p>
          ) : (
            <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950">Belum ada jadwal untuk kelas {activeClass?.nama}. Tambahkan minimal satu baris.</p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setFormJadwal(true)} className={PRI}>Tambah jadwal</button>
            <button type="button" onClick={() => setTempelJadwal(true)} className={SEC}>Tempel jadwal</button>
          </div>
          <div className="mt-5 border-t border-[#e5e0da] pt-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => setKe3(false)} className="text-xs font-bold text-sky-800 underline cursor-pointer min-h-[44px]">Kembali ke data murid</button>
            <button type="button" disabled={!adaJadwal && !jadwalError} onClick={onDone} className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 font-bold text-sm text-white min-h-[44px] disabled:opacity-50 disabled:cursor-not-allowed">Selesai, mulai pakai Hadir</button>
          </div>
        </div>
      )}
      <Suspense fallback={null}>
        {formJadwal && activeClass && <JadwalForm classes={[activeClass]} mapelBawaan={mapelBawaan} sibuk={sibuk} onClose={() => setFormJadwal(false)} onSimpan={onSimpanJadwal} />}
        {tempelJadwal && <JadwalTempel classes={classes} jadwal={jadwal} mapelBawaan={mapelBawaan} sibuk={sibuk} onClose={() => setTempelJadwal(false)} onSimpan={onTambahBanyakJadwal} />}
      </Suspense>
      {parser && activeClass && (
        <StudentImportModal isOpen onClose={() => setParser(false)} activeClass={activeClass} existing={students} onImportStudents={(rows, m) => { onImport(rows, m); setParser(false); }} />
      )}
    </section>
  );
};
