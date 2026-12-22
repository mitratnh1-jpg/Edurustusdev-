import React, { Suspense, lazy, useMemo, useState } from 'react';
import { BellOff, BellRing, CalendarClock, ClipboardPaste, Plus } from 'lucide-react';
import type { ClassRoom } from '../../types';
import { HARI, MAKS_JADWAL, hariDari, rentang, status, urut, type Jadwal } from '../../../lib/jadwal';
import { TAUTAN_MATIKAN, bisaPengingat, tautanPengingat } from '../../../lib/pengingat';
import { DANGER, PRI, SEC } from '../common/btn';

const JadwalForm = lazy(() => import('./JadwalForm').then((m) => ({ default: m.JadwalForm })));
const JadwalTempel = lazy(() => import('./JadwalTempel').then((m) => ({ default: m.JadwalTempel })));

type Baru = Omit<Jadwal, 'id'>;
interface Props {
  jadwal: Jadwal[];
  isLoading: boolean;
  error: string;
  classes: ClassRoom[];
  mapelBawaan: string;
  sibuk: boolean;
  onSimpan: (j: Baru & { id?: string }) => Promise<boolean>;
  onTambahBanyak: (rows: Baru[], ganti: boolean) => Promise<boolean>;
  onHapus: (ids: string[]) => Promise<boolean>;
  onMulai: (j: Jadwal) => void;
}

const LABEL: Record<string, string> = { berlangsung: 'Berlangsung', nanti: 'Nanti', selesai: 'Selesai' };
const WARNA: Record<string, string> = { berlangsung: 'bg-[#dcfce7] text-emerald-900', nanti: 'bg-[#e0f2fe] text-sky-950', selesai: 'bg-slate-100 text-slate-600' };

