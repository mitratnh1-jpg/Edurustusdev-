import React from 'react';
import { unitStatus, type UnitStatus } from './bridge';
import type { MateriState, WorkflowUnit } from './types';

interface UnitPickerProps {
  units: WorkflowUnit[];
  materi: MateriState;
  activeIndex: number;
  onSelect: (index: number) => void;
  /** Tampilkan titik status materi (dipakai Langkah 2-3). */
  showStatus?: boolean;
}

const STATUS_LABEL: Record<UnitStatus, string> = {
  terhubung: 'Materi terhubung ke RPP',
  draf: 'Form materi sudah diisi, belum terhubung',
  kosong: 'Belum ada materi',
};

const STATUS_DOT: Record<UnitStatus, string> = {
  terhubung: 'bg-[#0369A1] border-[#0369A1]',
  draf: 'bg-[#ff6a3d] border-[#ff6a3d]',
  kosong: 'bg-white border-neutral-400',
};

export const UnitPicker: React.FC<UnitPickerProps> = ({ units, materi, activeIndex, onSelect, showStatus = true }) => (
  <div role="tablist" aria-label="Pilih unit materi" className="flex flex-wrap gap-2">
    {units.map((u) => {
      const status = unitStatus(u, materi);
      const active = u.index === activeIndex;
      return (
        <button
          key={u.key + u.index}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onSelect(u.index)}
          title={`${u.judul}${showStatus ? ` — ${STATUS_LABEL[status]}` : ''}`}
          className="rt-tab max-w-full"
        >
          {showStatus && <span className={`w-2.5 h-2.5 rounded-full border shrink-0 ${STATUS_DOT[status]}`} aria-hidden />}
          <span className="text-[11px] font-mono shrink-0 opacity-70">U{u.nomor}</span>
          <span className="text-[13px] truncate max-w-[14rem]">{u.judul}</span>
          {showStatus && <span className="sr-only">{STATUS_LABEL[status]}</span>}
        </button>
      );
    })}
  </div>
);

export const UnitStatusLegend: React.FC = () => (
  <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-600">
    {(['kosong', 'draf', 'terhubung'] as UnitStatus[]).map((s) => (
      <span key={s} className="inline-flex items-center gap-1.5">
        <span className={`w-2.5 h-2.5 rounded-full border ${STATUS_DOT[s]}`} aria-hidden />
        {STATUS_LABEL[s]}
      </span>
    ))}
  </div>
);
