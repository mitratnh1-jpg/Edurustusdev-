import React, { useEffect, useState } from 'react';
import { KARTU_BIRU } from './slideKartu';
import type { Slide } from '../materi/utils/materiHtml';
import { muatRiwayat, simpanRiwayat, tambahRevisi, type Revisi } from '../materi/utils/slideRiwayat';

interface Props { kunciUnit: string; slides: Slide[]; onPulihkan: (s: Slide[]) => void; daftarKey?: number }

/** Riwayat revisi lintas sesi (tersimpan di peramban per unit; maks. 8 titik). Memulihkan selalu menyimpan keadaan saat ini lebih dulu. */
export const SlideRevisiPanel: React.FC<Props> = ({ kunciUnit, slides, onPulihkan, daftarKey }) => {
  const [buka, setBuka] = useState(false);
  const [daftar, setDaftar] = useState<Revisi[]>([]);
  const [pesan, setPesan] = useState('');
  useEffect(() => setDaftar(muatRiwayat(kunciUnit)), [kunciUnit, daftarKey]);
  const simpan = (label: string) => {
    const next = tambahRevisi(muatRiwayat(kunciUnit), slides, label, Date.now());
    const ok = simpanRiwayat(kunciUnit, next);
    setDaftar(next);
    setPesan(ok ? 'Titik revisi disimpan.' : 'Penyimpanan peramban penuh atau diblokir; titik revisi tidak tersimpan.');
  };
  return (
    <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Riwayat revisi">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm text-neutral-900">Riwayat revisi</h3>
        <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} onClick={() => setBuka(!buka)}>{buka ? 'Tutup' : 'Buka'}</button>
      </div>
      {buka && (
        <div className="space-y-2">
          <button type="button" className="rt-btn rt-btn-sm" onClick={() => simpan('Titik revisi manual')}>Simpan titik revisi sekarang</button>
          {pesan && <p className="text-xs" role="status">{pesan}</p>}
          {daftar.length === 0 ? <p className="text-xs text-neutral-600">Belum ada titik revisi untuk unit ini.</p> : (
            <ul className="space-y-1">
              {[...daftar].reverse().map((r) => (
                <li key={r.id} className="flex items-center gap-2 text-xs border border-stone-300 rounded-lg p-2 bg-white">
                  <span className="flex-1 min-w-0"><b>{r.label}</b><br />{new Date(r.waktu).toLocaleString('id-ID')} · {r.jumlah} slide</span>
                  <button type="button" className="rt-btn rt-btn-sm" onClick={() => { simpan('Sebelum memulihkan revisi'); onPulihkan(r.slides); setPesan('Revisi dipulihkan. Keadaan sebelumnya tersimpan sebagai titik revisi.'); }}>Pulihkan</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};
