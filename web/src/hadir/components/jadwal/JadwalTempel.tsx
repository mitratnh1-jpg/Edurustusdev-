import React, { useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { ClassRoom } from '../../types';
import { HARI, MAKS_JADWAL, bacaJadwal, cocokKelas, sahJadwal, type HasilBaca, type Jadwal, type JadwalDraft } from '../../../lib/jadwal';
import { useJamPresets } from '../../utils/jamPresets';
import { DANGER, PRI, SEC } from '../common/btn';

interface Props {
  classes: ClassRoom[];
  jadwal: Jadwal[];
  mapelBawaan: string;
  sibuk: boolean;
  onClose: () => void;
  onSimpan: (rows: Omit<Jadwal, 'id'>[], ganti: boolean) => Promise<boolean>;
}

const CONTOH = `Senin 07.00 - 08.20 VIII B Matematika
Senin 10.00 - 11.20 IX A Matematika R.12

SELASA
Jam ke 1-2 VIII C Matematika
09.30 - 10.50 IX B Matematika Lab IPA

Hari\tJam\tKelas\tMapel\tRuang
Kamis\t07:00-08:20\tVIII B\tMatematika\tR.7`;

const F = 'w-full min-w-0 px-2.5 py-1.5 rounded-xl border border-[#e5e0da] bg-white font-bold text-[16px] sm:text-xs focus:outline-none';

const kunci = (j: Omit<Jadwal, 'id'>) => [j.hari, j.mulai.slice(0, 5), j.selesai.slice(0, 5), j.kelas, j.mapel].join('|').toLowerCase().replace(/\s+/g, ' ');

export const JadwalTempel: React.FC<Props> = ({ classes, jadwal, mapelBawaan, sibuk, onClose, onSimpan }) => {
  const jumlahSekarang = jadwal.length;
  const presets = useJamPresets();
  const [teks, setTeks] = useState('');
  const [hasil, setHasil] = useState<HasilBaca | null>(null);
  const [rows, setRows] = useState<JadwalDraft[]>([]);
  const [err, setErr] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const kelas = useMemo(() => classes.map((c) => ({ id: c.id, nama: c.nama, mapel: c.mapel })), [classes]);

  const baca = (t = teks) => {
    setErr('');
    const h = bacaJadwal(t, { kelas, presets, mapelBawaan });
    setHasil(h);
    setRows(h.rows);
    if (!h.rows.length) setErr('Belum ada baris jadwal yang terbaca. Pastikan tiap baris berisi hari, jam, dan kelas.');
  };

  const bukaFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 200 * 1024) { setErr('Berkas terlalu besar. Maksimal 200 KB.'); return; }
    const t = await f.text();
    setTeks(t);
    baca(t);
  };

  const ubah = (i: number, p: Partial<JadwalDraft>) => setRows((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const ubahKelas = (i: number, v: string) => { const ref = cocokKelas(v, kelas); ubah(i, { kelas: v, classId: ref?.id ?? null }); };
  const sah = rows.filter((r) => sahJadwal(r) && r.kelas.trim());
  const tidakSah = rows.length - sah.length;
  const unik = sah.filter((r, i) => sah.findIndex((x) => kunci(x) === kunci(r)) === i);
  const sudahAda = new Set(jadwal.map(kunci));
  const tambahan = unik.filter((r) => !sudahAda.has(kunci(r)));

  const simpan = async (ganti: boolean) => {
    setErr('');
    const dipakai = ganti ? unik : tambahan;
    if (!sah.length) { setErr('Belum ada baris yang lengkap.'); return; }
    if (!dipakai.length) { setErr('Semua baris ini sudah ada di jadwal Anda.'); return; }
    if ((ganti ? 0 : jumlahSekarang) + dipakai.length > MAKS_JADWAL) { setErr(`Jadwal maksimal ${MAKS_JADWAL} baris. Sekarang ada ${jumlahSekarang} baris.`); return; }
    if (ganti && !window.confirm(`Ganti semua jadwal? ${jumlahSekarang} baris lama dihapus dan diganti ${dipakai.length} baris baru.`)) return;
    const data = dipakai.map(({ baris: _b, catatanBaca: _c, ...j }) => ({ ...j, kelas: j.kelas.trim(), mapel: j.mapel.trim() }));
    if (await onSimpan(data, ganti)) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/50" role="dialog" aria-modal="true" aria-labelledby="jt-judul">
      <div className="w-full sm:max-w-3xl bg-white border border-[#e5e0da] rounded-t-3xl sm:rounded-2xl p-4 sm:p-6 shadow-xl max-h-[94vh] overflow-y-auto space-y-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="jt-judul" className="text-base font-bold text-slate-900">Tempel jadwal</h2>
            <p className="text-xs text-slate-600 mt-0.5 break-words">Salin dari spreadsheet, dokumen, atau pesan. Hadir membaca hari, jam, kelas, mata pelajaran, dan ruang. Periksa hasilnya sebelum disimpan.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer shrink-0" aria-label="Tutup">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <label className="block">
          <span className="sr-only">Teks jadwal</span>
          <textarea value={teks} onChange={(e) => setTeks(e.target.value)} rows={7} maxLength={40000} spellCheck={false} className="w-full px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-mono text-[16px] sm:text-xs focus:bg-white focus:outline-none" placeholder={'Contoh:\nSenin 07.00 - 08.20 VIII B Matematika\nSelasa Jam ke 3-4 IX A Matematika R.12'} />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={PRI} disabled={!teks.trim()} onClick={() => baca()}>Baca jadwal</button>
          <button type="button" className={SEC} onClick={() => { setTeks(CONTOH); baca(CONTOH); }}>Pakai contoh</button>
          <button type="button" className={SEC} onClick={() => file.current?.click()}>Buka berkas CSV atau TXT</button>
          <input ref={file} type="file" accept=".csv,.tsv,.txt,text/plain,text/csv" className="hidden" onChange={(e) => { void bukaFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <p className="text-[11px] text-slate-500">"Jam ke-1-2" memakai preset jam pelajaran yang Anda atur di formulir presensi{presets.length ? ` (${presets.length} preset tersimpan)` : ' (belum ada preset)'}.</p>

        {err && <p role="alert" className="text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{err}</p>}

        {hasil && rows.length > 0 && (
          <section aria-label="Hasil baca" className="space-y-2">
            <p className="text-xs font-bold text-slate-700" role="status">{sah.length} baris siap disimpan{tidakSah ? `, ${tidakSah} perlu diperbaiki` : ''}.{tambahan.length < sah.length ? ` ${sah.length - tambahan.length} baris sama dengan jadwal yang sudah ada atau ganda, jadi tidak ditambahkan.` : ''}</p>
            <ul className="space-y-2">
              {rows.map((r, i) => {
                const bad = !sahJadwal(r) || !r.kelas.trim();
                return (
                  <li key={i} className={`rounded-2xl border p-2.5 ${bad ? 'border-rose-300 bg-rose-50' : 'border-[#e5e0da] bg-[#fcfbfa]'}`}>
                    <div className="grid grid-cols-2 sm:grid-cols-[7rem_minmax(0,1fr)_6.5rem_6.5rem_minmax(0,1.4fr)_auto] gap-2 items-end">
                      <label className="min-w-0"><span className="block text-[10px] font-bold text-slate-500">Hari</span>
                        <select aria-label={`Hari baris ${r.baris}`} className={F} value={r.hari} onChange={(e) => ubah(i, { hari: Number(e.target.value) })}>{HARI.slice(1).map((h, k) => <option key={h} value={k + 1}>{h}</option>)}</select></label>
                      <label className="min-w-0"><span className="block text-[10px] font-bold text-slate-500">Kelas</span>
                        <input className={F} list="jt-kelas" value={r.kelas} maxLength={60} onChange={(e) => ubahKelas(i, e.target.value)} /></label>
                      <label className="min-w-0"><span className="block text-[10px] font-bold text-slate-500">Mulai</span>
                        <input type="time" className={F} value={r.mulai} onChange={(e) => ubah(i, { mulai: e.target.value })} /></label>
                      <label className="min-w-0"><span className="block text-[10px] font-bold text-slate-500">Selesai</span>
                        <input type="time" className={F} value={r.selesai} onChange={(e) => ubah(i, { selesai: e.target.value })} /></label>
                      <label className="min-w-0 col-span-2 sm:col-span-1"><span className="block text-[10px] font-bold text-slate-500">Mata pelajaran</span>
                        <input className={F} value={r.mapel} maxLength={120} onChange={(e) => ubah(i, { mapel: e.target.value })} /></label>
                      <button type="button" onClick={() => setRows((x) => x.filter((_, k) => k !== i))} className="col-span-2 sm:col-span-1 px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer" aria-label={`Buang baris ${r.baris}`}>Buang</button>
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 break-words">Baris {r.baris}{r.ruang ? ` · Ruang ${r.ruang}` : ''}{r.classId ? ' · tersambung ke kelas Hadir' : ''}{r.catatanBaca.length ? ' · ' + r.catatanBaca.join(' ') : ''}</p>
                  </li>
                );
              })}
            </ul>
            <datalist id="jt-kelas">{classes.map((c) => <option key={c.id} value={c.nama} />)}</datalist>
          </section>
        )}

        {hasil && hasil.lewat.length > 0 && (
          <details className="rounded-2xl border border-amber-200 bg-amber-50 p-3">
            <summary className="text-xs font-bold text-amber-950 cursor-pointer">{hasil.lewat.length} baris dilewati</summary>
            <ul className="mt-2 space-y-1">
              {hasil.lewat.slice(0, 30).map((l) => <li key={l.baris} className="text-[11px] text-amber-950 break-words"><b>Baris {l.baris}:</b> {l.teks} · {l.alasan}</li>)}
            </ul>
          </details>
        )}

        {sah.length > 0 && (
          <div className="flex flex-wrap justify-end gap-2 pt-1 border-t border-slate-100">
            {jumlahSekarang > 0 && <button type="button" disabled={sibuk} className={DANGER} onClick={() => void simpan(true)}>Ganti semua jadwal</button>}
            <button type="button" disabled={sibuk} className={PRI} onClick={() => void simpan(false)}>{sibuk ? 'Menyimpan...' : `Tambahkan ${tambahan.length} baris`}</button>
          </div>
        )}
      </div>
    </div>
  );
};
