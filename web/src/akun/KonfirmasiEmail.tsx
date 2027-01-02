import { useEffect, useRef, useState } from 'react';
import { db, friendly, SITE_KEY } from './lib';
import { TurnstileWidget, type TurnstileHandle } from './Turnstile';

export function KonfirmasiEmail({ email, back, onMasuk, onGanti, onTutup }: { email: string; back: string; onMasuk: () => void; onGanti: () => void; onTutup: () => void }) {
  const [cap, setCap] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null);
  const ts = useRef<TurnstileHandle>(null);
  const [terbuka, setTerbuka] = useState(false);
  const kotak = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!kotak.current?.open) kotak.current?.showModal(); setTerbuka(true); }, []);

  async function kirim() {
    setBusy(true); setMsg(null);
    try {
      const { error } = await db().auth.resend({ type: 'signup', email, options: { emailRedirectTo: back, ...(cap ? { captchaToken: cap } : {}) } });
      if (error) throw error;
      setMsg({ t: 'ok', s: 'Email konfirmasi dikirim ulang.' });
    } catch (err) {
      setMsg({ t: 'err', s: friendly(err instanceof Error ? err.message : String(err)) });
    } finally {
      setBusy(false); setCap(null); ts.current?.reset();
    }
  }

  return (
    <dialog className="au-konfirmasi" ref={kotak} role="alertdialog" aria-labelledby="konfirmasi-judul" aria-describedby="konfirmasi-isi" onCancel={e => { e.preventDefault(); onTutup(); }}>
      <svg className="au-amplop" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
      <h2 className="au-title" id="konfirmasi-judul">Satu langkah lagi: konfirmasi email</h2>
      <p className="au-sub" id="konfirmasi-isi">Cek tautan konfirmasi yang dikirim ke <b>{email}</b>. Akun belum bisa dipakai sebelum tautan itu dibuka.</p>
      <ol className="au-langkah">
        <li>Buka aplikasi email di HP atau laptop.</li>
        <li>Cari email konfirmasi. Bila tidak ada di kotak masuk, lihat folder <b>Spam</b> atau <b>Promosi</b>.</li>
        <li>Tekan tautan di dalamnya, lalu kembali ke sini dan masuk.</li>
      </ol>
      {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={msg.t === 'err' ? 'au-msg err' : 'au-msg ok'}>{msg.s}</p>}
      <button type="button" className="au-btn au-primary" onClick={onMasuk}>Sudah dikonfirmasi, masuk</button>
      {terbuka && SITE_KEY && <div className="au-ts"><TurnstileWidget ref={ts} siteKey={SITE_KEY} action="signup" onToken={setCap} onError={s => setMsg({ t: 'err', s })} /></div>}
      <button type="button" className="au-btn" onClick={() => void kirim()} disabled={busy || (!!SITE_KEY && !cap)}>{busy ? 'Mengirim…' : 'Kirim ulang email'}</button>
      <p className="au-help center">Belum juga sampai? Tunggu beberapa menit sebelum mengirim ulang. Bila email ini pernah dipakai mendaftar, langsung masuk atau pakai Lupa kata sandi.</p>
      <p className="au-link"><button type="button" onClick={onGanti}>Ganti alamat email</button></p>
    </dialog>
  );
}
