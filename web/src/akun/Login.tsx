import { useRef, useState } from 'react';
import { db, friendly, SITE_KEY } from './lib';
import { TurnstileWidget, type TurnstileHandle } from './Turnstile';

type Mode = 'masuk' | 'daftar' | 'lupa';

const TEXT: Record<Mode, { title: string; sub: string; submit: string; side: string; sideText: string; sideBtn: string; sideMode: Mode }> = {
  masuk: { title: 'Masuk ke Akun Rutusdev Edu', sub: 'Satu akun untuk paket PRO, ruang kerja aplikasi, Hadir, dan SADIRA PRO.', submit: 'Masuk', side: 'Belum punya akun?', sideText: 'Daftar sekali, lalu pilih paket. Aplikasi yang dibayar langsung terbuka di ruang kerja akun.', sideBtn: 'Daftar sekarang', sideMode: 'daftar' },
  daftar: { title: 'Buat akun guru', sub: 'Satu akun untuk semua aplikasi PRO. Paket dipilih dan dibayar setelah masuk.', submit: 'Daftar', side: 'Sudah punya akun?', sideText: 'Masuk untuk membuka ruang kerja dan melanjutkan pembayaran paket.', sideBtn: 'Masuk', sideMode: 'masuk' },
  lupa: { title: 'Pulihkan kata sandi', sub: 'Masukkan email akun. Tautan untuk membuat kata sandi baru dikirim bila email terdaftar.', submit: 'Kirim tautan pemulihan', side: 'Ingat kata sandi?', sideText: 'Kembali ke halaman masuk dan lanjutkan ke ruang kerja.', sideBtn: 'Masuk', sideMode: 'masuk' },
};

function Pass({ id, value, onChange, auto, label, help }: { id: string; value: string; onChange: (v: string) => void; auto: string; label: string; help?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="au-field">
      <label htmlFor={id}>{label}</label>
      <div className="au-pass">
        <input id={id} type={show ? 'text' : 'password'} autoComplete={auto} maxLength={72} value={value} onChange={e => onChange(e.target.value)} />
        <button type="button" className="au-eye" aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={show} aria-controls={id} onClick={() => setShow(!show)}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
        </button>
      </div>
      {help && <p className="au-help">{help}</p>}
    </div>
  );
}

