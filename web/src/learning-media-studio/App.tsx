import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { buildMateriHtml, DECK_AWAL, type DeckOpsi, type IdentitasMateri, type UnitMateri } from '../perangkat-ajar/materi/utils/materiHtml';
import { adaJalurKirim, kirimDariQuiz } from '../perangkat-ajar/materi/utils/kirimHasil';
import type { QuizSettings } from '../perangkat-ajar/materi/types';
import { blogger } from '../perangkat-ajar/materi/utils/bloggerWrap';
import { buildMateriAppsScript, normalizeScriptUrl } from '../perangkat-ajar/materi/utils/appsScript';
import { ambilTemplateSlide, dataDariTemplate, hapusDataStudio, kosong, KIRIM_DATA_KOSONG, KUNCI_REVISI_LMS, muatDataStudio, simpanDataStudio, slideAwal, type DataKirim, type DataStudio, type JalurAwal } from './simpanan';

const SlideEditor = lazy(() => import('../perangkat-ajar/workflow/SlideEditor').then((m) => ({ default: m.SlideEditor })));
const KirimNilaiPanel = lazy(() => import('../perangkat-ajar/workflow/KirimNilaiPanel').then((m) => ({ default: m.KirimNilaiPanel })));

const Rangka: React.FC<{ tinggi: string }> = ({ tinggi }) => (
  <div role="status" aria-busy="true" aria-label="Memuat" className={`rounded-lg bg-neutral-200/80 animate-pulse ${tinggi}`}><span className="sr-only">Memuat…</span></div>
);

const unitDari = (judul: string): UnitMateri => ({ key: KUNCI_REVISI_LMS, judul: judul || 'Media pembelajaran' });

const namaBerkas = (judul: string): string => (judul || 'media').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'media';

const PILIHAN: { jalur: JalurAwal; judul: string; isi: string; tombol: string }[] = [
  { jalur: 'ai', judul: 'Buat dengan prompt AI', isi: 'Tulis topik, salin prompt ke AI pilihan Anda, tempel jawabannya. Slide bacaan, kosakata bersuara, dialog, dan ilustrasi bergerak langsung tersusun.', tombol: 'Mulai dengan AI' },
  { jalur: 'tulis', judul: 'Tulis dan edit langsung', isi: 'Mulai dari slide kosong. Sisipkan bacaan, kosakata, listening, dialog, dan ilustrasi dengan satu klik, lalu ubah teksnya sendiri.', tombol: 'Mulai dari slide kosong' },
  { jalur: 'contoh', judul: 'Lihat contoh dulu', isi: 'Muat contoh lengkap (kosakata, bacaan, listening, dialog). Ubah seperlunya atau hapus slidenya.', tombol: 'Buka contoh' },
];

type PanelTpl = { ada: () => boolean; panel: (app: string, pakai: (d: Record<string, unknown>) => void) => HTMLElement };
const tplApi = (): PanelTpl | undefined => (window as unknown as { EDU_TPL?: PanelTpl }).EDU_TPL;

const PanelTemplate: React.FC<{ pakai: (d: Record<string, unknown>) => void }> = ({ pakai }) => {
  const ref = useRef<HTMLDivElement>(null), fn = useRef(pakai);
  fn.current = pakai;
  useEffect(() => {
    const api = tplApi(), el = ref.current;
    if (!api || !el) return;
    const p = api.panel('learning-media-studio', (d) => fn.current(d));
    el.append(p);
    return () => { p.remove(); };
  }, []);
  return <div ref={ref} />;
};

type Cara = JalurAwal | 'template';

