import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { buildMateriHtml, DECK_AWAL, type DeckOpsi, type IdentitasMateri, type UnitMateri } from '../perangkat-ajar/materi/utils/materiHtml';
import { adaJalurKirim, kirimDariQuiz } from '../perangkat-ajar/materi/utils/kirimHasil';
import type { QuizSettings } from '../perangkat-ajar/materi/types';
import { blogger } from '../perangkat-ajar/materi/utils/bloggerWrap';
import { buildMateriAppsScript, normalizeScriptUrl } from '../perangkat-ajar/materi/utils/appsScript';
import { LangkahKonsep, PilihKonsepSlide } from '../perangkat-ajar/workflow/PilihKonsepSlide';
import { bacaKonsep, type KonsepSlide } from '../perangkat-ajar/materi/utils/konsepSlide';
import { modePro } from '../perangkat-ajar/workflow/TautanMurid';
import { duaTab } from '../lib/duaTab';
import { ambilTemplateSlide, CSV_SLIDE, dataDariBaris, dataDariTeks, dataDariTemplate, hapusDataStudio, kosong, KIRIM_DATA_KOSONG, kidBaru, kunciMateri, muatDataStudio, simpanDataStudio, slideAwal, type DataKirim, type DataStudio, type JalurAwal } from './simpanan';

const SlideEditor = lazy(() => import('../perangkat-ajar/workflow/SlideEditor').then((m) => ({ default: m.SlideEditor })));
const KirimNilaiPanel = lazy(() => import('../perangkat-ajar/workflow/KirimNilaiPanel').then((m) => ({ default: m.KirimNilaiPanel })));

const Rangka: React.FC<{ tinggi: string }> = ({ tinggi }) => (
  <div role="status" aria-busy="true" aria-label="Memuat" className={`rounded-lg bg-neutral-200/80 animate-pulse ${tinggi}`}><span className="sr-only">Memuat…</span></div>
);

const unitDari = (judul: string, kunci: string): UnitMateri => ({ key: kunci, judul: judul || 'Media pembelajaran' });

const namaBerkas = (judul: string): string => (judul || 'media').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'media';

const PILIHAN: { jalur: JalurAwal; judul: string; isi: string; tombol: string }[] = [
  { jalur: 'ai', judul: 'Buat dengan prompt AI', isi: 'Ceritakan kegiatan dan cara belajar yang Anda mau, salin prompt ke AI pilihan Anda, lalu tempel jawabannya. Listening, dialog bersuara, ilustrasi bergerak, jajak pendapat, dan soal langsung tersusun.', tombol: 'Mulai dengan AI' },
  { jalur: 'tulis', judul: 'Tulis dan edit langsung', isi: 'Mulai dari slide kosong. Sisipkan bacaan, kosakata, listening, dialog, dan ilustrasi dengan satu klik, lalu ubah teksnya sendiri.', tombol: 'Mulai dari slide kosong' },
  { jalur: 'contoh', judul: 'Lihat contoh dulu', isi: 'Muat contoh lengkap (kosakata, bacaan, listening, dialog). Ubah seperlunya atau hapus slidenya.', tombol: 'Buka contoh' },
];

type PanelTpl = { ada: () => boolean; panel: (app: string, pakai: (d: Record<string, unknown>) => void, lokal?: undefined, atur?: { konsep?: KonsepSlide }) => HTMLElement & { aturKonsep?: (k?: KonsepSlide) => void } };
const tplApi = (): PanelTpl | undefined => (window as unknown as { EDU_TPL?: PanelTpl }).EDU_TPL;

