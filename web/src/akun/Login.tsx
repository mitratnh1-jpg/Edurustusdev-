import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { db, friendly, GOOGLE_ID, SITE_KEY } from './lib';
import { GoogleButton } from './Google';
import { TurnstileWidget, type TurnstileHandle } from './Turnstile';
import { isApp } from '../lib/appMode';
import { KonfirmasiEmail } from './KonfirmasiEmail';

type Mode = 'masuk' | 'daftar' | 'lupa';

const TEXT: Record<Mode, { title: string; sub: string; submit: string; side: string; sideText: string; sideBtn: string; sideMode: Mode }> = {
  masuk: { title: 'Masuk ke Akun Rutusdev Edu', sub: 'Satu akun untuk PRO Gratis, paket berbayar, ruang kerja aplikasi, Hadir, dan SADIRA PRO.', submit: 'Masuk', side: 'Belum punya akun?', sideText: 'Daftar sekali; PRO Gratis langsung aktif untuk email sch.id dan belajar.id. Upgrade ke paket berbayar kapan saja dari dasbor.', sideBtn: 'Daftar sekarang', sideMode: 'daftar' },
  daftar: { title: 'Buat akun guru', sub: 'PRO Gratis langsung aktif untuk email sch.id dan belajar.id yang terverifikasi. Email lain aktif setelah mengisi nama sekolah. Paket berbayar bisa langsung dipilih dan dibayar di dasbor setelah masuk.', submit: 'Daftar', side: 'Sudah punya akun?', sideText: 'Masuk untuk membuka ruang kerja, melihat kuota, dan melanjutkan pembayaran paket.', sideBtn: 'Masuk', sideMode: 'masuk' },
  lupa: { title: 'Pulihkan kata sandi', sub: 'Masukkan email akun. Tautan untuk membuat kata sandi baru dikirim bila email terdaftar.', submit: 'Kirim tautan pemulihan', side: 'Ingat kata sandi?', sideText: 'Kembali ke halaman masuk dan lanjutkan ke ruang kerja.', sideBtn: 'Masuk', sideMode: 'masuk' },
};

const APP_TEXT: Partial<Record<Mode, { sub: string; sideText: string }>> = {
  masuk: { sub: 'Satu akun untuk Hadir dan modul mengajar Rutusdev Edu.', sideText: 'Daftar sekali dengan email sekolah atau email lain; akses mengikuti hak akses akun.' },
  daftar: { sub: 'Akses gratis langsung aktif untuk email sch.id dan belajar.id yang terverifikasi. Email lain aktif setelah mengisi nama sekolah.', sideText: 'Masuk untuk membuka Hadir dan melihat kuota akun.' },
};

const LUNCUR = { duration: 1400, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'both' as const };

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

