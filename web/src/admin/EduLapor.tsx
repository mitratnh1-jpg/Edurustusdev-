import { useState } from 'react';
import { api, errMsg, type Row } from './api';
import { tglPanjang } from '../lib/tanggal';

const call = (action: string, args: Row) => api('edu/pages', { method: 'POST', json: { action, args } });

export function EduLapor({ baru, onDone }: { baru: number; onDone: (m: string) => void }) {
  const [page, setPage] = useState(''), [row, setRow] = useState<Row | null | undefined>(undefined), [why, setWhy] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const cek = async () => {
    setErr(''); setRow(undefined); setBusy(true);
    try { const r = await call('info', { page: page.trim() }); setRow(r.result || null); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  const turun = async () => {
    setErr('');
    if (!row) return;
    if (why.trim().length < 5) { setErr('Isi alasan minimal 5 karakter.'); return; }
    if (!confirm(`Turunkan halaman "${row.title}" (${row.id})?\nHalaman langsung tidak bisa dibuka murid dan berkasnya dihapus permanen.`)) return;
    setBusy(true);
    try { await call('takedown', { page: row.id, reason: why.trim() }); setRow(undefined); setPage(''); setWhy(''); onDone(`Halaman ${row.id} diturunkan.`); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  return (<>
    <p className="dim">{baru ? `${baru} laporan belum dibaca. ` : 'Tidak ada laporan baru. '}Isi laporannya ada di <a href="#/contact_messages">Pesan masuk</a>, berawalan [Laporan konten]; ubah statusnya ke dibaca setelah diperiksa. Tempel alamat halamannya di sini untuk memeriksa pemilik, lalu turunkan bila melanggar Syarat penggunaan.</p>
    <form className="form" onSubmit={e => { e.preventDefault(); void cek(); }}>
      <div className="fld wide"><label htmlFor="lp-page">Alamat halaman atau kode</label><input id="lp-page" maxLength={200} placeholder="https://edu.rutusdev.com/s/abcdef123456" value={page} onChange={e => setPage(e.target.value)} /></div>
      <div className="foot"><button className="btn pri" disabled={busy || !page.trim()}>Periksa</button></div>
    </form>
    {row === null && <p className="dim" role="status">Halaman tidak ditemukan atau sudah dihapus.</p>}
    {row && <form className="form" onSubmit={e => { e.preventDefault(); void turun(); }}>
      <dl className="sp-info wide">
        <div><dt>Judul</dt><dd>{row.title}</dd></div>
        <div><dt>Aplikasi</dt><dd>{row.app}</dd></div>
        <div><dt>Akun pemilik</dt><dd className="mono">{row.uid}</dd></div>
        <div><dt>Diperbarui</dt><dd>{tglPanjang(row.updated_at)}</dd></div>
      </dl>
      <p className="wide"><a href={'/s/' + row.id} target="_blank" rel="noopener noreferrer">Buka halaman di tab baru</a></p>
      <div className="fld wide"><label htmlFor="lp-why">Alasan penurunan (wajib, tercatat)</label><input id="lp-why" maxLength={300} value={why} onChange={e => setWhy(e.target.value)} /></div>
      <div className="foot"><button className="btn danger" disabled={busy}>Turunkan halaman</button></div>
    </form>}
    {err && <p className="err" role="alert">{err}</p>}
  </>);
}