const PanelTemplate: React.FC<{ pakai: (d: Record<string, unknown>) => void; konsep?: KonsepSlide }> = ({ pakai, konsep }) => {
  const ref = useRef<HTMLDivElement>(null), fn = useRef(pakai), panel = useRef<ReturnType<PanelTpl['panel']> | null>(null);
  fn.current = pakai;
  useEffect(() => {
    const api = tplApi(), el = ref.current;
    if (!api || !el) return;
    const p = api.panel('learning-media-studio', (d) => fn.current(d), undefined, { konsep });
    panel.current = p;
    el.append(p);
    return () => { p.remove(); panel.current = null; };
  }, []);
  useEffect(() => { panel.current?.aturKonsep?.(konsep); }, [konsep]);
  return <div ref={ref} />;
};

const Terkunci: React.FC<{ kurang: string[]; umumkan?: boolean }> = ({ kurang, umumkan }) => (
  <div className="rounded-xl border-2 border-dashed border-stone-300 bg-[#f4f1ec] p-3 flex items-center gap-3 text-sm text-neutral-700" data-terkunci>
    <svg viewBox="0 0 24 24" width="22" height="22" className="shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
    <p className="min-w-0 m-0" role={umumkan ? 'status' : undefined}><b>Terkunci.</b> Isi dulu {kurang.join(', ').replace(/, ([^,]*)$/, ' dan $1')} di langkah 1.</p>
  </div>
);

type Cara = JalurAwal | 'template' | 'file';

type Wsx = { readXlsx: (b: ArrayBuffer) => Promise<Record<string, unknown[][]>>; parseCsv: (t: string) => unknown[][] };
let wsx: Promise<Wsx> | null = null;
const muatWsx = (): Promise<Wsx> => (wsx ||= new Promise<Wsx>((ok, no) => {
  const w = window as unknown as { WSX?: Wsx };
  if (w.WSX) { ok(w.WSX); return; }
  const sc = document.createElement('script'); sc.src = '/tools/worksheet-studio/excel.js';
  sc.onload = () => (w.WSX ? ok(w.WSX) : no(new Error('x')));
  sc.onerror = () => { wsx = null; no(new Error('x')); };
  document.head.append(sc);
}));

