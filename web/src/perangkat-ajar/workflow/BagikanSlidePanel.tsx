import React from 'react';
import { ambilLive } from '../materi/utils/interaksiKelas';
import { bacaKonsep, type KonsepSlide } from '../materi/utils/konsepSlide';
import type { DeckOpsi, Slide } from '../materi/utils/materiHtml';
import { InteraksiKelasPanel } from './InteraksiKelasPanel';
import { KARTU_BIRU } from './slideKartu';
import { TautanMurid } from './TautanMurid';

export type CaraBagikan = KonsepSlide;

const PILIHAN: { kode: CaraBagikan; nama: string; ket: string }[] = [
  { kode: 'kelas', nama: 'Interaksi Kelas', ket: 'Murid bergabung dengan kode atau QR. Slide di perangkat murid mengikuti guru, dan jawaban langsung terlihat. Memakai jatah sesi bulanan.' },
  { kode: 'biasa', nama: 'Slide biasa', ket: 'Murid membuka tautan dan mengerjakan sendiri kapan saja. Nilainya masuk ke rekap. Tanpa jatah sesi.' },
];

interface Props {
  slides: Slide[];
  onTambah: (s: Slide) => void;
  onUbah: (next: Slide[], label: string) => void;
  opsi: DeckOpsi;
  onOpsi: (next: DeckOpsi) => void;
  judul: string;
  kunci: string;
  app?: string;
  htmlGuru?: string;
  htmlMurid: () => string;
  cara: CaraBagikan | null;
  onCara: (c: CaraBagikan) => void;
}

export const BagikanSlidePanel: React.FC<Props> = ({ slides, onTambah, onUbah, opsi, onOpsi, judul, kunci, app, htmlGuru, htmlMurid, cara, onCara }) => {
  const adaInteraktif = React.useMemo(() => ambilLive(slides).length > 0, [slides]);
  const awal = bacaKonsep(opsi.konsep);
  const aktif: CaraBagikan | null = htmlGuru ? cara : 'biasa';
  return (
    <div className="space-y-3">
      {htmlGuru && <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Bagikan slide">
        <h3 className="font-semibold text-sm text-neutral-900">Bagikan slide ke murid</h3>
        <div role="radiogroup" aria-label="Cara membagikan slide" className="grid gap-2 sm:grid-cols-2">
          {PILIHAN.map((p) => (
            <button key={p.kode} type="button" role="radio" aria-checked={aktif === p.kode} onClick={() => onCara(p.kode)} className={`text-left rounded-xl border-2 p-2.5 ${aktif === p.kode ? 'border-[#0369a1] bg-[#e0f2fe]' : 'border-stone-300 bg-white'}`}>
              <span className="block text-sm font-bold text-neutral-900">{p.nama}</span>
              <span className="block text-[11px] text-neutral-700 leading-relaxed">{p.ket}</span>
              {awal === p.kode && <span className="mt-1 inline-block rounded-full bg-[#0369a1] px-2 py-0.5 text-[11px] font-semibold text-white">Pilihan awal Anda</span>}
            </button>
          ))}
        </div>
      </section>}
      {aktif === 'kelas' && htmlGuru && <InteraksiKelasPanel slides={slides} judul={judul} htmlGuru={htmlGuru} onTambah={onTambah} onUbah={onUbah} />}
      {aktif === 'biasa' && adaInteraktif && (
        <label className="rt-card p-3 flex items-start gap-2 text-xs text-neutral-800">
          <input type="checkbox" className="mt-0.5" checked={!!opsi.lihatLive} onChange={(e) => onOpsi({ ...opsi, lihatLive: e.target.checked || undefined })} />
          <span><b>Tanpa interaksi:</b> jajak pendapat, jawaban terbuka, dan curah pendapat hanya bisa dilihat murid. Soal latihan tetap bisa dikerjakan. Bila tautan sudah dibuat, tekan Perbarui tautan murid setelah mengubah pilihan ini.</span>
        </label>
      )}
      {aktif === 'biasa' && <TautanMurid kunci={kunci} judul={judul} html={htmlMurid} app={app} rekap />}
    </div>
  );
};