export default function App() {
  const [cara, setCara] = useState<Cara>('ai');
  const adaTpl = !!tplApi()?.ada();
  const [data, setData] = useState<DataStudio | null>(() => muatDataStudio());
  const [judul, setJudul] = useState('');
  const [mapel, setMapel] = useState('');
  const [kelas, setKelas] = useState('');
  const [info, setInfo] = useState('');
  const [gagalSimpan, setGagalSimpan] = useState(false);
  const tunda = useRef<number | undefined>(undefined);

  // Simpan otomatis setelah jeda singkat.
  useEffect(() => {
    if (!data) return;
    window.clearTimeout(tunda.current);
    tunda.current = window.setTimeout(() => setGagalSimpan(!simpanDataStudio(data)), 400);
    return () => window.clearTimeout(tunda.current);
  }, [data]);
  useEffect(() => {
    const t = ambilTemplateSlide();
    if (!t) return;
    if (muatDataStudio() && !window.confirm('Ganti media yang sedang dikerjakan dengan template ini? Unduh HTML-nya lebih dulu bila masih diperlukan.')) return;
    setData(dataDariTemplate(t));
  }, []);
  useEffect(() => { if (!info) return; const t = window.setTimeout(() => setInfo(''), 6000); return () => window.clearTimeout(t); }, [info]);

  const unit = useMemo(() => unitDari(data?.judul ?? ''), [data?.judul]);
  const identitas = useMemo<IdentitasMateri>(() => ({ schoolName: '', mataPelajaran: data?.mapel ?? '', kelas: data?.kelas ?? '', fase: '' }), [data?.mapel, data?.kelas]);
  const kirim = useMemo(() => kirimDariQuiz(data?.kirim as Partial<QuizSettings> | undefined, ''), [data?.kirim]);
  const html = useMemo(() => (data ? buildMateriHtml(unit, identitas, data.slides, kirim, data.opsi, {}) : ''), [data, unit, identitas, kirim]);
  const htmlGuru = useMemo(() => (data ? buildMateriHtml(unit, identitas, data.slides, kirim, data.opsi, {}, false, true) : ''), [data, unit, identitas, kirim]);

  const ubahKirim = (patch: Partial<DataKirim>) => setData((d) => (d ? { ...d, kirim: { ...d.kirim, ...patch } } : d));
  const ubah = (patch: Partial<DataStudio>) => setData((d) => (d ? { ...d, ...patch } : d));
  const mulai = (jalur: JalurAwal) => {
    const j = judul.trim() || (jalur === 'contoh' ? 'Daily Routines' : '');
    if (!j) { setInfo('Isi dulu judul atau topik media Anda.'); return; }
    setData({ v: 1, judul: j, mapel: mapel.trim(), kelas: kelas.trim(), slides: slideAwal(jalur), opsi: DECK_AWAL, jalur, kirim: KIRIM_DATA_KOSONG });
  };
  const mulaiBaru = () => {
    if (!window.confirm('Mulai media baru? Slide yang sekarang akan dihapus dari peramban ini. Unduh HTML-nya lebih dulu bila masih diperlukan.')) return;
    hapusDataStudio(); setData(null); setJudul(''); setMapel(''); setKelas('');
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
    <div className="min-h-screen">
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
              <p className="text-sm text-neutral-700">Pilih satu cara membuat, lalu isi kolom singkatnya.</p>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-[#f4f1ec] p-1" role="tablist" aria-label="Pilih cara membuat">
              {([['ai', 'Dibantu AI'], ...(adaTpl ? [['template', 'Template']] : []), ['tulis', 'Tulis sendiri'], ['contoh', 'Contoh']] as [Cara, string][]).map(([k, l]) => (
                <button key={k} type="button" role="tab" aria-selected={cara === k} className={`flex-auto min-h-[44px] rounded-lg px-3 text-sm font-bold ${cara === k ? 'bg-neutral-900 text-white' : 'text-neutral-800'}`} onClick={() => setCara(k)}>{l}</button>
              ))}
            </div>
            {cara === 'template' && adaTpl ? (
              <div className="rt-card p-3 space-y-2">
                <p className="text-xs text-neutral-700">Template slide dari Pustaka sesuai Kurikulum Merdeka. Judul, mata pelajaran, dan kelas ikut terisi dari template.</p>
                <PanelTemplate pakai={(d) => setData(dataDariTemplate({ judul: String(d.judul || '').slice(0, 120), mapel: String(d.mapel || '').slice(0, 80), kelas: String(d.kelas || '').slice(0, 30), teks: String(d.teks || '').slice(0, 20000) }))} />
              </div>
            ) : <>
            <div className="rt-card p-3 grid gap-2 sm:grid-cols-3">
              <label className="block sm:col-span-3 space-y-1"><span className="text-xs font-semibold">Judul atau topik (wajib)</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={120} value={judul} onChange={(e) => setJudul(e.target.value)} placeholder="Contoh: Introducing Yourself, Siklus Air, Prosedur K3 Bengkel" /></label>
              <label className="block sm:col-span-2 space-y-1"><span className="text-xs font-semibold">Mata pelajaran</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={80} value={mapel} onChange={(e) => setMapel(e.target.value)} placeholder="Contoh: Bahasa Inggris" /></label>
              <label className="block space-y-1"><span className="text-xs font-semibold">Kelas</span>
                <input className="rt-input" style={{ fontSize: 16 }} maxLength={30} value={kelas} onChange={(e) => setKelas(e.target.value)} placeholder="Contoh: VII" /></label>
            </div>
            {PILIHAN.filter((p) => p.jalur === cara).map((p) => (
              <article key={p.jalur} role="tabpanel" className="rt-card p-3 flex flex-col gap-2">
                <h3 className="font-bold text-sm">{p.judul}</h3>
                <p className="text-xs text-neutral-700">{p.isi}</p>
                <button type="button" className="rt-btn rt-btn-primary self-start" onClick={() => mulai(p.jalur)}>{p.tombol}</button>
              </article>
            ))}
            </>}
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
              <p className="edu-pro sm:col-span-4 text-xs rt-card p-2"><b>Bagikan ke murid:</b> buka tab <b>Bagikan</b> di editor, lalu tekan <b>Buat tautan murid</b>. Tautan bisa disalin, dibagikan ke WhatsApp, dan QR langsung muncul. Nilai murid masuk ke <b>Rekap hasil murid</b> di tab yang sama.</p>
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
              kunciUnit={KUNCI_REVISI_LMS}
              konteksAI={[`Topik/judul media: ${data.judul}`, data.mapel && `Mata pelajaran: ${data.mapel}`, data.kelas && `Kelas: ${data.kelas}`].filter(Boolean).join('\n')}
              bukaAI={data.jalur === 'ai'}
              permintaanAwal={data.jalur === 'ai' ? `Buat slide media pembelajaran tentang "${data.judul}"${data.mapel ? ` untuk mata pelajaran ${data.mapel}` : ''}${data.kelas ? ` kelas ${data.kelas}` : ''}. Sertakan bacaan, kosakata atau istilah penting, ilustrasi bergerak, dan latihan singkat.` : undefined}
            />
            </Suspense>
          </section>
        )}
      </main>
    </div>
  );
}
