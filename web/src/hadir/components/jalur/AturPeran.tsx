import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { ClassRoom, Jalur } from '../../types';
import { useStudents } from '../../hooks/useStudents';
import { useSimpanForm } from '../../hooks/useSimpanForm';
import { binaanBaru, binaanSebagian, jalurKelas, muridJalur } from '../../utils/jalur';
import { PRI, SEC } from '../common/btn';
import { PeranKelas } from './PeranKelas';

type Pilihan = { jalur: Jalur[]; binaan?: string[] | null };

interface MuridBkProps {
  cls: ClassRoom;
  binaan: string[] | null | undefined;
  onUbah: (ids: string[] | null) => void;
}

const MuridBk: React.FC<MuridBkProps> = ({ cls, binaan, onUbah }) => {
  const [buka, setBuka] = useState(false);
  const sebagian = binaan === undefined ? binaanSebagian(cls) : binaan !== null;
  const { students, isLoading } = useStudents(cls, buka || sebagian);
  const terpilih = new Set(binaan ?? muridJalur(students, cls, 'bk').map((s) => s.id));
  const tukar = (id: string) => onUbah(students.filter((s) => (s.id === id ? !terpilih.has(id) : terpilih.has(s.id))).map((s) => s.id));
  return (
    <div className="mt-3 border-t border-[#e5e0da] pt-3 text-xs text-slate-800">
      <p className="font-bold">Murid yang Anda ampu sebagai guru BK</p>
      <div className="mt-1 flex flex-wrap gap-x-4">
        <label className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
          <input type="radio" name={`bk-${cls.id}`} checked={!sebagian} onChange={() => onUbah(null)} className="w-4 h-4 accent-[#0369a1]" />
          Semua murid kelas ini
        </label>
        <label className="inline-flex items-center gap-2 min-h-[40px] cursor-pointer">
          <input type="radio" name={`bk-${cls.id}`} checked={sebagian} onChange={() => { setBuka(true); onUbah([]); }} className="w-4 h-4 accent-[#0369a1]" />
          Murid tertentu
        </label>
      </div>
      {sebagian && (isLoading ? (
        <div className="mt-1 h-10 rounded-xl bg-[#f4f1ee] animate-pulse" role="status" aria-label="Memuat daftar murid" />
      ) : (
        <>
          <p className="mt-1 text-slate-600" role="status">{terpilih.size} dari {students.length} murid dipilih.</p>
          <ul className="mt-1 max-h-60 overflow-y-auto grid sm:grid-cols-2 gap-x-3 rounded-xl border border-[#e5e0da] bg-white p-2">
            {students.map((s) => (
              <li key={s.id} className="min-w-0">
                <label className="flex items-center gap-2 min-h-[40px] cursor-pointer">
                  <input type="checkbox" checked={terpilih.has(s.id)} onChange={() => tukar(s.id)} className="w-4 h-4 shrink-0 accent-[#0369a1]" />
                  <span className="min-w-0 break-words">{s.noUrut}. {s.nama}</span>
                </label>
              </li>
            ))}
          </ul>
        </>
      ))}
    </div>
  );
};

interface Props {
  classes: ClassRoom[];
  onClose: () => void;
  onSimpan: (daftar: ClassRoom[]) => Promise<boolean>;
}

export const AturPeran: React.FC<Props> = ({ classes, onClose, onSimpan }) => {
  const { sibuk, simpan } = useSimpanForm(onClose);
  const [ubahan, setUbahan] = useState<Record<string, Pilihan>>({});
  const [err, setErr] = useState('');
  const ambil = (c: ClassRoom): Pilihan => ubahan[c.id] ?? { jalur: jalurKelas(c) };
  const ubah = (c: ClassRoom, p: Partial<Pilihan>) => { setErr(''); setUbahan((u) => ({ ...u, [c.id]: { ...ambil(c), ...p } })); };

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    const kosong = classes.find((c) => !ambil(c).jalur.length);
    if (kosong) { setErr(`Pilih minimal satu peran untuk ${kosong.nama}.`); return; }
    const hampa = classes.find((c) => { const p = ambil(c); return p.jalur.includes('bk') && p.binaan?.length === 0; });
    if (hampa) { setErr(`Pilih minimal satu murid yang Anda ampu di ${hampa.nama}.`); return; }
    const daftar = classes.filter((c) => ubahan[c.id]).map((c) => {
      const p = ubahan[c.id];
      return { ...c, jalur: p.jalur, bkMurid: p.binaan === undefined ? c.bkMurid ?? null : binaanBaru(c.bkMurid, p.binaan) };
    });
    void simpan(() => (daftar.length ? onSimpan(daftar) : true));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/50" role="dialog" aria-modal="true" aria-labelledby="peran-judul">
      <form onSubmit={kirim} className="w-full sm:max-w-xl bg-white border border-[#e5e0da] rounded-t-3xl sm:rounded-2xl p-4 sm:p-6 shadow-xl max-h-[94vh] overflow-y-auto space-y-4 text-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="peran-judul" className="text-base font-bold text-slate-900">Atur peran</h2>
            <p className="text-xs text-slate-600 mt-0.5">Satu kelas boleh memakai lebih dari satu peran. Absen yang sudah tersimpan tidak terhapus.</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-xl bg-red-600 hover:bg-red-700 text-white cursor-pointer shrink-0" aria-label="Tutup">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <ul className="space-y-3">
          {classes.map((c) => {
            const p = ambil(c);
            return (
              <PeranKelas key={c.id} nama={c.nama} nilai={p.jalur} onUbah={(jalur) => ubah(c, { jalur })}>
                {p.jalur.includes('bk') && <MuridBk cls={c} binaan={p.binaan} onUbah={(binaan) => ubah(c, { binaan })} />}
              </PeranKelas>
            );
          })}
        </ul>
        {err && <p role="alert" className="text-sm font-semibold text-red-700">{err}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className={SEC}>Batal</button>
          <button type="submit" disabled={sibuk} className={PRI}>{sibuk ? 'Menyimpan…' : 'Simpan peran'}</button>
        </div>
      </form>
    </div>
  );
};
