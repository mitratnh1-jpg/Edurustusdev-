import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Lock, LockOpen, Pause, Play, Square, UserX } from 'lucide-react';
import { namaMisi } from '../misiNusantara';
import { akhiriRuangApi, aksesRuangApi, mulaiRuangApi, sambungRuang, urutkanMurid, type AksesRuang, type KeadaanRuang, type MuridRuang, type SambunganRuang } from '../ruangNusantara';

interface PapanRuangProps {
  id: string;
  judul: string;
  aksesAwal: AksesRuang | null;
  onAkhir: (pesan: string) => void;
}

const DIAM_MS = 120_000;
const STATUS = { tunggu: 'Menunggu murid', main: 'Sedang bermain', jeda: 'Dijeda' };
const menit = (ms: number) => `${Math.floor(ms / 60_000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

function statusMurid(m: MuridRuang, r: KeadaanRuang, kini: number): { teks: string; gaya: string } {
  if (!m.online) return { teks: 'Terputus', gaya: 'bg-red-50 text-red-800' };
  if (m.selesai) return { teks: 'Selesai', gaya: 'bg-emerald-50 text-emerald-900' };
  if (r.st === 'tunggu') return { teks: 'Siap', gaya: 'bg-sky-50 text-sky-950' };
  const diam = m.diam + (r.st === 'main' ? kini - m.pada : 0);
  if (diam >= DIAM_MS) return { teks: `Belum menjawab ${Math.floor(diam / 60_000)} menit`, gaya: 'bg-amber-50 text-amber-950' };
  return { teks: 'Bermain', gaya: 'bg-sky-50 text-sky-950' };
}

export function PapanRuang({ id, judul, aksesAwal, onAkhir }: PapanRuangProps) {
  const [ruang, setRuang] = useState<KeadaanRuang | null>(null);
  const [putus, setPutus] = useState(false);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [qr, setQr] = useState('');
  const [kini, setKini] = useState(Date.now());
  const [awal] = useState(aksesAwal);
  const sambungan = useRef<SambunganRuang | null>(null);
  const akhir = useRef(onAkhir);
  akhir.current = onAkhir;

  useEffect(() => {
    let hidup = true;
    const minta = () => aksesRuangApi(id);
    (awal ? Promise.resolve(awal) : minta())
      .then(a => {
        if (hidup) sambungan.current = sambungRuang(a, minta, { keadaan: setRuang, putus: setPutus, akhir: () => hidup && akhir.current('Ruang sudah berakhir.') });
      })
      .catch(e => hidup && setGalat(e instanceof Error ? e.message : 'Ruang belum bisa dibuka.'));
    return () => {
      hidup = false;
      sambungan.current?.tutup();
      sambungan.current = null;
    };
  }, [id, awal]);

  useEffect(() => {
    const t = window.setInterval(() => setKini(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const kode = ruang?.kode || awal?.kode || '';
  const tautan = kode ? `${window.location.origin}/ikut/?k=${kode}` : '';

  useEffect(() => {
    if (!tautan) return;
    QRCode.toDataURL(tautan, { width: 480, margin: 1, color: { dark: '#080b14', light: '#ffffff' } }).then(setQr).catch(() => setQr(''));
  }, [tautan]);

  const jalankan = async (fn: () => Promise<void>) => {
    if (sibuk) return;
    setSibuk(true);
    setGalat('');
    try {
      await fn();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : 'Permintaan gagal.');
    } finally {
      setSibuk(false);
    }
  };

  const mulai = () => jalankan(async () => {
    await mulaiRuangApi(id);
  });
  const akhiri = () => jalankan(async () => {
    if (!window.confirm(ruang?.st === 'tunggu' ? 'Tutup ruang ini? Kodenya tidak bisa dipakai lagi. Jatah sesi tidak berkurang.' : 'Akhiri permainan untuk semua murid? Hasilnya langsung disimpan dan permainan tidak bisa dilanjutkan.')) return;
    const r = await akhiriRuangApi(id);
    akhir.current(r.dikembalikan ? 'Ruang ditutup. Muridnya kurang dari 2, jadi jatah sesi dikembalikan.' : 'Ruang ditutup dan hasilnya tersimpan.');
  });
  const kendali = (isi: Record<string, unknown>) => {
    if (!sambungan.current?.kirim(isi)) setGalat('Sambungan ke ruang sedang terputus. Tunggu sebentar lalu coba lagi.');
  };
  const salin = (teks: string, kata: string) => {
    navigator.clipboard.writeText(teks).then(() => setPesan(kata)).catch(() => setPesan('Gagal menyalin. Salin manual.'));
  };

  if (!ruang) return <section className="gs-card p-5" aria-live="polite">{galat ? <p role="alert" className="text-sm font-semibold text-red-700">{galat}</p> : <div className="gs-skeleton h-40 w-full" />}</section>;

  const urut = urutkanMurid(ruang.murid);
  const online = urut.filter(m => m.online).length;
  const sisa = Math.max(0, ruang.sisa - (kini - ruang.pada));

  return (
    <section className="grid lg:grid-cols-3 gap-4 items-start" aria-labelledby="gs-papan-judul">
      <div className="gs-card p-4 space-y-3 min-w-0">
        <div className="min-w-0">
          <p className="text-xs font-bold text-[#0369a1]" role="status">{STATUS[ruang.st]}{putus ? ' · menyambung ulang…' : ''}</p>
          <h3 id="gs-papan-judul" className="text-base font-extrabold break-words">{judul}</h3>
          <p className="text-xs text-zinc-700 break-words">Misi: {namaMisi(ruang.misi)}. Sisa waktu ruang <span className="tabular-nums font-semibold">{menit(sisa)}</span>.</p>
        </div>
        <div className="gs-sand p-3 text-center space-y-2 min-w-0">
          <p className="text-xs text-zinc-700">Murid membuka <b className="break-all">{window.location.host}/ikut</b> dan memasukkan kode:</p>
          <p className="font-mono text-2xl sm:text-3xl font-extrabold tracking-[0.15em] text-[#080b14]">{ruang.kode}</p>
          {qr && ruang.st === 'tunggu' && <img src={qr} alt={`Kode QR ruang ${ruang.kode}`} width={480} height={480} className="w-full max-w-56 h-auto mx-auto rounded-lg border border-[#e5e0da] bg-white" />}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => salin(tautan, 'Tautan tersalin.')} className="gs-btn-secondary px-2 py-2 text-xs inline-flex items-center justify-center gap-1.5"><Copy className="w-4 h-4 shrink-0" /><span>Salin tautan</span></button>
            <a className="gs-btn-secondary px-2 py-2 text-xs inline-flex items-center justify-center text-center" href={`https://wa.me/?text=${encodeURIComponent(`${judul}\nKode: ${ruang.kode}\n${tautan}`)}`} target="_blank" rel="noopener noreferrer">Kirim ke WhatsApp</a>
          </div>
          {pesan && <p role="status" className="text-xs font-semibold text-emerald-900">{pesan}</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ruang.st === 'tunggu' && <button type="button" disabled={sibuk || !urut.length} onClick={mulai} className="gs-btn-primary col-span-2 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50"><Play className="w-4 h-4" /><span>{urut.length ? `Mulai (${urut.length} murid)` : 'Mulai'}</span></button>}
          {ruang.st === 'main' && <button type="button" onClick={() => kendali({ t: 'jeda' })} className="gs-btn-secondary py-2 text-xs inline-flex items-center justify-center gap-1.5"><Pause className="w-4 h-4" /><span>Jeda</span></button>}
          {ruang.st === 'jeda' && <button type="button" onClick={() => kendali({ t: 'lanjut' })} className="gs-btn-primary py-2 text-xs inline-flex items-center justify-center gap-1.5"><Play className="w-4 h-4" /><span>Lanjutkan</span></button>}
          <button type="button" aria-pressed={ruang.terkunci} onClick={() => kendali({ t: 'ku', v: ruang.terkunci ? 0 : 1 })} className={`gs-btn-secondary py-2 text-xs inline-flex items-center justify-center gap-1.5 ${ruang.st === 'tunggu' ? 'col-span-2' : ''}`}>{ruang.terkunci ? <LockOpen className="w-4 h-4" /> : <Lock className="w-4 h-4" />}<span>{ruang.terkunci ? 'Buka kunci' : 'Kunci ruang'}</span></button>
          <button type="button" disabled={sibuk} onClick={akhiri} className="gs-btn-danger col-span-2 py-2.5 text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50"><Square className="w-4 h-4" /><span>{ruang.st === 'tunggu' ? 'Tutup ruang' : 'Akhiri permainan'}</span></button>
        </div>
        {ruang.terkunci && <p className="text-xs text-amber-950">Ruang terkunci: murid baru tidak bisa masuk, yang sudah masuk tetap bisa menyambung lagi.</p>}
        {galat && <p role="alert" className="text-xs font-semibold text-red-700">{galat}</p>}
      </div>

      <div className="gs-card p-4 space-y-3 min-w-0 lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-extrabold">Papan murid</h3>
          <p className="text-xs text-zinc-700 tabular-nums">{online} tersambung · {urut.length} masuk · maks. {ruang.cap}</p>
        </div>
        {!urut.length ? (
          <p className="gs-sand p-6 text-center text-sm text-zinc-700">Belum ada murid. Tampilkan kode atau QR di depan kelas.</p>
        ) : (
          <ol className="space-y-2">
            {urut.map((m, i) => {
              const s = statusMurid(m, ruang, kini);
              return (
                <li key={m.u} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border border-[#e5e0da] bg-white p-2.5">
                  <span className="text-sm font-extrabold tabular-nums text-center">{i + 1}</span>
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold break-words">{m.nama}{m.kelas ? <span className="font-normal text-xs text-zinc-700"> · {m.kelas}</span> : null}</p>
                    <div className="h-2 rounded-full bg-[#e5e0da] overflow-hidden" role="img" aria-label={`${m.dijawab} dari ${ruang.soal} soal dijawab`}><div className="h-full bg-[#0369a1]" style={{ width: `${Math.min(100, Math.round((100 * m.dijawab) / Math.max(1, ruang.soal)))}%` }} /></div>
                    <p className="text-xs text-zinc-700 tabular-nums">Soal {m.dijawab}/{ruang.soal}, tepat langsung {m.tepat} · Misi {m.misi.length}/{ruang.misi.length}</p>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${s.gaya}`}>{s.teks}</span>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className="text-sm font-extrabold tabular-nums whitespace-nowrap">{m.xp} XP</span>
                    <button type="button" aria-label={`Keluarkan ${m.nama}`} title="Keluarkan murid" onClick={() => { if (window.confirm(`Keluarkan ${m.nama}? Hasilnya di ruang ini ikut dihapus dan perangkatnya tidak bisa masuk lagi.`)) kendali({ t: 'kick', u: m.u }); }} className="gs-btn-danger w-10 h-10 inline-flex items-center justify-center"><UserX className="w-4 h-4" /></button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <p className="text-xs text-zinc-700">Urutan: misi yang selesai, lalu XP, lalu waktu, lalu ketepatan. XP 100, 75, atau 50 untuk jawaban tepat di percobaan pertama, kedua, atau berikutnya.</p>
      </div>
    </section>
  );
}
