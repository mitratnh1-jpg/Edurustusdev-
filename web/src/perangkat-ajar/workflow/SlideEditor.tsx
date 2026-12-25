import React from 'react';
import { UnggahGambarPro } from './UnggahGambarPro';
import { gambarPro } from './TautanMurid';
import { ArrowDown, ArrowUp, Check, ChevronDown, ChevronUp, Download, Eye, History, Image as ImageIcon, Layers, Link2, Lock, Maximize2, Palette, Plus, RotateCcw, Share2, ShieldCheck, Trash2, Unlock, Video } from 'lucide-react';
import { adaSesiKelas } from './InteraksiKelasPanel';
import { BagikanSlidePanel, type CaraBagikan } from './BagikanSlidePanel';
import { GAYA_TAMBAHAN, type DefinisiGaya } from '../materi/utils/gayaDeck';
import { EFEK_DECK, IKON_JUDUL_OTOMATIS, ikonJudulSlide, slideTerkunci, WARNA_BAWAAN, WARNA_KARTU, type DeckOpsi, type GayaDeck, type SampulOpsi, type Slide } from '../materi/utils/materiHtml';
import { ringkasJudul } from '../materi/utils/soalLatihan';
import { IkonPratinjau } from './IkonPratinjau';
import { PilihIkonField } from './PilihIkonField';
import { SlideSampulEditor } from './SlideSampulEditor';
import { gambarUrl, videoEmbed } from '../materi/utils/mediaLink';
import { sarankanKonsep } from '../materi/utils/rancangan';
import type { PetaKonsep } from '../materi/types';
import { FungsiSlide, SlideInspectorPanel } from './SlideInspectorPanel';
import { SlideBlokEditor } from './SlideBlokEditor';
import { modePro } from './TautanMurid';
import { bacaKonsep } from '../materi/utils/konsepSlide';
import { SlideRichEditor } from './SlideRichEditor';
import { GulirPanah } from './GulirPanah';
import { KARTU_BIRU } from './slideKartu';
import { SlideHalamanPratinjau, SlidePratinjauPanel } from './SlidePratinjauPanel';
import { ImporSlideAIPanel } from './ImporSlideAIPanel';
import type { ModeSoal } from '../materi/utils/soalAI';
import { PenyisipKaya } from './SlideKayaTools';
import { EditorIlustrasiKaya } from './EditorIlustrasiKaya';
import { SlideRevisiPanel } from './SlideRevisiPanel';
import { FloatingSheet } from './FloatingSheet';
import { NAMA_PRESET, PRESET_DECK } from '../materi/utils/slideStyles';
import { susunInstruksional } from '../materi/utils/komposisiOtomatis';
import { muatRiwayat, simpanRiwayat, tambahRevisi } from '../materi/utils/slideRiwayat';

interface SlideEditorProps {
  slides: Slide[];
  onChange: (next: Slide[]) => void;
  onReset: () => void;
  opsi: DeckOpsi;
  onOpsi: (next: DeckOpsi) => void;
  /** True bila Identitas sekolah sudah memiliki logo (kolom logo di sini tidak perlu). */
  logoIdentitas: boolean;
  /** Peta konsep unit ini. Bila ada konsep, tiap slide dapat dikaitkan ke satu konsep. */
  peta?: PetaKonsep;
  /** HTML hasil render unit aktif (sama dengan ekspor) untuk pratinjau desktop/ponsel. */
  htmlPratinjau?: string;
  /** Membangun HTML satu halaman untuk pratinjau di lembar edit slide (hanya slide yang diedit). */
  bangunHtmlSlide?: (slide: Slide) => string;
  /** Aksi ekspor ditempatkan di dalam editor agar alur utama tetap sederhana. */
  onCopyBlogger?: () => void;
  onDownloadHtml?: () => void;
  htmlBagikan?: () => string;
  kunciBagikan?: string;
  appBagikan?: string;
  /** Ringkasan unit (judul, mapel, kelas, tujuan) yang ikut ke perintah AI pada panel "Buat slide dengan AI". */
  konteksAI?: string;
  /** Kunci unit untuk riwayat revisi lintas sesi. */
  kunciUnit?: string;
  judulUnit?: string;
  /** Panel "Buat slide dengan AI" langsung terbuka dan kolom konteksnya terisi (Learning Media Studio). */
  bukaAI?: boolean;
  permintaanAwal?: string;
  onSimpanSoalRpp?: (baris: string[], mode: ModeSoal) => void;
  mandiri?: boolean;
  labelReset?: string;
}

