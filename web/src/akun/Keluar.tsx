import { useState } from 'react';
import { FloatingSheet } from '../perangkat-ajar/workflow/FloatingSheet';

export default function Keluar({ tutup, keluar, hapus }: { tutup: () => void; keluar: () => void; hapus: () => Promise<boolean> }) {
  const [sibuk, setSibuk] = useState(false), [galat, setGalat] = useState('');
  const bersih = async () => {
    setSibuk(true); setGalat('');
    if (await hapus()) keluar();
    else { setSibuk(false); setGalat('Naskah belum bisa dihapus dari perangkat ini. Tutup tab studio lain, lalu coba lagi.'); }
  };
  return (
    <FloatingSheet open title="Keluar dari akun" onClose={sibuk ? () => undefined : tutup} footer={
      <div className="flex flex-col sm:flex-row sm:justify-end gap-2">
        <button type="button" className="rt-btn rt-btn-danger" disabled={sibuk} onClick={bersih}>{sibuk ? 'Menghapus…' : 'Keluar dan hapus naskah'}</button>
        <button type="button" className="rt-btn rt-btn-danger" disabled={sibuk} onClick={keluar}>Keluar, simpan naskah</button>
      </div>
    }>
      <div className="space-y-3 text-sm text-stone-800">
        <p>Naskah studio Anda, seperti kuis, LKPD, asesmen, dan perangkat ajar, tersimpan di perangkat ini.</p>
        <p><b>Perangkat sendiri:</b> pilih simpan. Naskah muncul lagi saat Anda masuk.</p>
        <p><b>Komputer bersama:</b> pilih hapus agar tidak dibuka orang lain. Naskah yang belum disimpan ke Cloud akan hilang dan tidak bisa dikembalikan. Data Hadir dan cadangan cloud tetap aman.</p>
        {galat && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-900">{galat}</p>}
      </div>
    </FloatingSheet>
  );
}
