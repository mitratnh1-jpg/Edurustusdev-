import { useEffect, useMemo, useState } from 'react';
import { api, errMsg, type Row } from './api';
import { fmt } from './util';
import { SkelTable } from './Skel';
import { Icon } from './icons';
import { Baris } from './EduBagian';
import { tglPanjang } from '../lib/tanggal';

type Guru = { user_id: string; email: string; name: string; created_at: string; hari30: number; terakhir: string | null; apps: string[]; dikirimi_at: string | null; tolak: boolean; boleh: boolean };
type Daftar = { dihitung: string | null; jumlah: Record<string, number>; belum_konfirmasi: number; total: number; page: number; limit: number; bisa_dikirimi: number; rows: Guru[] };
type Alamat = { sisa: number; rows: { user_id: string; email: string }[] };

const KEL: [string, string, string][] = [
  ['sering', 'Sering aktif', 'Ada kegiatan di 4 hari atau lebih dalam 30 hari terakhir.'],
  ['sesekali', 'Sesekali', 'Ada kegiatan di 1 sampai 3 hari dalam 30 hari terakhir.'],
  ['pasif', 'Mulai pasif', 'Pernah berkegiatan, tetapi tidak dalam 30 hari terakhir.'],
  ['belum', 'Belum mulai', 'Daftar lebih dari 7 hari lalu dan belum menyimpan apa pun.'],
  ['baru', 'Baru daftar', 'Daftar dalam 7 hari terakhir dan belum menyimpan apa pun.'],
];
const APP: Record<string, string> = { hadir: 'Hadir', sadira: 'SADIRA', 'lesson-planner': 'Lesson Planner', 'assessment-studio': 'Assessment Studio', 'learning-media-studio': 'Learning Media Studio', 'quiz-studio': 'Quiz Studio', 'worksheet-studio': 'Worksheet Studio', 'game-studio': 'Game Studio', 'kelas-langsung': 'Kelas langsung', pustaka: 'Pustaka Guru', studio: 'Berkas studio' };
const TUTUP = '\n\nBila ada kendala, balas saja email ini.\n\nSalam,\nRutusdev Edu\nhttps://edu.rutusdev.com\n\nTidak ingin menerima email seperti ini lagi? Balas dengan kata BERHENTI.';
const PESAN: Record<string, [string, string]> = {
  belum: ['Akun Rutusdev Edu Anda sudah siap dipakai', 'Halo Bapak/Ibu Guru,\n\nTerima kasih sudah mendaftar di Rutusdev Edu. Sepertinya Anda belum sempat mencoba aplikasinya.\n\nLangkah paling mudah untuk mulai:\n1. Masuk di https://edu.rutusdev.com/akun/\n2. Isi nama sekolah bila diminta.\n3. Buka Hadir untuk membuat kelas pertama, atau Quiz Studio untuk membuat kuis.'],
  pasif: ['Ada kabar dari Rutusdev Edu', 'Halo Bapak/Ibu Guru,\n\nSudah beberapa waktu Anda tidak memakai Rutusdev Edu. Data dan dokumen di akun Anda bisa dibuka lagi di https://edu.rutusdev.com/akun/\n\nApakah ada yang menyulitkan, atau fitur yang Anda perlukan? Masukan Anda sangat membantu kami.'],
  lain: ['Kabar dari Rutusdev Edu', 'Halo Bapak/Ibu Guru,\n\nTerima kasih sudah memakai Rutusdev Edu.'],
};
const panggil = async (action: string, args: Row = {}) => (await api('edu/keaktifan', { method: 'POST', json: { action, args } }))?.result;
const num = (n: number) => Number(n || 0).toLocaleString('id-ID');