export const JadwalView: React.FC<Props> = ({ jadwal, isLoading, error, classes, mapelBawaan, sibuk, onSimpan, onTambahBanyak, onHapus, onMulai }) => {
  const [form, setForm] = useState<Jadwal | null | 'baru'>(null);
  const [tempel, setTempel] = useState(false);
  const hariIni = hariDari();
  const now = new Date();
  const perHari = useMemo(() => { const m = new Map<number, Jadwal[]>(); urut(jadwal).forEach((j) => m.set(j.hari, [...(m.get(j.hari) || []), j])); return m; }, [jadwal]);
  const hari = [1, 2, 3, 4, 5, 6, 7].filter((h) => h <= 6 || perHari.has(7));
  const terhubung = (j: Jadwal) => !!j.classId && classes.some((c) => c.id === j.classId);
  const WAJIB = ' Setiap kelas wajib punya jadwal mapel, jadi Anda akan diminta mengisinya lagi.';
  const hapus = (j: Jadwal) => { const terakhir = !!j.classId && jadwal.filter((x) => x.classId === j.classId).length === 1; if (window.confirm(`Hapus jadwal ${HARI[j.hari]} ${rentang(j)} ${j.kelas}?${terakhir ? WAJIB : ''}`)) void onHapus([j.id]); };
  const hapusSemua = () => { if (window.confirm(`Hapus semua ${jadwal.length} baris jadwal? Data presensi dan jurnal tidak ikut terhapus.${WAJIB}`)) void onHapus(jadwal.map((j) => j.id)); };

  if (isLoading) {
    return (
      <div className="space-y-3" role="status" aria-label="Memuat jadwal">
        <div className="h-24 rounded-2xl bg-white border border-[#e5e0da] animate-pulse" />
        <div className="h-40 rounded-2xl bg-white border border-[#e5e0da] animate-pulse" />
      </div>
    );
  }

  const today = perHari.get(hariIni) || [];
  return (
    <div className="space-y-5">
      <section className="bg-white rounded-2xl border border-[#e5e0da] p-4 sm:p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">Jadwal mengajar</h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 break-words">Isi manual atau tempel dari spreadsheet. Jadwal dipakai untuk membuat presensi, mengisi jurnal, dan muncul di beranda akun serta aplikasi lain.</p>
          </div>
          <span className="text-[11px] font-mono font-bold bg-[#f4f1ee] border border-[#e5e0da] rounded-lg px-2 py-1 shrink-0">{jadwal.length}/{MAKS_JADWAL} baris</span>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          <button type="button" className={PRI} onClick={() => setForm('baru')} disabled={jadwal.length >= MAKS_JADWAL}><Plus className="w-4 h-4" aria-hidden="true" />Tambah jadwal</button>
          <button type="button" className={SEC} onClick={() => setTempel(true)}><ClipboardPaste className="w-4 h-4" aria-hidden="true" />Tempel jadwal</button>
        </div>
        {bisaPengingat() && (
          <div className="mt-4 rounded-2xl border border-[#e5e0da] bg-[#fcfbfa] p-3">
            <p className="text-xs text-slate-600 break-words">HP ini memberi notifikasi sebelum jam mengajar, juga saat luring. Tekan Pasang lagi setelah jadwal diubah.</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {jadwal.length > 0 && <a href={tautanPengingat(jadwal)} target="_top" className={`${SEC} w-fit min-h-[44px]`}><BellRing className="w-4 h-4 shrink-0" aria-hidden="true" />Pasang pengingat mengajar</a>}
              <a href={TAUTAN_MATIKAN} target="_top" className={`${SEC} w-fit min-h-[44px]`}><BellOff className="w-4 h-4 shrink-0" aria-hidden="true" />Matikan pengingat</a>
            </div>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
      </section>

      <section className="bg-white rounded-2xl border border-[#e5e0da] p-4 sm:p-6 shadow-sm" aria-labelledby="jd-hari-ini">
        <h2 id="jd-hari-ini" className="text-base font-bold text-slate-900 flex items-center gap-2"><CalendarClock className="w-4 h-4 text-[#0369a1]" aria-hidden="true" />Hari ini, {HARI[hariIni]}</h2>
        {today.length === 0 ? (
          <p className="text-xs text-slate-600 mt-2">Tidak ada jadwal mengajar hari ini.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {today.map((j) => {
              const st = status(j, now);
              return (
                <li key={j.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-2xl border border-[#e5e0da] bg-[#fcfbfa] p-3">
                  <div className="flex items-center justify-between gap-2 sm:justify-start shrink-0">
                    <span className="font-mono font-bold text-sm text-slate-900">{rentang(j)}</span>
                    <span className={`text-[10px] font-bold rounded-full px-2 py-0.5 ${WARNA[st]}`}>{LABEL[st]}</span>
                  </div>
                  <div className="min-w-0 sm:flex-1">
                    <p className="font-bold text-sm text-slate-900 break-words">{j.kelas}</p>
                    <p className="text-xs text-slate-600 break-words">{j.mapel || '-'}{j.ruang ? ` · ${j.ruang}` : ''}</p>
                  </div>
                  {terhubung(j) && st !== 'selesai' && <button type="button" className={`${PRI} justify-center`} onClick={() => onMulai(j)}>Mulai presensi</button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="bg-white rounded-2xl border border-[#e5e0da] p-4 sm:p-6 shadow-sm" aria-labelledby="jd-minggu">
        <h2 id="jd-minggu" className="text-base font-bold text-slate-900">Jadwal mingguan</h2>
        {jadwal.length === 0 ? (
          <p className="text-xs text-slate-600 mt-2">Belum ada jadwal. Tekan Tambah jadwal atau Tempel jadwal.</p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {hari.map((h) => (
              <div key={h} className={`rounded-2xl border p-3 ${h === hariIni ? 'border-[#0369a1] bg-[#f0f9ff]' : 'border-[#e5e0da] bg-[#fcfbfa]'}`}>
                <h3 className="text-sm font-bold text-slate-900">{HARI[h]}</h3>
                {(perHari.get(h) || []).length === 0 ? <p className="text-[11px] text-slate-500 mt-1">Kosong</p> : (
                  <ul className="mt-2 space-y-2">
                    {(perHari.get(h) || []).map((j) => (
                      <li key={j.id} className="rounded-xl bg-white border border-[#e5e0da] p-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold text-slate-900">{rentang(j)}</p>
                            <p className="text-sm font-bold text-slate-900 break-words">{j.kelas}</p>
                            <p className="text-[11px] text-slate-600 break-words">{j.mapel || '-'}{j.ruang ? ` · ${j.ruang}` : ''}{j.catatan ? ` · ${j.catatan}` : ''}</p>
                            {!terhubung(j) && <p className="text-[10px] text-amber-800 font-bold mt-0.5">Kelas belum ada di Hadir</p>}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          <button type="button" className="px-2.5 py-1 rounded-lg border border-[#e5e0da] bg-white hover:bg-[#f4f1ee] text-[11px] font-bold cursor-pointer" onClick={() => setForm(j)} aria-label={`Ubah jadwal ${HARI[j.hari]} ${rentang(j)} ${j.kelas}`}>Ubah</button>
                          <button type="button" className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer" onClick={() => hapus(j)} aria-label={`Hapus jadwal ${HARI[j.hari]} ${rentang(j)} ${j.kelas}`}>Hapus</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
        {jadwal.length > 0 && <div className="flex justify-end mt-4"><button type="button" className={DANGER} disabled={sibuk} onClick={hapusSemua}>Hapus semua jadwal</button></div>}
      </section>

      <Suspense fallback={null}>
        {form && <JadwalForm awal={form === 'baru' ? null : form} classes={classes} mapelBawaan={mapelBawaan} sibuk={sibuk} onClose={() => setForm(null)} onSimpan={onSimpan} />}
        {tempel && <JadwalTempel classes={classes} jumlahSekarang={jadwal.length} mapelBawaan={mapelBawaan} sibuk={sibuk} onClose={() => setTempel(false)} onSimpan={onTambahBanyak} />}
      </Suspense>
    </div>
  );
};
