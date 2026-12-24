import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { X } from 'lucide-react';
import { normEmail, normGrup, normWa, urlExec } from '../../perangkat-ajar/materi/utils/kirimHasil';
import { NAMA_GENRE_2D, adaJalur, bacaKirimGuru, buatTautanMurid, rapikanKirim, simpanKirimGuru, skripGameAppsScript, type KirimGame } from '../kirimNilai';
import { resolveGenre } from '../contentAdapter';
import { buatTautanEkspedisi, JUDUL_EKSPEDISI } from '../greenway3d';
import type { IdMisi } from '../misiNusantara';
import type { GameRecord } from '../types';
import { PilihMisi } from './PilihMisi';

interface SharePanelProps {
  game: GameRecord | 'ekspedisi';
  onClose: () => void;
}

const MAKS_QR = 2300;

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
  const [misi, setMisi] = useState<IdMisi[]>([]);
  const [tautan, setTautan] = useState('');
  const [qrTampil, setQrTampil] = useState(false);
  const [qr, setQr] = useState('');
  const bawaan = game === 'ekspedisi';
  const ubah = (patch: Partial<KirimGame>) => setIsian(prev => ({ ...prev, ...patch }));

  useEffect(() => {
    simpanKirimGuru(isian);
  }, [isian]);

  useEffect(() => {
    let batal = false;
    (game === 'ekspedisi' ? buatTautanEkspedisi(kirim, undefined, misi) : game.config.nusantara ? buatTautanEkspedisi(kirim, game, misi) : buatTautanMurid(game, kirim)).then(t => { if (!batal) setTautan(t); });
    return () => { batal = true; };
  }, [game, kirim, misi]);

  useEffect(() => {
    setQr('');
    if (!qrTampil || !tautan || tautan.length > MAKS_QR) return;
    let batal = false;
    QRCode.toDataURL(tautan, { width: 960, margin: 2, errorCorrectionLevel: 'L', color: { dark: '#080b14', light: '#ffffff' } })
      .then(g => { if (!batal) setQr(g); })
      .catch(() => { if (!batal) setPesan('Kode QR gagal dibuat. Pakai tautannya.'); });
    return () => { batal = true; };
  }, [qrTampil, tautan]);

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
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">Bagikan ke murid · {bawaan || game.config.nusantara ? 'Petualangan 3D' : game.config.campaign ? 'Petualangan Dunia' : NAMA_GENRE_2D[resolveGenre(game.config, game.genre)] || 'Game'}</p>
            <h2 id="gs-share-title" className="text-lg font-extrabold text-[#080b14] leading-tight mt-0.5 break-words">{bawaan ? JUDUL_EKSPEDISI : game.title}</h2>
            <p className="text-xs text-zinc-600 mt-1">Murid membuka satu tautan dan bermain langsung di situs ini, tanpa akun dan tanpa mengunduh berkas.</p>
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
            Nama guru (tampil ke murid)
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

        {(bawaan || game.config.nusantara) && <PilihMisi dipilih={misi} onUbah={setMisi} />}

        <section className="space-y-2" aria-labelledby="gs-share-tautan">
          <h3 id="gs-share-tautan" className="text-sm font-bold">Tautan murid</h3>
          {!adaJalur(kirim) && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">Belum ada tujuan nilai. Murid tetap bisa bermain, tetapi harus memilih sendiri ke mana nilainya dikirim.</p>
          )}
          <button
            type="button"
            disabled={!tautan}
            className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-60"
            onClick={async () => setPesan((await salinTeks(tautan)) ? 'Tautan tersalin. Tempel di grup kelas.' : 'Gagal menyalin. Izinkan akses papan klip.')}
          >
            Salin tautan murid
          </button>
          <button type="button" aria-expanded={qrTampil} className="gs-btn-secondary w-full py-2.5 text-sm" onClick={() => setQrTampil(v => !v)}>
            {qrTampil ? 'Tutup kode QR' : 'Tampilkan kode QR'}
          </button>
          {qrTampil && (tautan.length > MAKS_QR
            ? <p className="text-xs text-zinc-700">Soal game ini terlalu banyak untuk satu kode QR. Bagikan tautannya saja.</p>
            : qr
              ? <img src={qr} alt="Kode QR tautan murid" width={960} height={960} className="w-full h-auto rounded-xl border border-[#e5e0da] bg-white" />
              : <div className="gs-skeleton w-full aspect-square" />)}
          {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
          <ul className="list-disc pl-4 text-[11px] text-zinc-600 space-y-0.5">
            <li>{bawaan ? 'Tujuan nilai' : 'Soal dan tujuan nilai'} ada di dalam tautan, tidak disimpan di server. Bila Anda mengubahnya, salin tautan yang baru.</li>
            <li>Nomor WhatsApp dan email Anda bisa dibaca siapa pun yang memegang tautan. Bagikan hanya ke kelas Anda.</li>
            <li>{bawaan ? 'Soal memakai kuis Nusantara bawaan game. ' : 'Kunci jawaban ada di dalam tautan. '}Nilai dihitung di perangkat murid, jadi pakai untuk latihan, bukan ujian. Untuk nilai yang diperiksa server, gunakan tautan tugas paket PRO.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