function Ajakan({ kelompok, selesai, tutup }: { kelompok: string; selesai: () => void; tutup: () => void }) {
  const awal = PESAN[kelompok] || PESAN.lain;
  const [judul, setJudul] = useState(awal[0]), [isi, setIsi] = useState(awal[1] + TUTUP), [data, setData] = useState<Alamat | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [kabar, setKabar] = useState(''), [terakhir, setTerakhir] = useState<string[]>([]);
  const muat = async () => { setErr(''); setBusy(true); try { setData(await panggil('alamat', { kelompok })); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  useEffect(() => { void muat(); }, [kelompok]);
  const alamat = (data?.rows || []).map(x => x.email).join(','), e = encodeURIComponent;
  const [gmail, surel] = useMemo(() => [`https://mail.google.com/mail/?view=cm&fs=1&bcc=${e(alamat)}&su=${e(judul)}&body=${e(isi)}`, `mailto:?bcc=${e(alamat)}&subject=${e(judul)}&body=${e(isi.replace(/\n/g, '\r\n'))}`], [alamat, judul, isi]);
  const tandai = async (ids: string[]) => {
    setBusy(true); setErr('');
    try { await panggil('tandai', { user_ids: ids }); setTerakhir(ids); setKabar(`${ids.length} guru ditandai sudah dikirimi. Pastikan email benar-benar Anda kirim.`); await muat(); selesai(); }
    catch (x) { setErr(errMsg(x) + ' Email mungkin sudah terbuka, tetapi tandanya belum tersimpan.'); } finally { setBusy(false); }
  };
  const batal = async () => { setBusy(true); setErr(''); try { await panggil('batal', { user_ids: terakhir }); setTerakhir([]); setKabar('Tanda dibatalkan.'); await muat(); selesai(); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); } };
  const salin = async () => { try { await navigator.clipboard.writeText(alamat); setKabar('Alamat disalin. Tempel di kolom BCC, bukan Kepada.'); } catch { setErr('Alamat tidak bisa disalin di peramban ini.'); } };
  const ids = (data?.rows || []).map(x => x.user_id), siap = ids.length > 0 && !busy && !!judul.trim() && !!isi.trim();
  const buka = () => { window.setTimeout(() => void tandai(ids), 0); };
  return (<div className="aktif-ajakan" id="edu-ajakan">
    <div className="pro-kepala"><h3>Email ajakan: {KEL.find(x => x[0] === kelompok)?.[1]}</h3><button type="button" className="btn keluar" onClick={tutup}><Icon n="x" s={14} />Tutup</button></div>
    <div className="fld"><label htmlFor="aj-judul">Judul</label><input id="aj-judul" maxLength={120} value={judul} onChange={x => setJudul(x.target.value)} /></div>
    <div className="fld"><label htmlFor="aj-isi">Isi pesan</label><textarea id="aj-isi" rows={12} maxLength={1500} value={isi} onChange={x => setIsi(x.target.value)} /></div>
    {err && <p className="err" role="alert">{err}</p>}
    <p role="status" className={kabar ? 'ok' : 'dim'}>{kabar || (!data ? 'Menyiapkan alamat…' : data.sisa ? `${num(data.sisa)} guru belum dikirimi dalam 30 hari. Kelompok ini ${ids.length} alamat, semuanya di BCC sehingga tidak saling terlihat.` : 'Tidak ada guru yang perlu dikirimi sekarang.')}</p>
    {kabar && data && data.sisa > 0 && <p className="dim">Masih ada {num(data.sisa)} guru. Tekan tombol lagi untuk {ids.length} alamat berikutnya.</p>}
    <div className="foot">
      {siap ? <><a className="btn pri" href={gmail} target="_blank" rel="noopener noreferrer" onClick={buka}>Buka Gmail untuk {ids.length} guru</a><a className="btn" href={surel} onClick={buka}>Buka aplikasi email</a></> : <button type="button" className="btn pri" disabled>Buka Gmail</button>}
      <button type="button" className="btn" disabled={busy || !ids.length} onClick={() => void salin()}>Salin alamat</button>
      {terakhir.length > 0 && <button type="button" className="btn" disabled={busy} onClick={() => void batal()}>Tidak jadi dikirim, batalkan tanda</button>}
    </div>
  </div>);
}

export function EduKeaktifan({ lihat }: { lihat: (id: string) => void }) {
  const [kel, setKel] = useState('belum'), [q, setQ] = useState(''), [data, setData] = useState<Daftar | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [tulis, setTulis] = useState(false);
  const muat = async (k = kel, page = data?.page || 0, teks = q) => {
    setBusy(true); setErr('');
    try { setData(await panggil('daftar', { kelompok: k, page, q: teks.trim() })); setKel(k); } catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  };
  useEffect(() => { void muat('belum', 0); }, []);
  const hitung = async () => { setBusy(true); setErr(''); try { await panggil('hitung'); await muat(kel, 0); } catch (x) { setErr(errMsg(x)); setBusy(false); } };
  const ubah = async (g: Guru) => { setBusy(true); setErr(''); try { await panggil(g.tolak ? 'terima' : 'tolak', { user_ids: [g.user_id] }); await muat(); } catch (x) { setErr(errMsg(x)); setBusy(false); } };
  const pilih = KEL.find(x => x[0] === kel)!, halaman = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  if (!data) return err ? <p className="err" role="alert">{err}</p> : <SkelTable cols={3} rows={4} />;
  return (<div className="aktif">
    <div className="aktif-kel" role="group" aria-label="Kelompok keaktifan">{KEL.map(([k, l]) => <button key={k} type="button" className="btn" aria-pressed={k === kel} disabled={busy} onClick={() => { setTulis(false); void muat(k, 0); }}><b>{data.dihitung ? num(data.jumlah[k]) : '–'}</b>{l}</button>)}</div>
    <div className="aktif-atas"><p className="dim">{data.dihitung ? `Dihitung ${fmt(data.dihitung)}, diperbarui tiap malam.` : 'Keaktifan belum pernah dihitung. Hitungan pertama berjalan nanti malam, atau tekan tombol ini.'}</p>
      <button type="button" className={'btn' + (data.dihitung ? '' : ' pri')} disabled={busy} onClick={() => void hitung()}>Hitung sekarang</button></div>
    {err && <p className="err" role="alert">{err}</p>}
    {data.dihitung && <>
      <p><b>{pilih[1]}.</b> {pilih[2]}</p>
      <form className="pro-cari" onSubmit={e => { e.preventDefault(); void muat(kel, 0); }}>
        <div className="fld"><label htmlFor="ak-q">Cari email atau nama</label><input id="ak-q" type="search" maxLength={100} value={q} onChange={e => setQ(e.target.value)} /></div>
        <button className="btn" disabled={busy}>Cari</button>
        <button type="button" className="btn pri" disabled={busy || tulis || !data.bisa_dikirimi} onClick={() => setTulis(true)}>Tulis email ({num(data.bisa_dikirimi)})</button>
      </form>
      {tulis && <Ajakan key={kel} kelompok={kel} selesai={() => void muat()} tutup={() => setTulis(false)} />}
      {data.rows.length ? <ul className="pro-daftar">{data.rows.map(g => <Baris key={g.user_id} judul={g.name || g.email}
        rinci={[g.name ? g.email : '', `Daftar ${tglPanjang(g.created_at)}`, g.terakhir ? `Terakhir aktif ${tglPanjang(g.terakhir)}, ${g.hari30} hari dalam 30 hari` : '', g.apps.length ? g.apps.map(x => APP[x] || x).join(', ') : '']}
        status={<small>{g.tolak ? 'Jangan dikirimi' : g.dikirimi_at ? `Dikirimi ${tglPanjang(g.dikirimi_at)}` : g.boleh ? 'Belum dikirimi' : 'Tidak diajak (ditolak admin)'}</small>}
        aksi={<><button type="button" className="btn" aria-label={'Detail ' + g.email} onClick={() => lihat(g.user_id)}>Detail</button><button type="button" className="btn" disabled={busy} aria-label={(g.tolak ? 'Boleh dikirimi ' : 'Jangan dikirimi ') + g.email} onClick={() => void ubah(g)}>{g.tolak ? 'Boleh dikirimi' : 'Jangan dikirimi'}</button></>} />)}</ul> : <p className="dim">Tidak ada guru di kelompok ini.</p>}
      {halaman > 1 && <div className="foot"><button type="button" className="btn" disabled={busy || data.page === 0} onClick={() => void muat(kel, data.page - 1)}>Sebelumnya</button><span className="dim">Halaman {data.page + 1} dari {halaman}</span><button type="button" className="btn" disabled={busy || data.page + 1 >= halaman} onClick={() => void muat(kel, data.page + 1)}>Berikutnya</button></div>}
    </>}
    <p className="dim">Yang dihitung adalah pekerjaan yang tersimpan di akun. Guru yang hanya melihat-lihat, atau memakai versi Free tanpa akun, tidak terbaca. {data.belum_konfirmasi > 0 && `${num(data.belum_konfirmasi)} akun belum konfirmasi email dan tidak ikut dihitung. `}Guru bisa pasif karena libur sekolah, jadi jangan dijadikan dasar menghapus akun.</p>
  </div>);
}
