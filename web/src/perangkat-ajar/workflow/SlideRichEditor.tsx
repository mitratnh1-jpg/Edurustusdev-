import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowUp, Bold, Image as ImageIcon, Italic, List, ListOrdered, Redo2, Trash2, Underline, Undo2, Video } from 'lucide-react';
import type { Slide } from '../materi/utils/materiHtml';
import { gambarUrl, videoEmbed } from '../materi/utils/mediaLink';
import { BATAS_RICH, BINGKAI, RASIO, rapikanMedia, rataKanRich, richDariIsi, saringRich, type BingkaiKode, type RasioKode, type RataTeks, type SlideMedia } from '../materi/utils/slideRich';
import { ratakanBlok } from '../materi/utils/slideModel';
import { KARTU_BIRU } from './slideKartu';
import { gambarPro, unggahGambarPro } from './TautanMurid';

interface Props { slide: Slide; nomor: number; onPatch: (patch: Partial<Slide>) => void }

const tomb = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border border-[#d3cdc5] bg-white text-[#0369a1] hover:bg-[#e0f2fe] disabled:opacity-35 disabled:hover:bg-white';
const tombHapus = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border-2 border-[#9b1c12] bg-white text-[#9b1c12] hover:bg-[#fdecea] disabled:opacity-40';
const tombAktif = 'w-9 h-9 shrink-0 flex items-center justify-center rounded-lg border border-[#0369a1] bg-[#e0f2fe] text-[#0369a1]';
const inp = 'rt-input';
const tahan = (e: React.SyntheticEvent) => e.preventDefault();

/** Teks awal dari slide: blok terstruktur diratakan, lalu diubah menjadi HTML sederhana. */
const awalDariSlide = (s: Slide): string => richDariIsi(s.content?.length ? ratakanBlok(s.content) : s.isi);

export const SlideRichEditor: React.FC<Props> = ({ slide, nomor, onPatch }) => {
  const aktif = slide.rich !== undefined;
  const adaAudio = !!slide.content?.some((b) => b.type === 'audio');
  if (!aktif) {
    return (
      <section className="rt-card p-3 space-y-2" style={KARTU_BIRU} aria-label="Editor tulisan">
        <h3 className="font-semibold text-sm text-neutral-900">Editor tulisan (tebal, miring, poin, rata teks, foto, video)</h3>
        <p className="text-[11px] text-neutral-700 leading-relaxed">
          Aktifkan untuk menyunting isi slide seperti pengolah kata. Isi yang ada sekarang dipindahkan ke editor dan tampil sama di pratinjau dan HTML.
          {adaAudio && ' Peringatan: blok audio (tombol Dengar) menjadi teks biasa di editor ini; pakai blok konten bila tombol suara masih dibutuhkan.'}
        </p>
        <button type="button" className="rt-btn rt-btn-primary" onClick={() => { const h = saringRich(awalDariSlide(slide)); onPatch({ rich: h, isi: rataKanRich(h) || slide.isi }); }}>
          Aktifkan editor tulisan
        </button>
      </section>
    );
  }
  return <Aktif key={slide.id} slide={slide} nomor={nomor} onPatch={onPatch} />;
};

const Aktif: React.FC<Props> = ({ slide, nomor, onPatch }) => {
  const ref = useRef<HTMLDivElement>(null);
  const hist = useRef<string[]>([]);
  const idx = useRef(0);
  const tundaSimpan = useRef<number | undefined>(undefined);
  const tundaSnap = useRef<number | undefined>(undefined);
  const [, paksa] = useState(0);
  const [fmt, setFmt] = useState({ b: false, i: false, u: false, ul: false, ol: false });
  const [form, setForm] = useState<'gambar' | 'video' | null>(null);
  const [tautan, setTautan] = useState('');
  const [peringatan, setPeringatan] = useState('');
  const patchRef = useRef(onPatch);
  patchRef.current = onPatch;

  const kirim = useCallback(() => {
    if (!ref.current) return;
    const h = saringRich(ref.current.innerHTML);
    patchRef.current({ rich: h, isi: rataKanRich(h) });
  }, []);
  const jadwalKirim = useCallback(() => {
    window.clearTimeout(tundaSimpan.current);
    tundaSimpan.current = window.setTimeout(kirim, 250);
  }, [kirim]);
  const snap = useCallback(() => {
    if (!ref.current) return;
    const h = ref.current.innerHTML;
    if (hist.current[idx.current] === h) return;
    hist.current = hist.current.slice(0, idx.current + 1);
    hist.current.push(h);
    if (hist.current.length > 100) hist.current.shift();
    idx.current = hist.current.length - 1;
    paksa((n) => n + 1);
  }, []);
  const bacaFmt = useCallback(() => {
    if (!ref.current || !ref.current.contains(document.getSelection()?.anchorNode ?? null)) return;
    const q = (c: string) => { try { return document.queryCommandState(c); } catch { return false; } };
    setFmt({ b: q('bold'), i: q('italic'), u: q('underline'), ul: q('insertUnorderedList'), ol: q('insertOrderedList') });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = saringRich(slide.rich) || '<p><br></p>';
    hist.current = [el.innerHTML];
    idx.current = 0;
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch { /* abaikan */ }
    const sebelum = (e: Event) => {
      const t = (e as InputEvent).inputType;
      if (t === 'historyUndo') { e.preventDefault(); undo(); }
      else if (t === 'historyRedo') { e.preventDefault(); redo(); }
    };
    el.addEventListener('beforeinput', sebelum);
    document.addEventListener('selectionchange', bacaFmt);
    return () => {
      el.removeEventListener('beforeinput', sebelum);
      document.removeEventListener('selectionchange', bacaFmt);
      window.clearTimeout(tundaSimpan.current);
      window.clearTimeout(tundaSnap.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pulihkan = (i: number) => {
    const el = ref.current;
    if (!el || i < 0 || i >= hist.current.length) return;
    idx.current = i;
    el.innerHTML = hist.current[i];
    el.focus();
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    const sel = document.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
    kirim();
    paksa((n) => n + 1);
  };
  function undo() { window.clearTimeout(tundaSnap.current); snap(); pulihkan(idx.current - 1); }
  function redo() { pulihkan(idx.current + 1); }

  const cmd = (nama: string) => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    snap();
    try { document.execCommand(nama, false); } catch { /* abaikan */ }
    snap();
    kirim();
    bacaFmt();
  };

  const media = rapikanMedia(slide.media);
  const simpanMedia = (next: SlideMedia[]) => onPatch({ media: next });
  const ubahMedia = (i: number, patch: Partial<SlideMedia>) => simpanMedia(media.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const pindah = (i: number, d: -1 | 1) => { const j = i + d; if (j < 0 || j >= media.length) return; const n = [...media]; [n[i], n[j]] = [n[j], n[i]]; simpanMedia(n); };
  const pro = gambarPro();
  const [unggah, setUnggah] = useState(false);
  const unggahFoto = async (f?: File | null) => {
    if (!f) return;
    if (media.length >= BATAS_RICH.media) return setPeringatan(`Maksimal ${BATAS_RICH.media} media per slide.`);
    setUnggah(true); setPeringatan('');
    try {
      const url = await unggahGambarPro(f);
      simpanMedia([...media, { id: `m${Date.now().toString(36)}`, jenis: 'gambar', url, alt: '', rata: 'tengah', bingkai: 'membulat', rasio: 'auto', posisi: 'bawah' }]);
      setForm(null);
    } catch (e) {
      setPeringatan(e instanceof Error ? e.message : 'Unggah gambar gagal.');
    } finally {
      setUnggah(false);
    }
  };

  const tambahMedia = (src?: string) => {
    if (!form) return;
    const url = (src ?? tautan).trim();
    const hasil = form === 'gambar' ? gambarUrl(url) : videoEmbed(url);
    if (!url) return setPeringatan('Tempel tautan terlebih dahulu.');
    if (hasil.peringatan) return setPeringatan(hasil.peringatan);
    if (media.length >= BATAS_RICH.media) return setPeringatan(`Maksimal ${BATAS_RICH.media} media per slide.`);
    simpanMedia([...media, { id: `m${Date.now().toString(36)}`, jenis: form, url, alt: '', rata: 'tengah', bingkai: 'membulat', rasio: 'auto', posisi: 'bawah' }]);
    setTautan(''); setPeringatan(''); setForm(null);
  };

  const rataTombol: [RataTeks, string, React.ElementType, string][] = [['kiri', 'justifyLeft', AlignLeft, 'Rata kiri'], ['tengah', 'justifyCenter', AlignCenter, 'Rata tengah'], ['kanan', 'justifyRight', AlignRight, 'Rata kanan']];

  return (
    <section className="rt-card p-3 space-y-3" style={KARTU_BIRU} aria-label={`Editor tulisan slide ${nomor}`}>
      <div className="flex items-start gap-2">
        <h3 className="font-semibold text-sm text-neutral-900 flex-1">Editor tulisan slide {nomor}</h3>
        <button type="button" className="rt-btn rt-btn-sm" onClick={() => { if (window.confirm('Kembali ke isi biasa? Tulisan dari editor ini tetap tersimpan sebagai teks polos.')) onPatch({ rich: undefined }); }}>Pakai isi biasa</button>
      </div>

      <div role="toolbar" aria-label="Format tulisan" className="flex flex-wrap items-center gap-1 rounded-lg border border-stone-300 bg-white p-1.5 sticky top-0 z-10">
        <button type="button" className={tomb} aria-label="Urungkan (undo)" title="Urungkan" disabled={idx.current <= 0} onMouseDown={tahan} onClick={undo}><Undo2 className="w-4 h-4" /></button>
        <button type="button" className={tomb} aria-label="Ulangi (redo)" title="Ulangi" disabled={idx.current >= hist.current.length - 1} onMouseDown={tahan} onClick={redo}><Redo2 className="w-4 h-4" /></button>
        <span className="w-px h-6 bg-stone-300 mx-1" aria-hidden />
        <button type="button" className={fmt.b ? tombAktif : tomb} aria-pressed={fmt.b} aria-label="Tebal" title="Tebal (B)" onMouseDown={tahan} onClick={() => cmd('bold')}><Bold className="w-4 h-4" /></button>
        <button type="button" className={fmt.i ? tombAktif : tomb} aria-pressed={fmt.i} aria-label="Miring" title="Miring (I)" onMouseDown={tahan} onClick={() => cmd('italic')}><Italic className="w-4 h-4" /></button>
        <button type="button" className={fmt.u ? tombAktif : tomb} aria-pressed={fmt.u} aria-label="Garis bawah" title="Garis bawah (U)" onMouseDown={tahan} onClick={() => cmd('underline')}><Underline className="w-4 h-4" /></button>
        <span className="w-px h-6 bg-stone-300 mx-1" aria-hidden />
        <button type="button" className={fmt.ul ? tombAktif : tomb} aria-pressed={fmt.ul} aria-label="Poin-poin" title="Poin-poin" onMouseDown={tahan} onClick={() => cmd('insertUnorderedList')}><List className="w-4 h-4" /></button>
        <button type="button" className={fmt.ol ? tombAktif : tomb} aria-pressed={fmt.ol} aria-label="Daftar bernomor" title="Daftar bernomor" onMouseDown={tahan} onClick={() => cmd('insertOrderedList')}><ListOrdered className="w-4 h-4" /></button>
        <span className="w-px h-6 bg-stone-300 mx-1" aria-hidden />
        {rataTombol.map(([k, perintah, Ikon, nama]) => (
          <button key={k} type="button" className={tomb} aria-label={nama} title={nama} onMouseDown={tahan} onClick={() => cmd(perintah)}><Ikon className="w-4 h-4" /></button>
        ))}
        <span className="w-px h-6 bg-stone-300 mx-1" aria-hidden />
        <button type="button" className={form === 'gambar' ? tombAktif : tomb} aria-label={pro ? 'Tambah foto dari perangkat' : 'Tambah foto dengan tautan'} title={pro ? 'Foto (unggah)' : 'Foto (tautan)'} onMouseDown={tahan} onClick={() => { setForm(form === 'gambar' ? null : 'gambar'); setPeringatan(''); }}><ImageIcon className="w-4 h-4" /></button>
        <button type="button" className={form === 'video' ? tombAktif : tomb} aria-label="Tambah video dengan tautan" title="Video (tautan)" onMouseDown={tahan} onClick={() => { setForm(form === 'video' ? null : 'video'); setPeringatan(''); }}><Video className="w-4 h-4" /></button>
      </div>

      {form === 'gambar' && pro && (
        <div className="rounded-lg border border-stone-300 bg-white p-2 space-y-1">
          <label className="block space-y-1">
            <span className="text-xs font-semibold">Foto dari perangkat (JPG, PNG, atau WebP). Dikompres maksimal lalu disimpan di cloud akun Anda.</span>
            <input type="file" accept="image/*" disabled={unggah} className="block w-full text-sm" onChange={(e) => { void unggahFoto(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {unggah && <p className="text-[11px] text-neutral-700" role="status">Mengompres dan mengunggah…</p>}
          {peringatan && <p className="text-[11px] font-bold text-red-700">{peringatan}</p>}
          <div className="flex gap-2"><button type="button" className="rt-btn rt-btn-sm" onClick={() => { setForm(null); setPeringatan(''); }}>Batal</button></div>
        </div>
      )}

      {form && !(form === 'gambar' && pro) && (
        <div className="rounded-lg border border-stone-300 bg-white p-2 space-y-1">
          <label className="block space-y-1">
            <span className="text-xs font-semibold">{form === 'gambar' ? 'Tautan foto (Google Drive dibagikan ke siapa saja, atau alamat gambar https)' : 'Tautan video (YouTube, Google Drive, atau Vimeo)'}</span>
            <input className={inp} style={{ fontSize: 16 }} inputMode="url" value={tautan} onChange={(e) => { setTautan(e.target.value); setPeringatan(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); tambahMedia(); } }} placeholder="https://..." />
          </label>
          {peringatan && <p className="text-[11px] font-bold text-red-700">{peringatan}</p>}
          <div className="flex gap-2"><button type="button" className="rt-btn rt-btn-primary rt-btn-sm" onClick={() => tambahMedia()}>Tambahkan</button><button type="button" className="rt-btn rt-btn-sm" onClick={() => { setForm(null); setPeringatan(''); }}>Batal</button></div>
        </div>
      )}

      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={`Isi slide ${nomor}`}
        spellCheck
        className="min-h-56 rounded-lg border-2 border-stone-900 bg-white p-3 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-400 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-1 [&_li]:my-0.5 [&_.ra-c]:text-center [&_.ra-r]:text-right [&_.ra-l]:text-left"
        style={{ fontSize: 16 }}
        onInput={() => { window.clearTimeout(tundaSnap.current); tundaSnap.current = window.setTimeout(snap, 400); jadwalKirim(); }}
        onBlur={() => { snap(); kirim(); }}
        onKeyUp={bacaFmt}
        onMouseUp={bacaFmt}
        onPaste={(e) => { e.preventDefault(); const t = e.clipboardData.getData('text/plain'); snap(); document.execCommand('insertText', false, t); snap(); jadwalKirim(); }}
        onKeyDown={(e) => {
          const k = e.key.toLowerCase();
          if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
          else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
          else if ((e.ctrlKey || e.metaKey) && ['b', 'i', 'u'].includes(k)) { e.preventDefault(); cmd(k === 'b' ? 'bold' : k === 'i' ? 'italic' : 'underline'); }
        }}
      />
      <p className="text-[11px] text-neutral-700">Pilih teks lalu tekan tombol format. Tempel dari Word atau web masuk sebagai teks polos. Pratinjau di sebelah menampilkan hasil yang sama dengan HTML ekspor.</p>

      <div className="space-y-2">
        <h4 className="text-xs font-bold">Foto dan video{media.length ? ` · ${media.length}` : ''}</h4>
        {media.length === 0 && <p className="text-[11px] text-neutral-600">Belum ada. Pakai tombol foto atau video di bilah atas untuk menambah lewat tautan.</p>}
        {media.map((m, i) => (
          <div key={m.id} className="rounded-lg border border-stone-300 bg-white p-2 space-y-2">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold flex-1 min-w-0 truncate">{i + 1}. {m.jenis === 'video' ? 'Video' : 'Foto'} · <span className="font-mono font-normal">{m.url}</span></span>
              <button type="button" className={tomb} aria-label={`Naikkan media ${i + 1}`} disabled={i === 0} onClick={() => pindah(i, -1)}><ArrowUp className="w-4 h-4" /></button>
              <button type="button" className={tomb} aria-label={`Turunkan media ${i + 1}`} disabled={i === media.length - 1} onClick={() => pindah(i, 1)}><ArrowDown className="w-4 h-4" /></button>
              <button type="button" className={tombHapus} aria-label={`Hapus media ${i + 1}`} onClick={() => simpanMedia(media.filter((_, j) => j !== i))}><Trash2 className="w-4 h-4" /></button>
            </div>
            <div className="flex flex-wrap items-center gap-1" role="radiogroup" aria-label={`Rata media ${i + 1}`}>
              <span className="text-[11px] font-semibold mr-1">Rata</span>
              {rataTombol.map(([k, , Ikon, nama]) => (
                <button key={k} type="button" role="radio" aria-checked={m.rata === k} aria-label={nama} title={nama} className={m.rata === k ? tombAktif : tomb} onClick={() => ubahMedia(i, { rata: k })}><Ikon className="w-4 h-4" /></button>
              ))}
              <select className={`${inp} w-auto ml-auto`} style={{ fontSize: 16 }} aria-label={`Posisi media ${i + 1}`} value={m.posisi || 'bawah'} onChange={(e) => ubahMedia(i, { posisi: e.target.value as 'atas' | 'bawah' })}>
                <option value="atas">Di atas teks</option><option value="bawah">Di bawah teks</option>
              </select>
            </div>
            <div className="space-y-1" role="radiogroup" aria-label={`Preset bingkai media ${i + 1}`}>
              <span className="text-[11px] font-semibold">Preset bingkai</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {BINGKAI.map((b) => (
                  <button key={b.kode} type="button" role="radio" aria-checked={m.bingkai === b.kode} title={b.ket} onClick={() => ubahMedia(i, { bingkai: b.kode as BingkaiKode })}
                    className={`text-left px-2 py-1.5 rounded-lg border-2 border-stone-900 text-xs font-semibold ${m.bingkai === b.kode ? 'bg-[#FEF08A]' : 'bg-white hover:bg-stone-50'}`}>{b.nama}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block space-y-1"><span className="text-[11px] font-semibold">Rasio</span>
                <select className={inp} style={{ fontSize: 16 }} value={m.rasio} disabled={m.bingkai === 'lingkaran'} onChange={(e) => ubahMedia(i, { rasio: e.target.value as RasioKode })}>
                  {RASIO.map((r) => <option key={r.kode} value={r.kode}>{r.nama}</option>)}
                </select>
              </label>
              <label className="block space-y-1"><span className="text-[11px] font-semibold">{m.jenis === 'video' ? 'Judul video' : 'Deskripsi alternatif (aksesibilitas)'}</span>
                <input className={inp} style={{ fontSize: 16 }} value={m.alt || ''} onChange={(e) => ubahMedia(i, { alt: e.target.value.slice(0, 200) })} />
              </label>
            </div>
            {m.jenis === 'video' && videoEmbed(m.url).link && <p className="text-[11px] text-neutral-600">Tautan ini tidak bisa disematkan, jadi tampil sebagai tombol "Buka video".</p>}
            {(m.jenis === 'gambar' ? gambarUrl(m.url).peringatan : videoEmbed(m.url).peringatan) && <p className="text-[11px] font-bold text-red-700">{m.jenis === 'gambar' ? gambarUrl(m.url).peringatan : videoEmbed(m.url).peringatan}</p>}
          </div>
        ))}
      </div>
    </section>
  );
};
