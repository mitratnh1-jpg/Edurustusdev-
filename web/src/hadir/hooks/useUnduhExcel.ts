import { useCallback } from 'react';
import { useToast } from '../contexts/ToastContext';
import { unduhExcel, type SheetExcel } from '../utils/unduhExcel';

export function useUnduhExcel() {
  const { showToast } = useToast();
  return useCallback(
    (nama: string, sheets: SheetExcel[]) => {
      unduhExcel(nama, sheets).then(
        () => showToast('Excel diunduh', `${nama.replace(/_/g, ' ')}.xlsx tersimpan di folder unduhan perangkat.`),
        () => showToast('Excel belum terunduh', 'Coba lagi beberapa saat lagi.')
      );
    },
    [showToast]
  );
}
