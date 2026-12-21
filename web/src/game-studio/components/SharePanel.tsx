import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { normEmail, normGrup, normWa, urlExec } from '../../perangkat-ajar/materi/utils/kirimHasil';
import { NAMA_GENRE_2D, adaJalur, bacaKirimGuru, buatHtmlMandiri, namaBerkas, rapikanKirim, simpanKirimGuru, skripGameAppsScript, type KirimGame } from '../kirimNilai';
import { resolveGenre } from '../contentAdapter';
import type { GameRecord } from '../types';

interface SharePanelProps {
  game: GameRecord;
  onClose: () => void;
}

async function salinTeks(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    return false;
  }
}

export function SharePanel({ game, onClose }: SharePanelProps) {
  const [isian, setIsian] = useState<Partial<KirimGame>>(() => bacaKirimGuru());
  const [pesan, setPesan] = useState('');
  const kirim = useMemo(() => rapikanKirim(isian), [isian]);
  const [mengunduh, setMengunduh] = useState(false);
  const ubah = (patch: Partial<KirimGame>) => setIsian(prev => ({ ...prev, ...patch }));

  useEffect(() => {
    simpanKirimGuru(isian);
  }, [isian]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const salah = 'text-[11px] font-semibold text-red-700 mt-1';
  const wa = isian.wa || '';
  const grup = isian.grup || '';
  const email = isian.email || '';
  const skrip = isian.skrip || '';

  return (
    <div className="gs-scroll-panel fixed inset-0 z-[90] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto" role="dialog" aria-modal="true" aria-labelledby="gs-share-title">
      <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] p-4 sm:p-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Unduh game untuk murid · {game.config.campaign ? 'Petualangan Dunia' : NAMA_GENRE_2D[resolveGenre(game.config, game.genre)] || 'Game'}</p>
            <h2 id="gs-share-title" className="text-lg font-extrabold text-[#080b14] leading-tight mt-0.5 break-words">{game.title}</h2>
            <p className="text-xs text-zinc-600 mt-1">Satu berkas HTML mandiri. Murid membukanya di peramban, tanpa server Rutusdev Edu dan bisa tanpa internet.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup" className="w-9 h-9 rounded-xl bg-red-600 text-white hover:bg-red-700 inline-flex items-center justify-center shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <section className="gs-card p-4 space-y-3" aria-labelledby="gs-share-kirim">
          <div>
            <h3 id="gs-share-kirim" className="text-sm font-bold">Kirim nilai murid</h3>
            <p className="text-xs text-zinc-600 mt-0.5">Isi satu atau lebih. Murid menekan tombol kirim setelah selesai bermain; yang kosong tidak tampil.</p>
          </div>
          <label className="block text-xs font-semibold text-zinc-700">
            Nama guru penerima
            <input className="gs-input mt-1" maxLength={80} value={isian.namaGuru || ''} onChange={e => ubah({ namaGuru: e.target.value })} placeholder="Contoh: Bu Rina" />
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              WhatsApp guru
              <input className="gs-input mt-1" type="tel" inputMode="tel" value={wa} onChange={e => ubah({ wa: e.target.value })} placeholder="08123456789" />
              {wa && !normWa(wa) && <span className={`block ${salah}`}>Nomor tidak valid. Contoh: 08123456789.</span>}
            </label>
            <label className="block text-xs font-semibold text-zinc-700 min-w-0">
              Email guru
              <input className="gs-input mt-1" type="email" inputMode="email" value={email} onChange={e => ubah({ email: e.target.value })} placeholder="nama@sekolah.sch.id" />
              {email && !normEmail(email) && <span className={`block ${salah}`}>Alamat email tidak valid.</span>}
            </label>
          </div>
          <label className="block text-xs font-semibold text-zinc-700">
            Tautan grup WhatsApp kelas
            <input className="gs-input mt-1" type="url" inputMode="url" value={grup} onChange={e => ubah({ grup: e.target.value })} placeholder="https://chat.whatsapp.com/..." />
            {grup && !normGrup(grup) && <span className={`block ${salah}`}>Tautan harus berbentuk https://chat.whatsapp.com/KODE.</span>}
          </label>
          <label className="block text-xs font-semibold text-zinc-700">
            URL Apps Script (Google Spreadsheet)
            <input className="gs-input mt-1" type="url" inputMode="url" value={skrip} onChange={e => ubah({ skrip: e.target.value })} placeholder="https://script.google.com/macros/s/.../exec" />
            {skrip && !urlExec(skrip) && <span className={`block ${salah}`}>Pakai URL aplikasi web yang berakhiran /exec.</span>}
          </label>
          <details className="rounded-xl border border-[#e5e0da] bg-white p-3 text-xs text-zinc-700">
            <summary className="cursor-pointer font-semibold text-[#080b14]">Cara memasang Apps Script</summary>
            <ol className="mt-2 list-decimal pl-4 space-y-1">
              <li>Salin kode, buka script.google.com, pilih Proyek baru, hapus isinya, tempel, lalu Simpan.</li>
              <li>Pilih fungsi <b>siapkan</b>, tekan Jalankan, dan izinkan akses. Tautan Spreadsheet nilai muncul di log.</li>
              <li>Terapkan, Deployment baru, jenis Aplikasi web, jalankan sebagai Saya, akses Siapa saja.</li>
              <li>Salin URL yang berakhiran /exec ke kolom di atas.</li>
            </ol>
            <button
              type="button"
              className="gs-btn-secondary mt-3 px-3 py-1.5 text-xs"
              onClick={async () => setPesan((await salinTeks(skripGameAppsScript())) ? 'Kode Apps Script tersalin.' : 'Gagal menyalin. Izinkan akses papan klip.')}
            >
              Salin kode Apps Script
            </button>
          </details>
        </section>

        <section className="space-y-2" aria-labelledby="gs-share-unduh">
          <h3 id="gs-share-unduh" className="text-sm font-bold">Berkas game</h3>
          {!adaJalur(kirim) && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Belum ada jalur kirim nilai. Murid tetap bisa bermain, tetapi nilainya tidak sampai ke Anda.</p>
          )}
          <button
            type="button"
            disabled={mengunduh}
            className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-60"
            onClick={async () => {
              setMengunduh(true);
              setPesan('');
              try {
                const html = await buatHtmlMandiri(game, kirim);
                const a = document.createElement('a');
                a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
                a.download = namaBerkas(game.title);
                a.click();
                window.setTimeout(() => URL.revokeObjectURL(a.href), 3000);
                setPesan('Berkas HTML terunduh. Kirim berkas itu ke murid.');
              } catch (err) {
                setPesan(err instanceof Error ? err.message : 'Gagal membuat berkas.');
              } finally {
                setMengunduh(false);
              }
            }}
          >
            {mengunduh ? 'Menyiapkan berkas...' : 'Unduh HTML game'}
          </button>
          {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
          <ul className="list-disc pl-4 text-[11px] text-zinc-600 space-y-0.5">
            <li>Kirim berkas lewat grup WhatsApp, Google Drive, atau LMS sekolah. Murid membukanya di Chrome, Edge, Firefox, atau Safari.</li>
            <li>Isi jalur kirim nilai di atas sebelum mengunduh; jalur itu ikut tersimpan di berkas.</li>
            <li>Kunci jawaban ada di dalam berkas dan nilai dihitung di perangkat murid. Pakai untuk latihan, bukan ujian. Untuk nilai yang diperiksa server, gunakan paket PRO.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
