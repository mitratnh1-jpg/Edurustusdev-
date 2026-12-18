import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { ClassRoom } from '../../types';
import { HARI, hariDari, menit, sahJadwal, type Jadwal } from '../../../lib/jadwal';
import { useJamPresets } from '../../utils/jamPresets';
import { PRI } from '../common/btn';

type Baru = Omit<Jadwal, 'id'> & { id?: string };
interface Props {
  awal?: Jadwal | null;
  classes: ClassRoom[];
  mapelBawaan: string;
  sibuk: boolean;
  onClose: () => void;
  onSimpan: (j: Baru) => Promise<boolean>;
}

const F = 'w-full min-w-0 px-3 py-2 rounded-2xl border border-[#e5e0da] bg-[#f4f1ee] font-bold text-[16px] sm:text-sm focus:bg-white focus:outline-none';
const LAIN = '__lain__';

export const JadwalForm: React.FC<Props> = ({ awal, classes, mapelBawaan, sibuk, onClose, onSimpan }) => {
  const presets = useJamPresets();
  const [d, setD] = useState<Baru>(() => awal ? { ...awal } : { classId: classes[0]?.id ?? null, hari: Math.min(hariDari(), 6), mulai: presets[0]?.start || '07:00', selesai: presets[1]?.end || presets[0]?.end || '08:20', kelas: classes[0]?.nama ?? '', mapel: classes[0]?.mapel || mapelBawaan, ruang: '', catatan: '' });
  const [lain, setLain] = useState(() => !!awal && !awal.classId);
  const [err, setErr] = useState('');
  const ubah = (p: Partial<Baru>) => { setErr(''); setD((x) => ({ ...x, ...p })); };

  const pilihKelas = (v: string) => {
    if (v === LAIN) { setLain(true); ubah({ classId: null, kelas: '' }); return; }
    const c = classes.find((k) => k.id === v);
    setLain(false);
    const lama = classes.find((k) => k.id === d.classId)?.mapel || mapelBawaan;
    if (c) ubah({ classId: c.id, kelas: c.nama, mapel: !d.mapel.trim() || d.mapel === lama ? c.mapel || d.mapel : d.mapel });
  };

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sahJadwal(d)) { setErr(menit(d.selesai) <= menit(d.mulai) ? 'Jam selesai harus setelah jam mulai.' : 'Hari dan jam belum lengkap.'); return; }
    if (!d.kelas.trim()) { setErr('Pilih atau tulis kelas.'); return; }
    if (await onSimpan({ ...d, kelas: d.kelas.trim(), mapel: d.mapel.trim() })) onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/50" role="dialog" aria-modal="true" aria-labelledby="jf-judul">
      <form onSubmit={kirim} className="w-full sm:max-w-lg bg-white border border-[#e5e0da] rounded-t-3xl sm:rounded-2xl p-4 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto space-y-3.5 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="jf-judul" className="text-base font-bold text-slate-900">{awal ? 'Ubah jadwal' : 'Tambah jadwal'}</h2>
            <p className="text-xs text-slate-600 mt-0.5">Satu baris untuk satu kelas pada satu hari.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer shrink-0" aria-label="Tutup">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div>
          <label htmlFor="jf-hari" className="block font-bold text-slate-800 mb-1">Hari</label>
          <select id="jf-hari" className={F} value={d.hari} onChange={(e) => ubah({ hari: Number(e.target.value) })}>
            {HARI.slice(1).map((h, i) => <option key={h} value={i + 1}>{h}</option>)}
          </select>
        </div>

        {presets.length > 0 && (
          <div>
            <label htmlFor="jf-preset" className="block font-bold text-slate-800 mb-1">Isi dari jam pelajaran</label>
            <select id="jf-preset" className={F} value="" onChange={(e) => { const [a, b] = e.target.value.split('|').map(Number); const pa = presets[a], pb = presets[b]; if (pa && pb) ubah({ mulai: pa.start, selesai: pb.end }); }}>
              <option value="">Pilih rentang jam ke-...</option>
              {presets.map((p, i) => presets.slice(i, i + 4).map((q, k) => <option key={p.id + q.id} value={`${i}|${i + k}`}>{k ? `${p.label} s.d. ${q.label}` : p.label} ({p.start.replace(':', '.')} - {q.end.replace(':', '.')})</option>))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="block font-bold text-slate-800 mb-1">Mulai</span>
            <input type="time" required className={F} value={d.mulai} onChange={(e) => ubah({ mulai: e.target.value })} />
          </label>
          <label className="block min-w-0">
            <span className="block font-bold text-slate-800 mb-1">Selesai</span>
            <input type="time" required className={F} value={d.selesai} onChange={(e) => ubah({ selesai: e.target.value })} />
          </label>
        </div>

        <div>
          <label htmlFor="jf-kelas" className="block font-bold text-slate-800 mb-1">Kelas</label>
          <select id="jf-kelas" className={F} value={lain ? LAIN : d.classId ?? LAIN} onChange={(e) => pilihKelas(e.target.value)}>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
            <option value={LAIN}>Kelas lain (belum ada di Hadir)</option>
          </select>
        </div>
        {lain && (
          <label className="block">
            <span className="block font-bold text-slate-800 mb-1">Nama kelas</span>
            <input className={F} maxLength={60} required value={d.kelas} onChange={(e) => ubah({ kelas: e.target.value })} placeholder="Contoh: VIII C" />
          </label>
        )}

        <label className="block">
          <span className="block font-bold text-slate-800 mb-1">Mata pelajaran</span>
          <input className={F} maxLength={120} value={d.mapel} onChange={(e) => ubah({ mapel: e.target.value })} placeholder="Contoh: Matematika" />
        </label>

        <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3">
          <label className="block min-w-0">
            <span className="block font-bold text-slate-800 mb-1">Ruang (opsional)</span>
            <input className={F} maxLength={60} value={d.ruang} onChange={(e) => ubah({ ruang: e.target.value })} placeholder="R.12, Lab IPA" />
          </label>
          <label className="block min-w-0">
            <span className="block font-bold text-slate-800 mb-1">Catatan (opsional)</span>
            <input className={F} maxLength={200} value={d.catatan} onChange={(e) => ubah({ catatan: e.target.value })} placeholder="Minggu ganjil saja" />
          </label>
        </div>

        {err && <p role="alert" className="text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{err}</p>}

        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <button type="submit" disabled={sibuk} className={PRI}>{sibuk ? 'Menyimpan...' : 'Simpan jadwal'}</button>
        </div>
      </form>
    </div>
  );
};
