import { useRef, useState } from 'react';
import { db, friendly, SITE_KEY } from './lib';
import { TurnstileWidget, type TurnstileHandle } from './Turnstile';

type Mode = 'masuk' | 'daftar' | 'lupa';

export function Login({ notice, note }: { notice?: string; note?: string }) {
  const [mode, setMode] = useState<Mode>('masuk');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [cap, setCap] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(notice ? { t: 'err', s: notice } : null);
  const ts = useRef<TurnstileHandle>(null);
  const back = window.location.origin + '/akun/';

  async function google() {
    setBusy(true); setMsg(null);
    const { error } = await db().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
    if (error) { setMsg({ t: 'err', s: friendly(error.message) }); setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setMsg({ t: 'err', s: 'Isi email yang valid.' });
    if (mode !== 'lupa' && pass.length < 8) return setMsg({ t: 'err', s: 'Kata sandi minimal 8 karakter.' });
    if (SITE_KEY && !cap) return setMsg({ t: 'err', s: 'Tunggu verifikasi keamanan selesai.' });
    setBusy(true); setMsg(null);
    const options = SITE_KEY && cap ? { captchaToken: cap } : {};
    try {
      if (mode === 'masuk') {
        const { error } = await db().auth.signInWithPassword({ email: email.trim(), password: pass, options });
        if (error) throw error;
      } else if (mode === 'daftar') {
        const { error } = await db().auth.signUp({ email: email.trim(), password: pass, options: { ...options, emailRedirectTo: back } });
        if (error) throw error;
        setMsg({ t: 'ok', s: 'Pendaftaran terkirim. Buka email Anda dan tekan tautan konfirmasi, lalu masuk.' });
      } else {
        const { error } = await db().auth.resetPasswordForEmail(email.trim(), { ...options, redirectTo: back });
        if (error) throw error;
        setMsg({ t: 'ok', s: 'Jika email terdaftar, tautan atur ulang kata sandi sudah dikirim.' });
      }
    } catch (err) {
      setMsg({ t: 'err', s: friendly(err instanceof Error ? err.message : String(err)) });
    } finally {
      setBusy(false); setCap(null); ts.current?.reset();
    }
  }

  const title = mode === 'masuk' ? 'Masuk ke Akun Rutusdev Edu' : mode === 'daftar' ? 'Buat Akun Rutusdev Edu' : 'Atur ulang kata sandi';
  return (
    <section id="masuk" aria-labelledby="masuk-judul" className="scroll-mt-4">
      <div className="rt-card w-full max-w-md mx-auto p-6 sm:p-8 shadow-xl">
        <div className="flex items-center gap-3">
          <img src="/logo-mark.svg" alt="" width={44} height={44} className="w-11 h-11" />
          <div>
            <p className="rt-label">Rutusdev Edu</p>
            <h2 id="masuk-judul" className="text-2xl font-semibold leading-tight">{title}</h2>
          </div>
        </div>
        <p className="mt-4 text-sm text-neutral-600 leading-relaxed">Satu akun untuk paket PRO, cadangan cloud studio, Hadir, dan SADIRA PRO. Masuk cukup di sini.</p>
        {note && <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">{note}</p>}
        {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={`mt-4 rounded-lg border px-3 py-2 text-sm ${msg.t === 'err' ? 'border-red-200 bg-red-50 text-red-900' : 'border-sky-200 bg-sky-50 text-sky-900'}`}>{msg.s}</p>}
        {mode !== 'lupa' && (
          <>
            <button type="button" onClick={google} disabled={busy} className="rt-btn w-full mt-5 !py-3">Lanjutkan dengan Google</button>
            <p className="my-4 text-center text-xs text-neutral-500">atau dengan email</p>
          </>
        )}
        <form onSubmit={submit} noValidate className="space-y-3">
          <div>
            <label htmlFor="em" className="text-sm font-medium">Email</label>
            <input id="em" type="email" autoComplete="email" className="rt-input mt-1" value={email} onChange={e => setEmail(e.target.value)} placeholder="guru@sekolah.belajar.id" />
          </div>
          {mode !== 'lupa' && (
            <div>
              <label htmlFor="pw" className="text-sm font-medium">Kata sandi</label>
              <input id="pw" type="password" autoComplete={mode === 'daftar' ? 'new-password' : 'current-password'} className="rt-input mt-1" value={pass} onChange={e => setPass(e.target.value)} placeholder="Minimal 8 karakter" />
            </div>
          )}
          {SITE_KEY && <TurnstileWidget ref={ts} siteKey={SITE_KEY} action={mode === 'masuk' ? 'login' : mode === 'daftar' ? 'signup' : 'reset'} onToken={setCap} onError={s => setMsg({ t: 'err', s })} />}
          <button type="submit" disabled={busy} className="rt-btn rt-btn-primary w-full !py-3">{busy ? 'Memproses…' : mode === 'masuk' ? 'Masuk' : mode === 'daftar' ? 'Daftar' : 'Kirim tautan'}</button>
        </form>
        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {mode === 'masuk'
            ? <><button type="button" className="text-sky-800 underline" onClick={() => { setMode('daftar'); setMsg(null); }}>Belum punya akun? Daftar</button><button type="button" className="text-sky-800 underline" onClick={() => { setMode('lupa'); setMsg(null); }}>Lupa kata sandi</button></>
            : <button type="button" className="text-sky-800 underline" onClick={() => { setMode('masuk'); setMsg(null); }}>Kembali ke halaman masuk</button>}
        </div>
      </div>
    </section>
  );
}