export default function App() {
  const [cara, setCara] = useState<Cara>('tulis');
  const adaTpl = !!tplApi()?.ada();
  const [data, setData] = useState<DataStudio | null>(() => muatDataStudio());
  const [judul, setJudul] = useState('');
  const [konsep, setKonsep] = useState<KonsepSlide | undefined>();
  const pro = modePro();
  const pakaiKonsep = (d: DataStudio): DataStudio => (pro && konsep ? { ...d, opsi: { ...d.opsi, konsep } } : d);
  const [mapel, setMapel] = useState('');
  const [kelas, setKelas] = useState('');
  const kurang = pro ? [!judul.trim() && 'judul', !mapel.trim() && 'mata pelajaran', !kelas.trim() && 'kelas'].filter(Boolean) as string[] : [];
  const terkunci = kurang.length > 0;
  const [info, setInfo] = useState('');
  const [gagalSimpan, setGagalSimpan] = useState(false);
  const tunda = useRef<number | undefined>(undefined);

  const dataKini = useRef(data);
  dataKini.current = data;
  const simpanKini = () => {
    const d = dataKini.current;
    if (!d || duaTab()?.ditahan('media')) return;
    const ok = simpanDataStudio(d);
    setGagalSimpan(!ok);
    if (ok) duaTab()?.tersimpan('media', JSON.stringify(d));
  };
  useEffect(() => { duaTab()?.buka('media', JSON.stringify(dataKini.current), simpanKini); }, []);

  // Simpan otomatis setelah jeda singkat.
  useEffect(() => {
    if (!data) return;
    window.clearTimeout(tunda.current);
    tunda.current = window.setTimeout(simpanKini, 400);
    return () => window.clearTimeout(tunda.current);
  }, [data]);
  useEffect(() => {
    const t = ambilTemplateSlide();
    if (!t) return;
    if (muatDataStudio() && !window.confirm('Ganti media yang sedang dikerjakan dengan template ini? Unduh HTML-nya lebih dulu bila masih diperlukan.')) return;
    setData(dataDariTemplate(t));
  }, []);
  useEffect(() => { if (!info) return; const t = window.setTimeout(() => setInfo(''), 6000); return () => window.clearTimeout(t); }, [info]);

  const unit = useMemo(() => unitDari(data?.judul ?? '', kunciMateri(data)), [data?.judul, data?.kid]);
  const identitas = useMemo<IdentitasMateri>(() => ({ schoolName: '', mataPelajaran: data?.mapel ?? '', kelas: data?.kelas ?? '', fase: '' }), [data?.mapel, data?.kelas]);
  const kirim = useMemo(() => kirimDariQuiz(data?.kirim as Partial<QuizSettings> | undefined, ''), [data?.kirim]);
  const html = useMemo(() => (data ? buildMateriHtml(unit, identitas, data.slides, kirim, data.opsi, {}) : ''), [data, unit, identitas, kirim]);
  const htmlGuru = useMemo(() => (data ? buildMateriHtml(unit, identitas, data.slides, kirim, data.opsi, {}, false, true) : ''), [data, unit, identitas, kirim]);

  const ubahKirim = (patch: Partial<DataKirim>) => setData((d) => (d ? { ...d, kirim: { ...d.kirim, ...patch } } : d));
  const ubah = (patch: Partial<DataStudio>) => setData((d) => (d ? { ...d, ...patch } : d));
  const mulai = (jalur: JalurAwal) => {
    const j = judul.trim() || (jalur === 'contoh' ? 'Daily Routines' : '');
    if (!j) { setInfo('Isi dulu judul atau topik media Anda.'); return; }
    setData(pakaiKonsep({ v: 1, judul: j, mapel: mapel.trim(), kelas: kelas.trim(), slides: slideAwal(jalur), opsi: DECK_AWAL, jalur, kirim: KIRIM_DATA_KOSONG, kid: kidBaru() }));
  };
  const bacaBerkas = async (f: File) => {
    const id = { judul: judul.trim() || f.name.replace(/\.[^.]+$/, ''), mapel, kelas };
    if (f.size > 5 * 1024 * 1024) { setInfo('Berkas terlalu besar. Maksimal 5 MB.'); return; }
    try {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      let d: DataStudio | null;
      if (ext === 'xlsx') { const w = await muatWsx(); const lembar = Object.values(await w.readXlsx(await f.arrayBuffer())); d = dataDariBaris(lembar[0] || [], id); }
      else if (ext === 'csv') { const w = await muatWsx(); d = dataDariBaris(w.parseCsv(await f.text()), id); }
      else d = dataDariTeks(await f.text(), id);
      if (!d) { setInfo('Tidak ada slide yang terbaca. Pastikan kolom judul dan isi terisi, satu baris satu slide.'); return; }
      setData(pakaiKonsep(d)); setInfo(`${d.slides.length} slide terbaca dari ${f.name}.`);
    } catch { setInfo('Berkas tidak dapat dibaca. Simpan ulang sebagai .xlsx atau .csv lalu coba lagi.'); }
  };
  const mulaiBaru = () => {
    if (!window.confirm('Mulai media baru? Slide yang sekarang akan dihapus dari peramban ini. Unduh HTML-nya lebih dulu bila masih diperlukan.')) return;
    hapusDataStudio(); setData(null); setJudul(''); setMapel(''); setKelas(''); setKonsep(undefined);
  };
  const kosongkan = () => {
    if (!window.confirm('Kosongkan semua slide dan mulai dari satu slide kosong? Riwayat revisi tetap tersimpan di tab Riwayat.')) return;
    ubah({ slides: [kosong()] });
  };
  const skripGas = () => buildMateriAppsScript([{ nomor: 1, judul: data?.judul || 'Media pembelajaran', html }]);
  const salin = async (teks: string, ok: string) => {
    try { await navigator.clipboard.writeText(teks); setInfo(ok); } catch { setInfo('Gagal menyalin otomatis. Izinkan akses papan klip lalu coba lagi, atau gunakan Unduh HTML.'); }
  };
  const unduh = (nama: string, isi: string, mime = 'text/html;charset=utf-8') => {
    const url = URL.createObjectURL(new Blob([isi], { type: mime }));
    const a = document.createElement('a'); a.href = url; a.download = nama; a.click(); URL.revokeObjectURL(url);
    setInfo(`File ${nama} berhasil diunduh.`);
  };

  return (
    <div className="lms-app min-h-screen">
      <header className="eh-top no-print">
        <div className="eh-nav">
          <a className="eh-brand" href="/" aria-label="Rutusdev Edu, beranda">
            <img className="eh-logo" src="/logo-rutusdev-edu.png" width={641} height={104} alt="Rutusdev Edu" />
            <img className="eh-mark" src="/logo-mark.svg" width={28} height={28} alt="" />
          </a>
          <span className="eh-app"><h1>Learning Media Studio</h1><small>Slide materi interaktif</small></span>
          <a className="eh-tier eh-free" href="/akun/?next=%2Ftools%2Flearning-media-studio%2F" title="Versi Free mandiri. Lihat paket PRO terintegrasi" aria-label="Versi Free. Lihat paket PRO">FREE</a>
          <span className="eh-sp" aria-hidden="true" />
          <div className="eh-acts">
            <a className="eh-btn eh-free eh-hide-xs" href="/apps/learning-media-studio/">Tutorial</a>
            <a className="eh-btn eh-free eh-hide-sm" href="/apps/">Semua aplikasi</a>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-4 space-y-4">
        <p className="text-xs text-neutral-600"><span className="edu-free">Versi Free: tanpa akun, data tersimpan di peramban ini.</span><span className="edu-pro">Versi PRO: cadangan cloud lewat tombol Cloud di bilah atas ruang kerja.</span></p>
        {(info || gagalSimpan) && (
          <div role="status" className="rt-card p-2 text-xs font-semibold">
            {info}{gagalSimpan && ' Penyimpanan otomatis di peramban gagal (penuh atau diblokir). Unduh HTML agar pekerjaan tidak hilang.'}
          </div>
        )}

        {!data ? (
          <section aria-label="Mulai media baru" className="space-y-4">
            <div>
              <h2 className="text-xl font-bold">Mau membuat media apa hari ini?</h2>
              <p className="text-sm text-neutral-700">{pro ? 'Isi identitas media lebih dulu. Langkah 2 dan 3 terbuka setelah judul, mata pelajaran, dan kelas terisi.' : 'Isi identitas media, lalu pilih satu cara mengisi slide.'}</p>
            </div>
            {pro && <LangkahKonsep konsep={konsep} />}
            <h3 className="font-bold text-sm">1. Identitas</h3>
            <div className="rt-card p-3 grid gap-2 sm:grid-cols-3">
              <label className="block sm:col-span-3 space-y-1"><span className="text-xs font-semibold">{pro ? 'Judul atau topik (wajib)' : 'Judul atau topik (wajib untuk Manual dan Dibantu AI)'}</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={120} value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Introducing Yourself, Siklus Air, Prosedur K3 Bengkel" /></label>
              <label className="block sm:col-span-2 space-y-1"><span className="text-xs font-semibold">{pro ? 'Mata pelajaran (wajib)' : 'Mata pelajaran'}</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={80} value={mapel} onChange={(e) => setMapel(e.target.value)} placeholder="Contoh: Bahasa Inggris" /></label>
              <label className="block space-y-1"><span className="text-xs font-semibold">{pro ? 'Kelas (wajib)' : 'Kelas'}</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={30} value={kelas} onChange={(e) => setKelas(e.target.value)} placeholder="Contoh: VII" /></label>
            </div>
            {pro && (<>
              <h3 className="font-bold text-sm">2. Pilih konsep slide</h3>
              {terkunci ? <Terkunci kurang={kurang} umumkan /> : <div className="rt-card p-3"><PilihKonsepSlide konsep={konsep} onPilih={setKonsep} /></div>}
            </>)}
            <h3 className="font-bold text-sm">{pro ? 3 : 2}. Pilih cara mengisi</h3>
            {terkunci ? <Terkunci kurang={kurang} /> : (<>
            <div className="flex flex-wrap gap-1 rounded-xl bg-[#f4f1ec] p-1" role="tablist" aria-label="Pilih cara membuat">
              {([['tulis', 'Manual'], ...(adaTpl ? [['template', 'Template']] : []), ['file', 'Excel / File'], ['ai', 'Dibantu AI']] as [Cara, string][]).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={cara === k} className={`flex-auto min-h-[44px] rounded-lg px-3 text-sm font-bold ${cara === k ? 'bg-neutral-900 text-white' : 'text-neutral-800'}`} onClick={() => setCara(k)}>{l}</button>
              ))}
            </div>
            <div role="tabpanel" className="rt-card p-3 space-y-2">
              {cara === 'template' && adaTpl ? (<>
                <p className="text-xs text-neutral-700">Setiap topik punya dua template: <b>Interaksi Kelas</b> (teks singkat, murid menjawab langsung) dan <b>Slide biasa</b> (penjelasan lengkap, tanpa jajak pendapat). Keduanya memuat contoh nyata, bagian MOTS, dan bagian HOTS. Judul, mata pelajaran, dan kelas memakai Identitas.</p>
                <PanelTemplate konsep={konsep} pakai={(d) => setData(dataDariTemplate({ konsep: bacaKonsep(d.konsep) ?? konsep, judul: judul.trim() || String(d.judul || '').slice(0, 120), mapel: mapel.trim() || String(d.mapel || '').slice(0, 80), kelas: kelas.trim() || String(d.kelas || '').slice(0, 30), teks: String(d.teks || '').slice(0, 40000) }))} />
              </>) : cara === 'file' ? (<>
                <ol className="list-decimal pl-5 space-y-3 text-sm">
                  <li><b>Unduh template.</b> Satu baris satu slide: kolom <b>judul</b> dan <b>isi</b>. Buka di Excel atau Google Sheets, lalu simpan sebagai .xlsx atau .csv.
                    <div className="mt-1"><button type="button" className="rt-btn rt-btn-sm" onClick={() => unduh('template-slide.csv', CSV_SLIDE, 'text/csv;charset=utf-8')}>Unduh template Excel (CSV)</button></div></li>
                  <li><b>Unggah hasilnya.</b> Berkas .xlsx, .csv, atau teks .md/.txt (misalnya jawaban AI yang disimpan).
                    <label className="block mt-1"><span className="sr-only">Pilih berkas slide</span><input type="file" accept=".xlsx,.csv,.md,.markdown,.txt" className="text-sm max-w-full" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) bacaBerkas(f); }} /></label></li>
                </ol>
              </>) : PILIHAN.filter((p) => p.jalur === cara).map((p) => (
                <div key={p.jalur} className="flex flex-col gap-2">
                  <h3 className="font-bold text-sm">{p.judul}</h3>
                  <p className="text-xs text-neutral-700">{p.isi}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="rt-btn rt-btn-primary" onClick={() => mulai(p.jalur)}>{p.tombol}</button>
                    {p.jalur === 'tulis' && <button type="button" className="rt-btn" onClick={() => mulai('contoh')}>Buka contoh dulu</button>}
                  </div>
                </div>
              ))}
            </div>
            </>)}
            <p className="text-[11px] text-neutral-600">AI hanya menyusun teks. Aplikasi memeriksa jawabannya dan membuat HTML yang aman; kode dari AI tidak pernah dijalankan.</p>
          </section>
        ) : (
          <section aria-label="Ruang kerja slide" className="space-y-3">
            <div className="rt-card p-3 grid gap-2 sm:grid-cols-4">
              <label className="block sm:col-span-2 space-y-1"><span className="text-xs font-semibold">Judul media</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={120} value={data.judul} onChange={(e) => ubah({ judul: e.target.value })} /></label>
              <label className="block space-y-1"><span className="text-xs font-semibold">Mata pelajaran</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={80} value={data.mapel} onChange={(e) => ubah({ mapel: e.target.value })} /></label>
              <label className="block space-y-1"><span className="text-xs font-semibold">Kelas</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={30} value={data.kelas} onChange={(e) => ubah({ kelas: e.target.value })} /></label>
              <div className="sm:col-span-4 flex flex-wrap items-center gap-2">
                <span className="text-xs text-neutral-600">{data.slides.length} slide, tersimpan otomatis</span>
                <button type="button" className="rt-btn rt-btn-sm ml-auto" style={{ background: '#dc2626', borderColor: '#991b1b', color: '#fff' }} onClick={mulaiBaru}>Mulai media baru</button>
              </div>
              <details className="edu-free sm:col-span-4 text-xs rt-card p-2" open={adaJalurKirim(kirim)}>
                <summary className="cursor-pointer font-semibold">Kirim nilai murid: {adaJalurKirim(kirim) ? 'aktif' : 'belum diatur'} (WhatsApp, grup, email, atau Spreadsheet)</summary>
                <div className="mt-2 space-y-3 text-neutral-700">
                  <p>Isi jalur yang Anda mau. Setelah diisi, HTML yang Anda unduh atau salin ke Blogger sudah memuatnya, tanpa edit manual. Slide Kirim Hasil muncul otomatis di bagian akhir.</p>
                  <label className="block space-y-1"><span className="font-semibold">Nama guru penerima (tampil di tombol kirim)</span>
                    <input className="rt-input" style={{ fontSize: 16 }} maxLength={80} value={data.kirim.namaGuru} onChange={(e) => ubahKirim({ namaGuru: e.target.value })} placeholder="Contoh: Bu Rina" /></label>
                  <Suspense fallback={<Rangka tinggi="h-32" />}><KirimNilaiPanel q={data.kirim as unknown as QuizSettings} onChange={(patch) => ubahKirim(patch as Partial<DataKirim>)} /></Suspense>
                  <div className="edu-free space-y-2 border-t border-stone-300 pt-2">
                    <h3 className="font-semibold text-sm text-neutral-900">Otomatis ke Google Spreadsheet (Apps Script)</h3>
                    <ol className="list-decimal pl-5 space-y-1">
                      <li>Tekan <b>Salin kode</b> atau <b>Unduh Code.gs</b>.</li>
                      <li>Buka script.google.com, pilih <b>Proyek baru</b>, hapus isinya, tempel, lalu <b>Simpan</b>.</li>
                      <li>Pilih fungsi <b>siapkan</b>, tekan <b>Jalankan</b>, lalu izinkan akses. Tautan Spreadsheet muncul di log.</li>
                      <li>Pilih <b>Terapkan, Deployment baru, Aplikasi web</b>. Jalankan sebagai <b>Saya</b>, akses <b>Siapa saja</b>.</li>
                      <li>Salin URL berakhiran <b>/exec</b>, tempel di kolom di bawah.</li>
                    </ol>
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={() => salin(skripGas(), 'Kode Apps Script tersalin. Tempel di script.google.com.')}>Salin kode</button>
                      <button type="button" className="rt-btn rt-btn-sm" onClick={() => unduh('Code.gs', skripGas(), 'text/plain;charset=utf-8')}>Unduh Code.gs</button>
                    </div>
                    <label className="block space-y-1"><span className="font-semibold">Tautan aplikasi web (/exec)</span>
                      <input className="rt-input" style={{ fontSize: 16 }} type="url" inputMode="url" value={data.kirim.appScriptUrl} onChange={(e) => ubahKirim({ appScriptUrl: e.target.value })} placeholder="https://script.google.com/macros/s/…/exec" /></label>
                    {data.kirim.appScriptUrl.trim() !== '' && (
                      <p role="status" className={kirim.skrip ? 'text-emerald-800 font-semibold' : 'text-red-700 font-semibold'}>
                        {kirim.skrip ? '✓ Tautan sudah masuk ke HTML. Unduh atau salin ulang HTML setelah mengisinya.' : normalizeScriptUrl(data.kirim.appScriptUrl) ? 'Itu tautan uji (/dev). Pakai URL deployment yang berakhiran /exec.' : 'Tautan belum benar. Salin URL aplikasi web yang berakhiran /exec.'}
                      </p>
                    )}
                    {kirim.skrip && <button type="button" className="rt-btn rt-btn-sm" onClick={() => salin(kirim.skrip as string, 'Tautan halaman media (Apps Script) tersalin.')}>Salin tautan halaman Apps Script</button>}
                  </div>
                </div>
              </details>
              <p className="edu-pro sm:col-span-4 text-xs rt-card p-2"><b>Bagikan ke murid:</b> tekan <b>Bagikan</b> di editor, lalu pilih <b>Interaksi Kelas</b> (murid mengikuti guru dengan kode) atau <b>Slide biasa</b> (murid membuka tautan sendiri; nilainya masuk ke <b>Rekap hasil murid</b> di tempat yang sama).</p>
              <details className="edu-free sm:col-span-4 text-xs rt-card p-2">
                <summary className="cursor-pointer font-semibold">Bagikan: Blogger atau hosting statis (Cloudflare Pages, Vercel, GitHub Pages, Netlify)</summary>
                <div className="mt-2 space-y-2 text-neutral-700">
                  <ul className="list-disc pl-5 space-y-1">
                    <li><b>Blogger:</b> buka tab <b>Ekspor</b> di editor, salin HTML Blogger, lalu tempel di Tampilan HTML.</li>
                    <li><b>Hosting statis:</b> unduh <b>index.html</b>, letakkan di folder proyek, lalu unggah ke Cloudflare Pages, Vercel, Netlify, atau repositori GitHub Pages. Satu berkas itu sudah lengkap, tidak perlu build.</li>
                    <li>Jalur kirim nilai di atas ikut tertanam di berkas, jadi isi dahulu sebelum mengunduh.</li>
                  </ul>
                  <button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={() => unduh('index.html', html)}>Unduh index.html (untuk hosting)</button>
                </div>
              </details>
            </div>
            <Suspense fallback={<Rangka tinggi="h-96" />}>
            <SlideEditor
              slides={data.slides}
              onChange={(next) => ubah({ slides: next })}
              onReset={kosongkan}
              labelReset="Kosongkan"
              mandiri
              judulUnit={data.judul}
              opsi={data.opsi}
              onOpsi={(next: DeckOpsi) => ubah({ opsi: next })}
              logoIdentitas={false}
              htmlPratinjau={htmlGuru}
              bangunHtmlSlide={(s) => buildMateriHtml(unit, identitas, [s], kirim, data.opsi, {}, true)}
              onCopyBlogger={() => salin(blogger(html, data.judul), 'HTML untuk Blogger tersalin. Tempel di Tampilan HTML, lalu Terbitkan.')}
              onDownloadHtml={() => unduh(`media-${namaBerkas(data.judul)}.html`, html)}
              htmlBagikan={() => html}
              appBagikan="learning-media-studio"
              kunciUnit={kunciMateri(data)}
              konteksAI={[`Topik/judul media: ${data.judul}`, data.mapel && `Mata pelajaran: ${data.mapel}`, data.kelas && `Kelas: ${data.kelas}`].filter(Boolean).join('\n')}
              bukaAI={data.jalur === 'ai'}
              permintaanAwal={data.jalur === 'ai' ? `Buat slide media pembelajaran tentang "${data.judul}"${data.mapel ? ` untuk mata pelajaran ${data.mapel}` : ''}${data.kelas ? ` kelas ${data.kelas}` : ''}.` : undefined}
            />
            </Suspense>
          </section>
        )}
      </main>
    </div>
  );
}