const GAYA: { kode: GayaDeck; nama: string; ket: string; kelas: string; contoh?: DefinisiGaya }[] = [
  { kode: 'saat-ini', nama: 'Saat ini', ket: 'Ceria, garis tebal, warna cerah', kelas: 'bg-[#FEF08A] rounded-xl' },
  { kode: 'minimalis', nama: 'Modern minimalis', ket: 'Bersih, garis tipis, pastel', kelas: 'bg-stone-100 rounded-md' },
  { kode: 'persegi', nama: 'Persegi modern', ket: 'Siku, datar, ala WordPress', kelas: 'bg-white border-l-4 border-[#3858e9]' },
  { kode: 'rutusdev-edu', nama: 'Rutusdev Edu', ket: 'Gaya situs edu.rutusdev.com: navy, biru, kuning, pastel', kelas: 'bg-[#C5DDFB] rounded-2xl border-b-4 border-b-[#FFC400]' },
  { kode: 'rutusdev', nama: 'Rutusdev', ket: 'Gaya Lesson Planner: krem, obsidian, biru langit', kelas: 'bg-[#fcfbfa] rounded-sm border-t-4 border-t-[#080B14]' },
  ...GAYA_TAMBAHAN.map((g) => ({ kode: g.kode, nama: g.nama, ket: g.ket, kelas: 'grid place-items-center relative overflow-hidden rounded-md', contoh: g })),
];

const inputKelas = 'rt-input';

type PanelKode = 'gaya' | 'pratinjau' | 'susun' | 'konsep' | 'periksa' | 'riwayat' | 'ekspor';
const navTombol = 'h-9 px-3 shrink-0 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';
const navMati = `${navTombol} bg-white/15 text-white hover:bg-white/25`;
const navAktif = `${navTombol} bg-white text-[#0369A1]`;
const navAksi = `${navTombol} bg-[#38BDF8] text-[#082f49] hover:bg-[#7dd3fc]`;
const navGaris = <span className="w-px h-6 bg-white/30 shrink-0 mx-0.5" aria-hidden />;

const lum = (hex: string): number => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const kontras = (a: string, b: string): number => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const icon = 'w-9 h-9 flex items-center justify-center rounded-lg border border-[#d3cdc5] bg-white text-[#0369a1] hover:bg-[#e0f2fe] disabled:opacity-35 disabled:hover:bg-white';

