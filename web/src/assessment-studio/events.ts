import { useEffect } from 'react';
import { isApp } from '../lib/appMode';

/** Peristiwa agregat tanpa data pribadi (nama + slug alat), sama seperti alat guru lain di Rutusdev Edu. Nama harus ada di EVENT_NAMES. */
const REF = 'assessment-studio';

export function ev(name: 'tool_workflow_started' | 'tool_workflow_completed' | 'document_exported'): void {
  if (isApp()) return;
  try {
    navigator.sendBeacon('/api/public/event', new Blob([JSON.stringify({ name, ref: REF })], { type: 'application/json' }));
  } catch {
    /* abaikan */
  }
}

/** Mulai: masukan pertama pengguna. Selesai: pertama kali membuka Cetak dengan identitas dan soal terisi. Ekspor: setiap dialog cetak dibuka. */
export function useToolEvents(tab: string, siapCetak: boolean): void {
  useEffect(() => {
    let started = false;
    const onFirst = () => {
      if (started) return;
      started = true;
      ev('tool_workflow_started');
    };
    const onPrint = () => ev('document_exported');
    document.addEventListener('input', onFirst, true);
    document.addEventListener('change', onFirst, true);
    window.addEventListener('beforeprint', onPrint);
    return () => {
      document.removeEventListener('input', onFirst, true);
      document.removeEventListener('change', onFirst, true);
      window.removeEventListener('beforeprint', onPrint);
    };
  }, []);

  useEffect(() => {
    if (tab === 'cetak' && siapCetak) {
      const k = 'edu.assessmentstudio.completed';
      try {
        if (sessionStorage.getItem(k)) return;
        sessionStorage.setItem(k, '1');
      } catch {
        /* tetap kirim */
      }
      ev('tool_workflow_completed');
    }
  }, [tab, siapCetak]);
}
