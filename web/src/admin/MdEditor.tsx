import { useMemo, useRef, useState } from 'react';
import { renderMd, parseVideo } from '../../../shared/md';
import { periksaKlise } from '../../../shared/gayaTulis';
import { MediaPicker, type PickMeta } from './Media';
import { KERANGKA } from './kerangka';

type Panel = 'tautan' | 'gambar' | 'video' | 'kerangka' | 'gaya' | null;
type Mode = 'tulis' | 'pratinjau' | 'dua';
type Props = { id: string; value: string; max?: number; onChange: (v: string) => void; scope: string; owner: string; kerangka?: string | null };

const TAUTAN_OK = /^(?:https?:\/\/|\/)\S+$/;

const T = ({ label, onClick, aria, on }: { label: string; onClick: () => void; aria: string; on?: boolean }) => <button type="button" className={'mt' + (on ? ' on' : '')} onClick={onClick} aria-label={aria} title={aria} aria-pressed={on}>{label}</button>;

export default function MdEditor({ id, value, max, onChange, scope, owner, kerangka }: Props) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>('tulis'), [panel, setPanel] = useState<Panel>(null), [pick, setPick] = useState(false), [info, setInfo] = useState('');
  const [url, setUrl] = useState(''), [teks, setTeks] = useState(''), [cap, setCap] = useState(''), [alt, setAlt] = useState(''), [img, setImg] = useState<{ key: string } | null>(null), [pilih, setPilih] = useState('');
  const html = useMemo(() => (mode !== 'tulis' ? renderMd(value, { embed: false }).html : ''), [mode, value]);
  const temuan = useMemo(() => periksaKlise(value), [value]);
  const jumlahKlise = temuan.reduce((n, t) => n + t.jumlah, 0);
  const video = useMemo(() => (url ? parseVideo(url) : null), [url]);
  const daftarKerangka = kerangka ? KERANGKA[kerangka] || [] : [];

  const pasang = (next: string, a: number, b: number) => {
    onChange(next);
    requestAnimationFrame(() => { const t = ta.current; if (t) { t.focus(); t.setSelectionRange(a, b); } });
  };
  const sel = () => { const t = ta.current, a = t?.selectionStart ?? value.length, b = t?.selectionEnd ?? value.length; return { a, b, pilihan: value.slice(a, b) }; };
  const bungkus = (awal: string, akhir: string, contoh: string) => {
    const { a, b, pilihan } = sel(), isi = pilihan || contoh;
    pasang(value.slice(0, a) + awal + isi + akhir + value.slice(b), a + awal.length, a + awal.length + isi.length);
  };
  const barisAwal = (fn: (i: number) => string, contoh: string) => {
    const { a, b } = sel(), mulai = a === 0 ? 0 : value.lastIndexOf('\n', a - 1) + 1, ujung = b > a && value[b - 1] === '\n' ? b - 1 : b, n = value.indexOf('\n', ujung), selesai = n === -1 ? value.length : n;
    const blok = value.slice(mulai, selesai) || contoh, baris = blok.split('\n').map((l, i) => fn(i) + l.replace(/^(?:#{1,4}\s+|[-*]\s+|\d{1,3}[.)]\s+|>\s?)/, '')).join('\n');
    pasang(value.slice(0, mulai) + baris + value.slice(selesai), mulai, mulai + baris.length);
  };
  const sisipBlok = (blok: string) => {
    const { a, b } = sel(), depan = value.slice(0, a), belakang = value.slice(b);
    const pre = depan && !depan.endsWith('\n\n') ? (depan.endsWith('\n') ? '\n' : '\n\n') : '', post = belakang && !belakang.startsWith('\n\n') ? (belakang.startsWith('\n') ? '\n' : '\n\n') : '';
    const next = depan + pre + blok + post + belakang, pos = (depan + pre + blok).length;
    pasang(next, pos, pos);
  };
  const tutup = () => { setPanel(null); setUrl(''); setTeks(''); setCap(''); setAlt(''); setImg(null); setPilih(''); setInfo(''); };
  const buka = (p: Panel) => {
    if (panel === p) return tutup();
    tutup(); setPanel(p);
    if (p === 'tautan') setTeks(sel().pilihan);
  };

  const sisipTautan = () => {
    if (!TAUTAN_OK.test(url.trim())) return setInfo('Alamat harus diawali https://, http://, atau / dan tanpa spasi.');
    const { a, b, pilihan } = sel(), label = (teks || pilihan || url).replace(/[\[\]]/g, '');
    const md = `[${label}](${url.trim()})`;
    pasang(value.slice(0, a) + md + value.slice(b), a + md.length, a + md.length); tutup();
  };
  const sisipGambar = () => {
    if (!img) return setInfo('Pilih gambar dari Pustaka Media lebih dulu.');
    if (!alt.trim()) return setInfo('Teks alternatif wajib diisi agar gambar dapat dibaca pembaca layar.');
    const k = cap.trim().replace(/"/g, "'");
    sisipBlok(`![${alt.trim().replace(/[\[\]]/g, '')}](${img.key}${k ? ` "${k}"` : ''})`); tutup();
  };
  const sisipVideo = () => {
    if (!video) return setInfo('Tautan belum dikenali. Pakai tautan YouTube (youtube.com/watch, youtu.be, shorts) atau Vimeo.');
    const k = cap.trim().replace(/"/g, "'");
    sisipBlok(`@[video](${video.watch}${k ? ` "${k}"` : ''})`); tutup();
  };
  const terapkanKerangka = (isi: string, ganti: boolean) => {
    onChange(ganti || !value.trim() ? isi : `${value.replace(/\s+$/, '')}\n\n${isi}`); tutup();
  };
  const dariPustaka = (key: string, m?: PickMeta) => {
    if (!m?.gambar) { setInfo('Hanya gambar yang bisa disisipkan. Pilih berkas PNG, JPG, WebP, atau GIF.'); setPick(false); return; }
    if (!m.publik) { setInfo('Gambar ini berakses private dan tidak tampil di situs. Unggah ulang dengan akses public.'); setPick(false); return; }
    setImg({ key }); setAlt(m.alt || ''); setInfo(''); setPick(false);
  };
  const tombolKunci = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'b') { e.preventDefault(); bungkus('**', '**', 'teks tebal'); }
    else if (k === 'i') { e.preventDefault(); bungkus('*', '*', 'teks miring'); }
    else if (k === 'k') { e.preventDefault(); buka('tautan'); }
  };

  return (<div className="mde">
    <div className="mde-top">
      <div className="tabs" role="tablist" aria-label="Mode editor">
        <button type="button" role="tab" aria-selected={mode === 'tulis'} className={mode === 'tulis' ? 'on' : ''} onClick={() => setMode('tulis')}>Tulis</button>
        <button type="button" role="tab" aria-selected={mode === 'pratinjau'} className={mode === 'pratinjau' ? 'on' : ''} onClick={() => setMode('pratinjau')}>Pratinjau</button>
        <button type="button" role="tab" aria-selected={mode === 'dua'} className={'mde-lebar' + (mode === 'dua' ? ' on' : '')} onClick={() => setMode('dua')}>Berdampingan</button>
      </div>
      <small className="dim">{String(value).trim() ? (value.match(/[\p{L}\p{N}]+/gu) || []).length : 0} kata</small>
    </div>
    <div className="mde-bar" role="toolbar" aria-label="Pemformatan teks">
      <T label="B" aria="Tebal (Ctrl+B)" onClick={() => bungkus('**', '**', 'teks tebal')} />
      <T label="i" aria="Miring (Ctrl+I)" onClick={() => bungkus('*', '*', 'teks miring')} />
      <T label="H2" aria="Judul bagian" onClick={() => barisAwal(() => '## ', 'Judul bagian')} />
      <T label="H3" aria="Sub judul" onClick={() => barisAwal(() => '### ', 'Sub judul')} />
      <T label="• Daftar" aria="Daftar poin" onClick={() => barisAwal(() => '- ', 'Butir daftar')} />
      <T label="1. Daftar" aria="Daftar bernomor" onClick={() => barisAwal((i) => `${i + 1}. `, 'Langkah')} />
      <T label="Kutipan" aria="Kutipan" onClick={() => barisAwal(() => '> ', 'Kutipan')} />
      <T label="Kode" aria="Kode" onClick={() => bungkus('`', '`', 'kode')} />
      <T label="Tabel" aria="Sisipkan tabel" onClick={() => sisipBlok('| Kolom 1 | Kolom 2 |\n| --- | --- |\n| Isi | Isi |')} />
      <T label="Garis" aria="Garis pemisah" onClick={() => sisipBlok('---')} />
      <span className="mt-sep" aria-hidden />
      <T label="Tautan" aria="Sisipkan tautan (Ctrl+K)" on={panel === 'tautan'} onClick={() => buka('tautan')} />
      <T label="Gambar" aria="Sisipkan gambar" on={panel === 'gambar'} onClick={() => buka('gambar')} />
      <T label="Video" aria="Sisipkan video" on={panel === 'video'} onClick={() => buka('video')} />
      {daftarKerangka.length > 0 && <T label="Kerangka" aria="Pilih kerangka tulisan" on={panel === 'kerangka'} onClick={() => buka('kerangka')} />}
      <T label={`Gaya${jumlahKlise ? ` (${jumlahKlise})` : ''}`} aria="Periksa gaya bahasa" on={panel === 'gaya'} onClick={() => buka('gaya')} />
    </div>

    {panel === 'tautan' && <div className="mde-panel"><div className="fld"><label htmlFor={id + '_u'}>Alamat tautan</label><input id={id + '_u'} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://… atau /apps/…" inputMode="url" /></div><div className="fld"><label htmlFor={id + '_t'}>Teks tautan</label><input id={id + '_t'} value={teks} onChange={e => setTeks(e.target.value)} /></div><div className="mde-act"><button type="button" className="btn pri" onClick={sisipTautan}>Sisipkan tautan</button><button type="button" className="btn" onClick={tutup}>Batal</button></div></div>}

    {panel === 'gambar' && <div className="mde-panel">
      <div className="mrow">{img ? <><img className="mde-th" src={'/' + img.key} alt="" /><code>{img.key.split('/').pop()}</code></> : <span className="dim">Belum ada gambar dipilih.</span>}<button type="button" className="btn" onClick={() => setPick(true)}>{img ? 'Ganti gambar' : 'Pilih dari Pustaka Media'}</button></div>
      <div className="fld"><label htmlFor={id + '_a'}>Teks alternatif (wajib)</label><input id={id + '_a'} value={alt} onChange={e => setAlt(e.target.value)} maxLength={300} placeholder="Jelaskan isi gambar untuk pembaca layar" /></div>
      <div className="fld"><label htmlFor={id + '_c'}>Keterangan di bawah gambar (opsional)</label><input id={id + '_c'} value={cap} onChange={e => setCap(e.target.value)} maxLength={200} /></div>
      <div className="mde-act"><button type="button" className="btn pri" onClick={sisipGambar}>Sisipkan gambar</button><button type="button" className="btn" onClick={tutup}>Batal</button></div>
      {pick && <MediaPicker scope={scope} owner={owner} onClose={() => setPick(false)} onPick={dariPustaka} />}
    </div>}

    {panel === 'video' && <div className="mde-panel">
      <div className="fld"><label htmlFor={id + '_v'}>Tautan video YouTube atau Vimeo</label><input id={id + '_v'} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" inputMode="url" /></div>
      {url && <small className={video ? 'ok' : 'err'} role="status">{video ? `Dikenali: ${video.label}, ID ${video.id}.` : 'Tautan belum dikenali.'}</small>}
      <div className="fld"><label htmlFor={id + '_vc'}>Judul atau keterangan video (opsional)</label><input id={id + '_vc'} value={cap} onChange={e => setCap(e.target.value)} maxLength={200} /></div>
      <small className="dim">Video diputar lewat youtube-nocookie.com atau player.vimeo.com. Peramban pembaca memuat pemutar hanya pada halaman yang berisi video. Di pratinjau admin, video tampil sebagai kartu tautan.</small>
      <div className="mde-act"><button type="button" className="btn pri" onClick={sisipVideo}>Sisipkan video</button><button type="button" className="btn" onClick={tutup}>Batal</button></div>
    </div>}

    {panel === 'kerangka' && <div className="mde-panel">
      <b>Pilih kerangka tulisan</b>
      <div className="mde-list">{daftarKerangka.map(k => <button type="button" key={k.kode} className={'mde-opt' + (pilih === k.kode ? ' on' : '')} onClick={() => setPilih(k.kode)} aria-pressed={pilih === k.kode}><b>{k.nama}</b><small className="dim">{k.ket}</small></button>)}</div>
      {pilih && <div className="mde-act">{value.trim() ? <><button type="button" className="btn danger" onClick={() => terapkanKerangka(daftarKerangka.find(k => k.kode === pilih)!.isi, true)}>Ganti seluruh isi</button><button type="button" className="btn pri" onClick={() => terapkanKerangka(daftarKerangka.find(k => k.kode === pilih)!.isi, false)}>Tambahkan di akhir</button></> : <button type="button" className="btn pri" onClick={() => terapkanKerangka(daftarKerangka.find(k => k.kode === pilih)!.isi, true)}>Pakai kerangka ini</button>}<button type="button" className="btn" onClick={tutup}>Batal</button></div>}
    </div>}

    {panel === 'gaya' && <div className="mde-panel">
      {temuan.length === 0 ? <p className="ok">Tidak ada frasa klise yang terdeteksi.</p> : <><p><b>{jumlahKlise} frasa klise terdeteksi.</b> Tulis ulang bagian berikut.</p><ul className="mde-klise">{temuan.map(t => <li key={t.label}><b>{t.label}</b> × {t.jumlah}<br /><small className="dim">Contoh: “{t.contoh}”. {t.saran}</small></li>)}</ul></>}
      <div className="mde-act"><button type="button" className="btn" onClick={tutup}>Tutup</button></div>
    </div>}

    {info && <p className="err" role="alert">{info}</p>}

    <div className={'mde-body mde-' + mode}>
      {mode !== 'pratinjau' && <textarea id={id} ref={ta} className="mono mde-ta" rows={18} value={value} maxLength={max} onChange={e => onChange(e.target.value)} onKeyDown={tombolKunci} spellCheck />}
      {mode !== 'tulis' && <div className="preview prose mde-pv" dangerouslySetInnerHTML={{ __html: html || '<p class="dim">Kosong.</p>' }} />}
    </div>
  </div>);
}