/** Penyunting slide manual: gaya deck, logo, warna kartu, gambar, video, judul/isi, urutan, hapus, tambah. */
export const SlideEditor: React.FC<SlideEditorProps> = ({ slides, onChange, onReset, opsi, onOpsi, logoIdentitas, peta, htmlPratinjau, bangunHtmlSlide, onCopyBlogger, onDownloadHtml, htmlBagikan, kunciBagikan, appBagikan, kunciUnit, konteksAI, judulUnit, bukaAI, permintaanAwal, onSimpanSoalRpp, mandiri, labelReset }) => {
  const [editingIndex, setEditingIndex] = React.useState<number | null>(null);
  const pro = !!htmlBagikan && modePro();
  const [terbuka, setTerbuka] = React.useState<string | null>(null);
  const alihKartu = (id: string) => setTerbuka((t) => (t === id ? null : id));
  const sampulAktif: SampulOpsi = (kunciUnit && opsi.sampulUnit?.[kunciUnit]) || {};
  const ubahSampul = (next: SampulOpsi | undefined) => {
    if (!kunciUnit) return;
    const peta = { ...(opsi.sampulUnit || {}) };
    if (next) peta[kunciUnit] = next;
    else delete peta[kunciUnit];
    onOpsi({ ...opsi, sampulUnit: Object.keys(peta).length ? peta : undefined });
  };
  const [panel, setPanel] = React.useState<PanelKode | null>(bukaAI ? 'susun' : null);
  const bukaPanel = (k: PanelKode) => setPanel((p) => (p === k ? null : k));
  const [caraBagikan, setCaraBagikan] = React.useState<CaraBagikan | null>(null);
  const bukaEkspor = () => {
    if (adaSesiKelas()) setCaraBagikan('kelas');
    bukaPanel('ekspor');
  };
  const [revKey, setRevKey] = React.useState(0);
  const simpanTitik = (label: string) => {
    if (!kunciUnit) return;
    simpanRiwayat(kunciUnit, tambahRevisi(muatRiwayat(kunciUnit), slides, label, Date.now()));
    setRevKey((k) => k + 1);
  };
  const [infoSusun, setInfoSusun] = React.useState('');
  const susun = () => {
    const h = susunInstruksional(slides, peta);
    if (!h.diubah) return setInfoSusun('Semua slide materi sudah punya fungsi instruksional.');
    simpanTitik('Sebelum susun instruksional');
    onChange(h.slides);
    const rinci = Object.entries(h.jenis).map(([k, n]) => `${n} ${k}`).join(', ');
    setInfoSusun(`${h.diubah} slide diberi fungsi dan layout, ${h.pesan} pesan utama diturunkan dari tulisanmu, ${h.visual} diagram dibuat${rinci ? ` (${rinci})` : ''}. Diagram hanya dibuat dari struktur yang kamu tulis; periksa hasilnya. Versi sebelumnya ada di Riwayat revisi.`);
  };
  const set = (i: number, patch: Partial<Slide>) => onChange(slides.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const logo = gambarUrl(opsi.logo);
  const konsep = peta?.konsep ?? [];
  const adaKonsep = konsep.length > 0;
  const idKonsep = new Set(konsep.map((k) => k.id));
  const idsSlide = (s: Slide) => Array.from(new Set([...(s.conceptIds || []), ...(s.conceptId ? [s.conceptId] : [])])).filter((id) => idKonsep.has(id));
  const belumTerkait = slides.filter((s) => idsSlide(s).length === 0).length;
  const sarankanSemua = () => {
    if (!peta) return;
    onChange(slides.map((s) => (idsSlide(s).length ? s : { ...s, conceptId: sarankanKonsep(s, peta) ?? s.conceptId })));
  };

  return (
    <div className="space-y-3">
      <nav aria-label="Alat slide" className="rounded-xl bg-[#0369A1] p-1.5 shadow-md">
        <GulirPanah varian="biru" label="alat slide" role="toolbar" ariaLabel="Alat slide" className="flex items-center gap-1.5">
          <button type="button" className={panel === 'gaya' ? navAktif : navMati} aria-pressed={panel === 'gaya'} onClick={() => bukaPanel('gaya')}><Palette className="w-4 h-4" aria-hidden />Gaya</button>
          {htmlPratinjau && <button type="button" className={panel === 'pratinjau' ? navAktif : navMati} aria-pressed={panel === 'pratinjau'} onClick={() => bukaPanel('pratinjau')}><Eye className="w-4 h-4" aria-hidden />Pratinjau</button>}
          {navGaris}
          <button type="button" className={panel === 'susun' ? navAktif : navMati} aria-pressed={panel === 'susun'} onClick={() => bukaPanel('susun')}><Layers className="w-4 h-4" aria-hidden />Susun Slide</button>
          {adaKonsep && <button type="button" className={panel === 'konsep' ? navAktif : navMati} aria-pressed={panel === 'konsep'} onClick={() => bukaPanel('konsep')}><Link2 className="w-4 h-4" aria-hidden />Konsep{belumTerkait > 0 ? ` (${belumTerkait})` : ''}</button>}
          {navGaris}
          <button type="button" className={panel === 'periksa' ? navAktif : navMati} aria-pressed={panel === 'periksa'} onClick={() => bukaPanel('periksa')}><ShieldCheck className="w-4 h-4" aria-hidden />Periksa</button>
          {kunciUnit && <button type="button" className={panel === 'riwayat' ? navAktif : navMati} aria-pressed={panel === 'riwayat'} onClick={() => bukaPanel('riwayat')}><History className="w-4 h-4" aria-hidden />Riwayat</button>}
          {(onCopyBlogger || onDownloadHtml) && <button type="button" className={panel === 'ekspor' ? navAktif : navMati} aria-pressed={panel === 'ekspor'} onClick={bukaEkspor}>{pro ? <Share2 className="w-4 h-4" aria-hidden /> : <Download className="w-4 h-4" aria-hidden />}{pro ? 'Bagikan' : 'Ekspor'}</button>}
          {navGaris}
          <button type="button" className={`${navMati} !text-[#fecaca] ring-1 ring-[#fca5a5]/60`} onClick={onReset}><RotateCcw className="w-4 h-4" aria-hidden />{labelReset || 'Otomatis'}</button>
        </GulirPanah>
      </nav>
      <div role="toolbar" aria-label="Tambah slide" className="rounded-xl bg-[#0369A1]/15 border border-[#38BDF8]/60 p-1.5 flex items-center gap-2">
        <button type="button" className={navAksi} onClick={() => onChange([...slides, { id: `n${Date.now().toString(36)}`, judul: 'Slide baru', isi: '' }])}><Plus className="w-4 h-4" aria-hidden />Tambah slide</button>
        <span className="text-[11px] text-neutral-700">{slides.length} slide</span>
      </div>
      {infoSusun && <p role="status" className="text-[11px] text-neutral-700">{infoSusun}</p>}

      {panel === 'pratinjau' && htmlPratinjau && <SlidePratinjauPanel html={htmlPratinjau} awalBuka slides={slides} onSlides={onChange} kunciRefleksi={opsi.kunciRefleksi !== false} onKunciRefleksi={(v) => onOpsi({ ...opsi, kunciRefleksi: v ? undefined : false })} />}

      {panel === 'ekspor' && pro && htmlBagikan && <BagikanSlidePanel slides={slides} onTambah={(x) => onChange([...slides, x])} onUbah={(next, label) => { simpanTitik(label); onChange(next); }} opsi={opsi} onOpsi={onOpsi} judul={judulUnit || 'Materi'} kunci={kunciBagikan || kunciUnit || 'materi'} app={appBagikan} htmlGuru={htmlPratinjau} htmlMurid={htmlBagikan} cara={caraBagikan} onCara={setCaraBagikan} />}

      {panel === 'ekspor' && !pro && (onCopyBlogger || onDownloadHtml) && (
        <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Ekspor HTML materi">
          <div>
            <h3 className="font-semibold text-sm text-neutral-900">Gunakan atau bagikan HTML materi</h3>
            <p className="text-[11px] text-neutral-600 leading-relaxed">
              Salin otomatis ke Blogger untuk langsung ditempel sebagai halaman HTML, atau unduh file HTML. Untuk penggunaan offline, HTML tetap dapat dibuka, tetapi gambar dan video dari internet tidak akan muncul tanpa koneksi. File HTML juga dapat digunakan untuk deployment statis di Vercel, Cloudflare Pages, atau Blogger.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onCopyBlogger && <button type="button" className="rt-btn rt-btn-primary whitespace-normal text-left" onClick={onCopyBlogger}>Salin otomatis ke Blogger</button>}
            {onDownloadHtml && <button type="button" className="rt-btn whitespace-normal text-left" onClick={onDownloadHtml}>Unduh HTML</button>}
          </div>
        </section>
      )}

      {/* Gaya tampilan: berlaku untuk semua unit */}
      {panel === 'gaya' && (
      <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Gaya tampilan">
        <h3 className="font-semibold text-sm text-neutral-900">Gaya tampilan</h3>
        <div role="radiogroup" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {GAYA.map((g) => {
            const aktif = opsi.gaya === g.kode;
            return (
              <button
                key={g.kode}
                type="button"
                role="radio"
                aria-checked={aktif}
                onClick={() => onOpsi({ ...opsi, gaya: g.kode })}
                className={`text-left p-3 border-2 border-stone-900 min-h-14 flex items-center gap-3 ${aktif ? 'bg-[#FEF08A]' : 'bg-white hover:bg-stone-50'} rounded-lg`}
              >
                <span className={`w-9 h-9 shrink-0 border-2 border-stone-900 ${g.kelas}`} style={g.contoh && { background: g.contoh.bg, color: g.contoh.huruf }} aria-hidden>
                  {g.contoh && <><b className="text-xs leading-none pb-1.5">Aa</b><i className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: g.contoh.aksen }} /></>}
                </span>
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-sm">{g.nama}</span>
                  <span className="block text-[11px] text-neutral-600">{g.ket}</span>
                </span>
                {aktif && <Check className="w-4 h-4 shrink-0" aria-hidden />}
              </button>
            );
          })}
        </div>
        <div role="radiogroup" aria-label="Preset desain" className="space-y-1">
          <span className="text-xs font-semibold">Preset desain (opsional, hanya mengubah warna, huruf, dan bentuk)</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button type="button" role="radio" aria-checked={!opsi.preset} onClick={() => onOpsi({ ...opsi, preset: undefined })}
              className={`text-left p-2 border-2 border-stone-900 rounded-lg ${!opsi.preset ? 'bg-[#FEF08A]' : 'bg-white hover:bg-stone-50'}`}>
              <span className="block font-semibold text-xs">Tanpa preset</span><span className="block text-[11px] text-neutral-600">Hanya gaya tampilan di atas.</span>
            </button>
            {PRESET_DECK.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={opsi.preset === k} onClick={() => onOpsi({ ...opsi, preset: k })}
                className={`text-left p-2 border-2 border-stone-900 rounded-lg ${opsi.preset === k ? 'bg-[#FEF08A]' : 'bg-white hover:bg-stone-50'}`}>
                <span className="block font-semibold text-xs">{NAMA_PRESET[k].nama}</span><span className="block text-[11px] text-neutral-600">{NAMA_PRESET[k].ket}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-neutral-600">Preset tidak mengubah tujuan, isi, urutan pembelajaran, atau makna diagram. Warna latar/huruf manual tetap menang.</p>
        </div>
        {/* Warna manual dan efek slide */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {([
            ['bg', 'Warna latar', WARNA_BAWAAN[opsi.gaya].bg],
            ['huruf', 'Warna huruf', WARNA_BAWAAN[opsi.gaya].huruf],
          ] as const).map(([kunci, nama, awal]) => (
            <div key={kunci} className="flex items-center gap-2">
              <input
                type="color"
                aria-label={nama}
                className="w-12 h-10 p-0 border-2 border-stone-900 bg-white cursor-pointer"
                value={opsi[kunci] || awal}
                onChange={(e) => onOpsi({ ...opsi, [kunci]: e.target.value })}
              />
              <span className="flex-1 min-w-0">
                <span className="block text-xs font-semibold">{nama}</span>
                <span className="block text-[11px] font-mono text-neutral-600">{opsi[kunci] || `${awal} (bawaan)`}</span>
              </span>
              {opsi[kunci] && (
                <button type="button" className="rt-btn rt-btn-sm" onClick={() => onOpsi({ ...opsi, [kunci]: undefined })}>
                  Bawaan
                </button>
              )}
            </div>
          ))}
        </div>
        {kontras(opsi.bg || WARNA_BAWAAN[opsi.gaya].bg, opsi.huruf || WARNA_BAWAAN[opsi.gaya].huruf) < 4.5 && (
          <p className="text-[11px] font-bold text-red-700">Kontras huruf dan latar rendah, teks bisa sulit dibaca.</p>
        )}
        <p className="text-[11px] text-neutral-600">Warna huruf juga dipakai di dalam kartu. Pilih warna kartu yang kontras (mis. putih untuk huruf gelap).</p>
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Efek slide">
          <span className="text-xs font-semibold mr-1">Efek slide</span>
          {EFEK_DECK.map((e) => {
            const aktif = (opsi.efek || 'geser') === e.kode;
            return (
              <button
                key={e.kode}
                type="button"
                role="radio"
                aria-checked={aktif}
                onClick={() => onOpsi({ ...opsi, efek: e.kode })}
                className={`h-9 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold ${aktif ? 'bg-[#FEF08A]' : 'bg-white'}`}
              >
                {e.nama}
              </button>
            );
          })}
        </div>
        <label className="flex items-start gap-2 text-xs text-stone-900">
          <input type="checkbox" className="mt-0.5" checked={!opsi.tanpaIkonOtomatis} onChange={(e) => onOpsi({ ...opsi, tanpaIkonOtomatis: e.target.checked ? undefined : true })} />
          <span>Ikon otomatis di judul slide (ikon yang dipilih per slide tetap tampil)</span>
        </label>
        {logoIdentitas ? (
          <p className="text-[11px] text-neutral-600">Logo sekolah diambil dari Identitas, tidak perlu diisi lagi.</p>
        ) : (
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Logo di sampul (opsional)</span>
            {gambarPro() ? <UnggahGambarPro label="Unggah logo sampul" value={opsi.logo || ''} alt="Logo" onChange={(u) => onOpsi({ ...opsi, logo: u })} /> : <>
            <input
              className={inputKelas}
              style={{ fontSize: 16 }}
              inputMode="url"
              placeholder="Tautan Google Drive atau alamat gambar"
              value={opsi.logo || ''}
              onChange={(e) => onOpsi({ ...opsi, logo: e.target.value })}
            />
            {logo.peringatan && <span className="block text-[11px] font-bold text-red-700">{logo.peringatan}</span>}
            <span className="block text-[11px] text-neutral-600">{mandiri ? 'Tautan gambar atau Google Drive yang dibagikan ke siapa saja. Logo tampil di slide sampul.' : 'Atau isi di Identitas sekolah agar ikut tampil di RPP.'}</span>
            </>}
          </label>
        )}
      </section>
      )}

      {panel === 'konsep' && adaKonsep && (
        <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Keterkaitan slide dan peta konsep">
          <h3 className="font-semibold text-sm text-neutral-900">Keterkaitan dengan peta konsep</h3>
          <p className="text-xs text-neutral-700">
            {belumTerkait === 0
              ? 'Semua slide sudah terkait konsep. Urutan slide boleh diubah, kaitan konsep tetap terjaga.'
              : `${belumTerkait} dari ${slides.length} slide belum terkait konsep. Hubungkan, revisi, atau hapus slide yang tidak melayani tujuan.`}
          </p>
          {belumTerkait > 0 && (
            <button type="button" className="rt-btn rt-btn-sm" onClick={sarankanSemua}>
              Sarankan konsep otomatis
            </button>
          )}
        </section>
      )}

      {panel === 'susun' && (
        <div className="space-y-3">
          <section style={KARTU_BIRU} className="rt-card p-3 space-y-2" aria-label="Susun fungsi instruksional">
            <h3 className="font-semibold text-sm text-neutral-900">Susun slide</h3>
            <p className="text-[11px] text-neutral-700 leading-relaxed">Satu tempat untuk menyusun slide: rapikan fungsi instruksional tiap slide secara otomatis, atau tempel hasil AI di bawah untuk membuat dan merevisi slide.</p>
            <button type="button" className="rt-btn rt-btn-primary" onClick={susun}>Susun fungsi instruksional</button>
          </section>
          <ImporSlideAIPanel slides={slides} peta={peta} onChange={onChange} sebelumTerapkan={simpanTitik} konteksUnit={konteksAI} bukaAwal={bukaAI} permintaanAwal={permintaanAwal} onSimpanSoalRpp={onSimpanSoalRpp} konsep={bacaKonsep(opsi.konsep)} onKonsep={pro ? (k) => onOpsi({ ...opsi, konsep: k }) : undefined} />
        </div>
      )}
      {panel === 'periksa' && <SlideInspectorPanel slides={slides} onChange={onChange} peta={peta} />}
      {panel === 'riwayat' && kunciUnit && <SlideRevisiPanel kunciUnit={kunciUnit} slides={slides} onPulihkan={onChange} daftarKey={revKey} />}

      <p className="text-xs text-neutral-700 leading-relaxed">
        Buat slide yang langsung dibaca atau dikerjakan murid: pilih paragraf untuk bacaan, langkah hanya untuk prosedur, dan poin hanya untuk daftar. Blok konten mengatur bacaan, vocabulary, listening, pertanyaan, dan ilustrasi ikon; tombol Dengar memakai suara di perangkat murid. Isi blok di bawah agar perubahan tampil sama pada pratinjau dan HTML. Slide 1 (sampul) bisa diedit lewat kartu Sampul. Tekan tombol Edit pada kartu untuk membuka dan mengubahnya.
      </p>

      {kunciUnit && (
        <div style={KARTU_BIRU} className="rt-card p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] font-black w-6 text-center shrink-0">1</span>
            <IkonPratinjau nilai={sampulAktif.ikon === undefined ? '\u{1F393}' : sampulAktif.ikon} ukuran={24} />
            <div className="flex-1 min-w-[9rem]">
              <p className="text-sm font-semibold text-neutral-900 break-words">Sampul: {sampulAktif.judul?.trim() || ringkasJudul(judulUnit || '') || (mandiri ? 'Judul media' : 'Judul unit')}</p>
              <p className="text-[11px] text-neutral-700">{Object.keys(sampulAktif).length ? 'Sudah disesuaikan' : 'Otomatis dari judul'}</p>
            </div>
            <button type="button" className="rt-btn rt-btn-sm shrink-0 ml-auto" aria-expanded={terbuka === 'sampul'} aria-controls="kartu-sampul" onClick={() => alihKartu('sampul')}>
              {terbuka === 'sampul' ? <ChevronUp className="w-3.5 h-3.5" aria-hidden /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden />}
              {terbuka === 'sampul' ? 'Tutup' : 'Edit'}
            </button>
          </div>
          {terbuka === 'sampul' && (
            <div id="kartu-sampul" className="mt-3 pt-3 border-t border-stone-400/60">
              <SlideSampulEditor sampul={sampulAktif} judulOtomatis={ringkasJudul(judulUnit || '')} adaLogo={logoIdentitas || !!logo.url} htmlPratinjau={htmlPratinjau} onUbah={ubahSampul} />
            </div>
          )}
        </div>
      )}

      {slides.map((s, i) => {
        const g = gambarUrl(s.gambar);
        const v = videoEmbed(s.video);
        const buka = terbuka === s.id;
        const ikonKode = ikonJudulSlide(s, i, opsi);
        const ringkas = [
          s.kind === 'soal' ? 'Soal latihan' : '',
          s.content?.length ? `${s.content.length} blok` : '',
          s.visualIntent && s.visualIntent.type !== 'none' ? 'Ada ilustrasi' : '',
          s.gambar ? 'Ada gambar' : '',
          s.video ? 'Ada video' : '',
        ].filter(Boolean).join(' · ') || 'Teks';
        return (
          <div key={s.id} style={KARTU_BIRU} className="rt-card p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-black w-6 text-center shrink-0">{i + 2}</span>
              {ikonKode && <IkonPratinjau nilai={ikonKode} ukuran={24} />}
              <div className="flex-1 min-w-[9rem]">
                <p className="text-sm font-semibold text-neutral-900 break-words">{s.judul || 'Slide tanpa judul'}</p>
                <p className="text-[11px] text-neutral-700">{ringkas}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                {s.kind === 'soal' && (
                  <button type="button" className={icon} aria-pressed={!slideTerkunci(s)} title={slideTerkunci(s) ? 'Bergembok untuk murid. Ketuk untuk membuka gembok.' : 'Gembok dibuka guru. Ketuk untuk menggembok lagi.'}
                    aria-label={slideTerkunci(s) ? `Buka gembok slide ${i + 2}` : `Gembok kembali slide ${i + 2}`} onClick={() => set(i, { kunci: slideTerkunci(s) ? false : undefined })}>
                    {slideTerkunci(s) ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4 text-amber-700" />}
                  </button>
                )}
                <button type="button" className={icon} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan slide ${i + 2}`}><ArrowUp className="w-4 h-4" /></button>
                <button type="button" className={icon} onClick={() => move(i, 1)} disabled={i === slides.length - 1} aria-label={`Turunkan slide ${i + 2}`}><ArrowDown className="w-4 h-4" /></button>
                <button type="button" className="rt-btn rt-btn-sm" aria-expanded={buka} aria-controls={`kartu-slide-${i}`} onClick={() => alihKartu(s.id)}>
                  {buka ? <ChevronUp className="w-3.5 h-3.5" aria-hidden /> : <ChevronDown className="w-3.5 h-3.5" aria-hidden />}
                  {buka ? 'Tutup' : 'Edit'}
                </button>
              </div>
            </div>
            {buka && (
              <div id={`kartu-slide-${i}`} className="mt-3 pt-3 border-t border-stone-400/60 space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-stone-900">Judul slide</span>
                  <input className={`${inputKelas} w-full`} value={s.judul} onChange={(e) => set(i, { judul: e.target.value })} aria-label={`Judul slide ${i + 2}`} />
                </label>
                <PilihIkonField label="Ikon judul" nilai={s.ikonJudul} otomatis={opsi.tanpaIkonOtomatis ? '' : IKON_JUDUL_OTOMATIS[i % IKON_JUDUL_OTOMATIS.length]} onUbah={(v) => set(i, { ikonJudul: v })} />
            {adaKonsep && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold">Konsep terkait</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-lg border border-stone-300 p-2 bg-white">
                  {konsep.map((k) => {
                    const checked = idsSlide(s).includes(k.id);
                    return <label key={k.id} className="flex items-start gap-2 text-xs py-1">
                      <input type="checkbox" checked={checked} onChange={(e) => {
                        const next = e.target.checked ? [...idsSlide(s), k.id] : idsSlide(s).filter((id) => id !== k.id);
                        set(i, { conceptIds: next, conceptId: next[0] });
                      }} />
                      <span>{k.judul || '(konsep tanpa judul)'}</span>
                    </label>;
                  })}
                </div>
                {idsSlide(s).length === 0 && <span className="block text-[11px] font-bold text-amber-800">Slide ini belum terkait konsep apa pun.</span>}
              </label>
            )}

            <FungsiSlide slide={s} nomor={i + 2} peta={peta} onPatch={(patch) => set(i, patch)} />
            {s.rich !== undefined ? (
              <p className="text-[11px] text-neutral-700 rounded-lg border border-stone-300 bg-white p-2">Isi slide ini memakai editor tulisan. Buka "Edit teks lebar" untuk mengubah teks, foto, dan video.</p>
            ) : (
              <SlideBlokEditor slide={s} nomor={i + 2} onPatch={(patch) => set(i, patch)} />
            )}

            {s.kind === 'soal' && (
              <p className="text-[11px] text-neutral-600">
                Satu baris = satu soal. Pilihan ganda: <code>Soal | A. opsi | B. opsi | Kunci: B</code> (kompleks: <code>Kunci: A, C</code>). Benar/salah: <code>Pernyataan | Kunci: Benar</code>. Menjodohkan: <code>Instruksi | kiri = kanan | kiri = kanan</code>. Isian: <code>Soal | Isian: jawaban</code>. Uraian: <code>Soal =&gt; pedoman</code>. Soal listening: tambahkan <code>| Audio: kalimat yang dibacakan</code> di akhir baris.
              </p>
            )}
            {s.rich === undefined && !s.content?.length && s.kind !== 'soal' && (
              <PenyisipKaya nomor={i + 2} onSisip={(b) => set(i, { isi: s.isi.trim() ? `${s.isi.replace(/\s+$/, '')}\n${b.join('\n')}` : b.join('\n') })} />
            )}
            {s.rich === undefined && !s.content?.length && <textarea
              className={inputKelas}
              style={{ fontSize: 16 }}
              rows={Math.min(8, Math.max(3, s.isi.split('\n').length + 1))}
              value={s.isi}
              onChange={(e) => set(i, { isi: e.target.value })}
              aria-label={`Isi slide ${i + 2}`}
            />}
            {s.rich === undefined && !s.content?.length && s.kind !== 'soal' && <EditorIlustrasiKaya isi={s.isi} nomor={i + 2} onUbah={(isi) => set(i, { isi })} />}

            {/* Warna kartu */}
            <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={`Warna kartu slide ${i + 2}`}>
              <span className="text-xs font-semibold mr-1">Warna kartu</span>
              <button
                type="button"
                role="radio"
                aria-checked={!s.warna}
                onClick={() => set(i, { warna: undefined })}
                className={`h-9 px-3 rounded-full border-2 border-stone-900 text-xs font-semibold ${!s.warna ? 'bg-[#FEF08A]' : 'bg-white'}`}
              >
                Otomatis
              </button>
              {WARNA_KARTU.map((w) => (
                <button
                  key={w.kode}
                  type="button"
                  role="radio"
                  aria-checked={s.warna === w.kode}
                  aria-label={w.nama}
                  title={w.nama}
                  onClick={() => set(i, { warna: w.kode })}
                  className={`w-9 h-9 rounded-full border-2 border-stone-900 flex items-center justify-center ${s.warna === w.kode ? 'ring-2 ring-offset-1 ring-stone-900' : ''}`}
                  style={{ background: w.hex }}
                >
                  {s.warna === w.kode && <Check className="w-4 h-4 text-stone-900" aria-hidden />}
                </button>
              ))}
            </div>

            {/* Gambar dan video */}
            <label className="block space-y-1">
              <span className="text-xs font-semibold flex items-center gap-1"><ImageIcon className="w-3.5 h-3.5" /> {gambarPro() ? 'Gambar' : 'Gambar (tautan)'}</span>
              {gambarPro() ? <UnggahGambarPro label={`Unggah gambar slide ${i + 2}`} value={s.gambar || ''} alt={s.gambarAlt} onChange={(u) => set(i, { gambar: u || undefined })} /> : <>
              <input
                className={inputKelas}
                style={{ fontSize: 16 }}
                inputMode="url"
                placeholder="Tautan Google Drive (dibagikan ke siapa saja) atau alamat gambar"
                value={s.gambar || ''}
                onChange={(e) => set(i, { gambar: e.target.value })}
              />
              {g.peringatan && <span className="block text-[11px] font-bold text-red-700">{g.peringatan}</span>}
              </>}
              <input className={inputKelas} style={{ fontSize: 16 }} placeholder="Deskripsi alternatif gambar (wajib jika informatif)" value={s.gambarAlt || ''} onChange={(e) => set(i, { gambarAlt: e.target.value })} aria-label={`Deskripsi alternatif gambar slide ${i + 2}`} />
              {g.url && !gambarPro() && <img src={g.url} alt={s.gambarAlt || ''} className="max-h-28 border border-stone-300" referrerPolicy="no-referrer" />}
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Video (tautan)</span>
              <input
                className={inputKelas}
                style={{ fontSize: 16 }}
                inputMode="url"
                placeholder="Tautan YouTube, Google Drive, atau Vimeo"
                value={s.video || ''}
                onChange={(e) => set(i, { video: e.target.value })}
              />
              {v.peringatan && <span className="block text-[11px] font-bold text-red-700">{v.peringatan}</span>}
              {v.link && <span className="block text-[11px] text-neutral-600">Tautan ini tidak bisa disematkan, jadi tampil sebagai tombol "Buka video".</span>}
            </label>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button type="button" className="rt-btn rt-btn-sm" onClick={() => setEditingIndex(i)} title="Buka editor teks lebar">
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden />
                    Edit teks lebar
                  </button>
                  <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => { if (window.confirm(`Hapus slide ${i + 2}: ${s.judul || 'tanpa judul'}?`)) { setTerbuka(null); onChange(slides.filter((_, j) => j !== i)); } }}>
                    <Trash2 className="w-3.5 h-3.5" aria-hidden />
                    Hapus slide
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {editingIndex !== null && slides[editingIndex] && (
        <FloatingSheet
          open
          fullscreen
          onClose={() => setEditingIndex(null)}
          title={`Edit teks slide ${editingIndex + 2}`}
          subtitle="Ruang kerja lebar · perubahan tersimpan saat Anda selesai mengedit kolom"
          footer={<div className="flex justify-end"><button type="button" className="rt-btn rt-btn-primary" onClick={() => setEditingIndex(null)}>Selesai mengedit</button></div>}
        >
          <div className="mx-auto w-full max-w-6xl grid gap-4 lg:grid-cols-2 items-start">
          <div className="space-y-4 min-w-0">
            <label className="block space-y-1">
              <span className="text-xs font-semibold">Judul slide</span>
              <input className={`${inputKelas} w-full`} value={slides[editingIndex].judul} onChange={(e) => set(editingIndex, { judul: e.target.value })} aria-label={`Judul slide ${editingIndex + 2}`} />
            </label>
            {slides[editingIndex].kind !== 'soal' && <SlideRichEditor slide={slides[editingIndex]} nomor={editingIndex + 2} onPatch={(patch) => set(editingIndex, patch)} />}
            {slides[editingIndex].rich === undefined && <SlideBlokEditor slide={slides[editingIndex]} nomor={editingIndex + 2} onPatch={(patch) => set(editingIndex, patch)} />}
            {slides[editingIndex].rich === undefined && !slides[editingIndex].content?.length && slides[editingIndex].kind !== 'soal' && (
              <PenyisipKaya nomor={editingIndex + 2} onSisip={(b) => set(editingIndex, { isi: slides[editingIndex].isi.trim() ? `${slides[editingIndex].isi.replace(/\s+$/, '')}\n${b.join('\n')}` : b.join('\n') })} />
            )}
            {slides[editingIndex].rich === undefined && !slides[editingIndex].content?.length && <label className="block space-y-1">
              <span className="text-xs font-semibold">Isi slide</span>
              <textarea className={`${inputKelas} w-full min-h-56`} style={{ fontSize: 16 }} value={slides[editingIndex].isi} onChange={(e) => set(editingIndex, { isi: e.target.value })} aria-label={`Isi slide ${editingIndex + 2}`} />
            </label>}
            {slides[editingIndex].rich === undefined && !slides[editingIndex].content?.length && slides[editingIndex].kind !== 'soal' && <EditorIlustrasiKaya isi={slides[editingIndex].isi} nomor={editingIndex + 2} onUbah={(isi) => set(editingIndex, { isi })} />}
          </div>
          {bangunHtmlSlide && (
            <div className="order-first lg:order-none lg:sticky lg:top-0 min-w-0">
              <SlideHalamanPratinjau html={bangunHtmlSlide(slides[editingIndex])} nomor={editingIndex + 2} />
            </div>
          )}
          </div>
        </FloatingSheet>
      )}

    </div>
  );
};