export function Login({ notice, note }: { notice?: string; note?: string }) {
  const [mode, setMode] = useState<Mode>('masuk');
  const [swap, setSwap] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [agree, setAgree] = useState(false);
  const [cap, setCap] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(notice ? { t: 'err', s: notice } : null);
  const ts = useRef<TurnstileHandle>(null);
  const back = window.location.origin + '/akun/';
  const t = TEXT[mode];

  const go = (m: Mode) => { setMode(m); setSwap(true); setMsg(null); setPass(''); setPass2(''); setCap(null); };

  async function google() {
    if (mode === 'daftar' && !agree) return setMsg({ t: 'err', s: 'Setujui ketentuan penggunaan untuk mendaftar.' });
    setBusy(true); setMsg(null);
    const { error } = await db().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
    if (error) { setMsg({ t: 'err', s: friendly(error.message) }); setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const em = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setMsg({ t: 'err', s: 'Masukkan email yang valid.' });
    if (mode === 'daftar' && name.trim().length < 3) return setMsg({ t: 'err', s: 'Isi nama lengkap guru.' });
    if (mode === 'masuk' && !pass) return setMsg({ t: 'err', s: 'Isi kata sandi.' });
    if (mode === 'daftar' && pass.length < 10) return setMsg({ t: 'err', s: 'Kata sandi minimal 10 karakter.' });
    if (mode === 'daftar' && pass !== pass2) return setMsg({ t: 'err', s: 'Ulangi kata sandi dengan isi yang sama.' });
    if (mode === 'daftar' && !agree) return setMsg({ t: 'err', s: 'Setujui ketentuan penggunaan untuk mendaftar.' });
    if (SITE_KEY && !cap) return setMsg({ t: 'err', s: 'Selesaikan verifikasi keamanan terlebih dahulu.' });
    setBusy(true); setMsg(null);
    const options = SITE_KEY && cap ? { captchaToken: cap } : {};
    try {
      if (mode === 'masuk') {
        const { error } = await db().auth.signInWithPassword({ email: em, password: pass, options });
        if (error) throw error;
      } else if (mode === 'daftar') {
        const { data, error } = await db().auth.signUp({ email: em, password: pass, options: { ...options, emailRedirectTo: back, data: { display_name: name.trim().slice(0, 80) } } });
        if (error) throw error;
        if (!data.session) setMsg({ t: 'ok', s: 'Periksa email Anda dan buka tautan konfirmasi, lalu masuk.' });
      } else {
        const { error } = await db().auth.resetPasswordForEmail(em, { ...options, redirectTo: back });
        if (error) throw error;
        setMsg({ t: 'ok', s: 'Jika email terdaftar, tautan pemulihan sudah dikirim.' });
      }
    } catch (err) {
      setMsg({ t: 'err', s: friendly(err instanceof Error ? err.message : String(err)) });
    } finally {
      setBusy(false); setCap(null); ts.current?.reset();
    }
  }

  return (
    <section id="masuk" className="scroll-mt-4">
      <div className={`au-auth${mode === 'daftar' ? ' flip' : ''}${swap ? ' swap' : ''}`} key={mode} aria-label={t.title}>
        <div className="au-form">
          <img className="au-mark" src="/logo-mark.svg" width={44} height={44} alt="" />
          <h2 className="au-title">{t.title}</h2>
          <p className="au-sub">{t.sub}</p>
          {note && <p className="au-note">{note}</p>}
          {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={msg.t === 'err' ? 'au-msg err' : 'au-msg ok'}>{msg.s}</p>}
          <form onSubmit={submit} noValidate>
            {mode === 'daftar' && <div className="au-field"><label htmlFor="nm">Nama lengkap guru</label><input id="nm" autoComplete="name" maxLength={80} value={name} onChange={e => setName(e.target.value)} /></div>}
            <div className="au-field"><label htmlFor="em">Email</label><input id="em" type="email" autoComplete="email" maxLength={200} placeholder="nama@sekolah.sch.id" value={email} onChange={e => setEmail(e.target.value)} /></div>
            {mode !== 'lupa' && <Pass id="pw" label="Kata sandi" value={pass} onChange={setPass} auto={mode === 'daftar' ? 'new-password' : 'current-password'} help={mode === 'daftar' ? 'Minimal 10 karakter. Jangan memakai kata sandi akun lain.' : undefined} />}
            {mode === 'daftar' && <Pass id="pw2" label="Ulangi kata sandi" value={pass2} onChange={setPass2} auto="new-password" />}
            {mode === 'daftar' && (
              <label className="au-check" htmlFor="agree">
                <input id="agree" type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} />
                <span>Saya menyetujui <a href="/terms/" target="_blank" rel="noopener">ketentuan penggunaan</a> dan <a href="/privacy/" target="_blank" rel="noopener">kebijakan privasi</a>.</span>
              </label>
            )}
            {SITE_KEY && <div className="au-ts"><TurnstileWidget ref={ts} siteKey={SITE_KEY} action={mode === 'masuk' ? 'login' : mode === 'daftar' ? 'signup' : 'reset'} onToken={setCap} onError={s => setMsg({ t: 'err', s })} /></div>}
            <button type="submit" className="au-btn au-primary" disabled={busy || (!!SITE_KEY && !cap)}>{busy ? 'Memproses…' : t.submit}</button>
            {SITE_KEY && !cap && <p className="au-help center">Selesaikan verifikasi keamanan untuk melanjutkan.</p>}
          </form>
          {mode !== 'lupa' && <>
            <p className="au-help center">atau</p>
            <button type="button" className="au-btn" onClick={google} disabled={busy}>Lanjutkan dengan Google</button>
          </>}
          {mode === 'masuk' && <p className="au-link"><button type="button" onClick={() => go('lupa')}>Lupa kata sandi?</button></p>}
        </div>
        <div className="au-side">
          <img className="au-mark" src="/logo-mark-dark.svg" width={44} height={44} alt="" />
          <h2>{t.side}</h2>
          <p>{t.sideText}</p>
          <button type="button" className="au-ghost" onClick={() => go(t.sideMode)}>{t.sideBtn}</button>
        </div>
      </div>
    </section>
  );
}
