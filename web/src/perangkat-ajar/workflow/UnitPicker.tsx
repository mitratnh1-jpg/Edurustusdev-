import { ringkasJudul } from '../materi/utils/soalLatihan';
import React from 'react';
import type { WorkflowUnit } from './types';

interface UnitPickerProps {
  units: WorkflowUnit[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export const UnitPicker: React.FC<UnitPickerProps> = ({ units, activeIndex, onSelect }) => (
  <div role="tablist" aria-label="Pilih unit materi" className="flex flex-wrap gap-2">
    {units.map((u) => {
      const active = u.index === activeIndex;
      return (
        <button
          key={u.key + u.index}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onSelect(u.index)}
          title={u.judul}
          className="rt-tab max-w-full"
        >
          <span className="text-[11px] font-mono shrink-0 opacity-70">U{u.nomor}</span>
          <span className="text-[13px] truncate max-w-[14rem]">{ringkasJudul(u.judul)}</span>
        </button>
      );
    })}
  </div>
);