export function Login({ notice, note, info }: { notice?: string; note?: string; info?: string }) {
  const [mode, setMode] = useState<Mode>('masuk');
  const [swap, setSwap] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [pass2, setPass2] = useState('');
  const [agree, setAgree] = useState(false);
  const [cap, setCap] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(notice ? { t: 'err', s: notice } : info ? { t: 'ok', s: info } : null);
  const [gis, setGis] = useState(!!GOOGLE_ID);
  const [gisKey, setGisKey] = useState(0);
  const [tunggu, setTunggu] = useState<string | null>(null);
  const ts = useRef<TurnstileHandle>(null);
  const back = window.location.origin + '/akun/';
  useEffect(() => { if (notice) setMsg({ t: 'err', s: notice }); }, [notice]);
  useEffect(() => { if (notice) box.current?.querySelector('[role=alert]')?.scrollIntoView({ block: 'center' }); }, [notice]);
  const t = isApp() ? { ...TEXT[mode], ...APP_TEXT[mode] } : TEXT[mode];

  const box = useRef<HTMLElement>(null);
  const prev = useRef<{ x: number; y: number; h: number; r: string } | null>(null);
  const sibuk = useRef(false);
  const pos = () => {
    const a = box.current?.querySelector<HTMLElement>('.au-auth'), s = a?.querySelector<HTMLElement>('.au-side');
    if (!a || !s) return null;
    const ra = a.getBoundingClientRect(), rs = s.getBoundingClientRect();
    return { a, s, f: a.querySelector<HTMLElement>('.au-form'), x: rs.left - ra.left, y: rs.top - ra.top, h: ra.height, top: ra.top, lebar: rs.width < ra.width * .75, r: getComputedStyle(s).borderRadius };
  };
  useLayoutEffect(() => {
    const p = prev.current;
    prev.current = null;
    const n = p && pos();
    if (!p || !n || typeof n.s.animate !== 'function') return;
    const geser = { duration: 820, easing: 'cubic-bezier(.5,0,.1,1)' };
    const muncul = { duration: 420, delay: 360, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' as const };
    const dx = p.x - n.x, dy = p.y - n.y;
    if (dx || dy) n.s.animate([{ transform: `translate(${dx}px, ${dy}px)`, borderRadius: p.r }, { transform: 'none', borderRadius: n.r }], geser);
    if (Math.abs(p.h - n.h) > 1) {
      n.a.animate([{ height: p.h + 'px' }, { height: n.h + 'px' }], geser);
      if (n.lebar) n.s.animate([{ height: p.h - 2 + 'px' }, { height: n.h - 2 + 'px' }], geser);
    }
    for (const el of Array.from(n.s.children)) el.animate([{ opacity: 0 }, { opacity: 1 }], { ...muncul, delay: 240 });
    const arah = n.lebar ? `translateX(${dx > 0 ? -20 : 20}px)` : `translateY(${dy > 0 ? -20 : 20}px)`;
    n.f?.animate([{ opacity: 0, transform: arah }, { opacity: 1, transform: 'none' }], muncul);
    if (n.top < 0) box.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [mode]);
  const ganti = (m: Mode, css = false) => { setMode(m); setSwap(css); setTunggu(null); setMsg(null); setPass(''); setPass2(''); setCap(null); };
  const letak = () => {
    const p = box.current?.querySelector('.au-side'), f = box.current?.querySelector('.au-form');
    return p && f ? { panel: p.getBoundingClientRect(), isi: f.getBoundingClientRect(), sudut: getComputedStyle(p).borderRadius } : null;
  };
  const luncur = (m: Mode) => {
    const akar = document.documentElement, dari = letak(), pindah = (m === 'daftar') !== (mode === 'daftar');
    if (!dari) return ganti(m);
    const jalan: Animation[] = [];
    sibuk.current = true;
    akar.classList.add('au-geser');
    const alih = document.startViewTransition(() => {
      flushSync(() => ganti(m));
      akar.classList.add('au-tiba');
      if ((box.current?.getBoundingClientRect().top ?? 0) < 0) box.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    alih.ready.then(() => {
      const ke = letak();
      if (!ke) return;
      const gerak = (bagian: string, langkah: Keyframe[], waktu: KeyframeAnimationOptions = {}) => { jalan.push(akar.animate(langkah, { ...LUNCUR, ...waktu, pseudoElement: `::view-transition-${bagian}` })); };
      const geser = (bagian: string, a: number, b: number) => gerak(bagian, [{ translate: `0 ${a}px` }, { translate: `0 ${b}px` }]);
      const pudar = (bagian: string, a: number, b: number, delay: number, duration: number) => gerak(bagian, [{ opacity: a }, { opacity: b }], { delay, duration, easing: 'ease-in-out' });
      geser('group(au-panel)', dari.panel.top - ke.panel.top, 0);
      gerak('group(au-panel)', [{ height: `${dari.panel.height}px`, borderRadius: dari.sudut }, { height: `${ke.panel.height}px`, borderRadius: ke.sudut }]);
      pudar('old(au-panel)', 1, 0, 180, 380);
      pudar('new(au-panel)', 0, 1, 500, 480);
      if (!pindah) {
        pudar('old(au-lama)', 1, 0, 0, 420);
        pudar('new(au-baru)', 0, 1, 340, 620);
        return;
      }
      const awal = dari.panel.top + dari.panel.height / 2, akhir = ke.panel.top + ke.panel.height / 2;
      const tinggi = 2 * (dari.isi.height + ke.isi.height), turun = m === 'daftar';
      const tirai = (nama: string, gambar: string, atas: number, dibawah: boolean) => {
        const naik = atas + (dibawah ? 0 : tinggi);
        gerak(`group(${nama})`, [{ height: `${tinggi}px` }, { height: `${tinggi}px` }]);
        geser(`group(${nama})`, awal - naik, akhir - naik);
        geser(`${gambar}(${nama})`, naik - awal, naik - akhir);
      };
      tirai('au-lama', 'old', dari.isi.top, turun);
      tirai('au-baru', 'new', ke.isi.top, !turun);
      pudar('old(au-lama)', 1, 0, 850, 450);
      pudar('new(au-baru)', 0, 1, 0, 450);
    }).catch(() => {});
    alih.finished.catch(() => {}).then(() => { jalan.forEach(a => a.cancel()); akar.classList.remove('au-geser', 'au-tiba'); sibuk.current = false; });
  };
  const go = (m: Mode) => {
    if (sibuk.current) return;
    const sempit = window.matchMedia('(max-width: 720px)').matches;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return ganti(m);
    if (!isApp() && !sempit) return ganti(m, true);
    window.getSelection()?.removeAllRanges();
    if (sempit && typeof document.startViewTransition === 'function') return luncur(m);
    const c = pos();
    if (!c || typeof c.s.animate !== 'function') return ganti(m);
    sibuk.current = true;
    for (const el of [c.f, ...Array.from(c.s.children)]) el?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out', fill: 'forwards' });
    window.setTimeout(() => {
      const k = pos();
      prev.current = k && { x: k.x, y: k.y, h: k.h, r: k.r };
      sibuk.current = false;
      ganti(m);
    }, 130);
  };

  async function google() {
    if (mode === 'daftar' && !agree) return setMsg({ t: 'err', s: 'Setujui ketentuan penggunaan untuk mendaftar.' });
    setBusy(true); setMsg(null);
    const { error } = await db().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back } });
    if (error) { setMsg({ t: 'err', s: friendly(error.message) }); setBusy(false); }
  }

  async function googleToken(token: string, nonce: string) {
    if (mode === 'daftar' && !agree) { setGisKey(k => k + 1); return setMsg({ t: 'err', s: 'Setujui ketentuan penggunaan untuk mendaftar.' }); }
    setBusy(true); setMsg(null);
    const { error } = await db().auth.signInWithIdToken({ provider: 'google', token, nonce });
    if (error) { setMsg({ t: 'err', s: friendly(error.message) }); setGisKey(k => k + 1); }
    setBusy(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const em = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) return setMsg({ t: 'err', s: 'Masukkan email yang valid.' });
    if (mode === 'daftar' && em.split('@')[0].includes('+')) return setMsg({ t: 'err', s: 'Pakai alamat email utama tanpa tanda +.' });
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
        if (!data.session) { setTunggu(em); setPass(''); setPass2(''); }
      } else {
        const { error } = await db().auth.resetPasswordForEmail(em, { ...options, redirectTo: back });
        if (error) throw error;
        setMsg({ t: 'ok', s: 'Jika email terdaftar, tautan pemulihan sudah dikirim.' });
      }
    } catch (err) {
      const s = err instanceof Error ? err.message : String(err);
      if (mode === 'masuk' && s.toLowerCase().includes('email not confirmed')) { setTunggu(em); setPass(''); }
      else setMsg({ t: 'err', s: friendly(s) });
    } finally {
      setBusy(false); setCap(null); ts.current?.reset();
    }
  }

  const gBtn = gis
              ? <GoogleButton key={gisKey} clientId={GOOGLE_ID} text={mode === 'daftar' ? 'signup_with' : 'continue_with'} onToken={googleToken} onFail={() => setGis(false)} />
              : <button type="button" className="au-btn au-google" onClick={google} disabled={busy}><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>Lanjutkan dengan Google</span></button>;
  return (
    <section id="masuk" ref={box} className="scroll-mt-20">
      <div className={`au-auth${mode === 'daftar' ? ' flip' : ''}${swap ? ' swap' : ''}`} key={mode} aria-label={t.title}>
        <div className="au-form">
          <img className="au-mark" src="/logo-mark.svg" width={44} height={44} alt="" />
          <h2 className="au-title">{t.title}</h2>
          <p className="au-sub">{t.sub}</p>
          {note && <p className="au-note">{note}</p>}
          {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={msg.t === 'err' ? 'au-msg err' : 'au-msg ok'}>{msg.s}</p>}
          {mode === 'daftar' && <>
            {gBtn}
            <p className="au-help center">Paling cepat dengan Google, tanpa email konfirmasi. Daftar dengan email perlu konfirmasi lewat kotak masuk:</p>
          </>}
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
          {mode === 'masuk' && <>
            <p className="au-help center">atau</p>
            {gBtn}
            <p className="au-help center">Dengan melanjutkan memakai Google, Anda menyetujui <a href="/terms/" target="_blank" rel="noopener">ketentuan penggunaan</a> dan <a href="/privacy/" target="_blank" rel="noopener">kebijakan privasi</a>.</p>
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
      {tunggu && <KonfirmasiEmail email={tunggu} back={back} onMasuk={() => { if (mode === 'masuk') setTunggu(null); else go('masuk'); }} onGanti={() => { setTunggu(null); setEmail(''); }} onTutup={() => setTunggu(null)} />}
    </section>
  );
}
