import { useState } from 'react';

export default function TombolEkspor({ label = 'Unduh ekspor data', kelas = 'rt-btn rt-btn-sm rt-btn-primary', mati }: { label?: string; kelas?: string; mati?: boolean }) {
  const [kabar, setKabar] = useState(''), [sibuk, setSibuk] = useState(false), [salah, setSalah] = useState('');
  const jalan = async () => {
    setSibuk(true); setSalah(''); setKabar('Menyiapkan data');
    try {
      const gagal = await (await import('./ekspor')).exportData(setKabar);
      setKabar(gagal.length ? '' : 'Selesai. Berkas ZIP berisi data Hadir, isi cadangan, jawaban murid, dan berkas unggahan.');
      if (gagal.length) setSalah(`Berkas terunduh, tetapi ${gagal.length} bagian belum ikut: ${gagal.slice(0, 5).join(', ')}${gagal.length > 5 ? ', dan lainnya' : ''}. Ulangi ekspor.`);
    } catch (e) { setKabar(''); setSalah(e instanceof Error ? e.message : String(e)); }
    setSibuk(false);
  };
  return (
    <span className="inline-flex max-w-full flex-col items-start gap-1">
      <button type="button" className={kelas} disabled={sibuk || mati} aria-busy={sibuk} onClick={jalan}>{sibuk ? 'Menyiapkan ekspor' : label}</button>
      {kabar && <span role="status" className="text-xs text-neutral-700 break-words">{kabar}</span>}
      {salah && <span role="alert" className="text-xs text-red-800 break-words">{salah}</span>}
    </span>
  );
}
