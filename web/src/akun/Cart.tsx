import { useEffect, useRef, useState } from 'react';
import { addToCart, batasMurid, getCart, ketTahunan, newKey, PERIODS, potonganTahun, priceOf, rp, rpc, saving, setCart, type CartItem, type Ent, type Me, type Order, type Period, type Plan } from './lib';
import { PlanInfo, SadiraInfo } from './Plans';

export function useCart(): CartItem[] {
  const [c, setC] = useState<CartItem[]>(getCart);
  useEffect(() => {
    const f = () => setC(getCart());
    window.addEventListener('edu-cart', f); window.addEventListener('storage', f);
    return () => { window.removeEventListener('edu-cart', f); window.removeEventListener('storage', f); };
  }, []);
  return c;
}

export function Catalog({ plans, pick, ent, onSadira, sadiraLabel = 'Pilih SADIRA PRO', sadiraPrice }: { plans: Plan[]; pick?: string; ent?: Ent; onSadira: () => void; sadiraLabel?: string; sadiraPrice?: number }) {
  const cart = useCart();
  const [msg, setMsg] = useState('');
  const card = (p: Plan) => {
    const inCart = cart.some(i => i.plan === p.code);
    const own = ent?.items?.find(i => i.plan === p.code && new Date(i.ends_at).getTime() > Date.now());
    return (
      <article key={p.code} id={'plan-' + p.code} className={`rt-card p-5 flex flex-col scroll-mt-4 ${pick === p.code ? 'ring-2 ring-amber-500' : own ? 'ring-2 ring-[#0369A1]' : ''}`}>
        {own && <p className="mb-2 text-xs font-semibold text-sky-900">Aktif{own.provisional ? ' sementara' : ''}</p>}
        <PlanInfo p={p} />
        <button type="button" className={`rt-btn w-full mt-auto ${inCart ? '' : 'rt-btn-primary'}`} style={{ marginTop: 16 }} disabled={inCart}
          onClick={() => setMsg(addToCart(plans, p.code))}>{inCart ? 'Sudah di keranjang' : own ? 'Perpanjang · tambah ke keranjang' : 'Tambah ke keranjang'}</button>
      </article>
    );
  };
  const bundles = plans.filter(p => p.kind !== 'app'), apps = plans.filter(p => p.kind === 'app');
  return (
    <div className="space-y-6">
      {msg && <p role="status" className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">{msg} <a href="#keranjang" className="underline font-semibold">Lihat keranjang</a></p>}
      <div>
        <h3 className="text-base font-semibold">Paket PRO Terintegrasi</h3>
        <p className="text-sm text-neutral-700 mb-3">Satu langganan, beberapa aplikasi, satu ruang kerja. Termasuk penyimpanan cloud dan fasilitas sinkronisasi sesuai batas paket.</p>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">{bundles.map(card)}</div>
      </div>
      <div>
        <h3 className="text-base font-semibold">Lisensi PRO per Aplikasi</h3>
        <p className="text-sm text-neutral-700 mb-3">Pilih aplikasi sesuai kebutuhan. Bayar hanya lisensi yang dipilih. Aplikasi lain tetap dapat digunakan melalui versi Free atau lisensi terpisah.</p>
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{apps.map(card)}</div>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <article id="plan-sadira" className={`rt-card p-5 flex flex-col ${pick === 'sadira' ? 'ring-2 ring-amber-500' : ''}`}>
          <SadiraInfo price={sadiraPrice} />
          <div className="mt-auto pt-4"><button type="button" className="rt-btn rt-btn-primary w-full" onClick={onSadira}>{sadiraLabel}</button></div>
        </article>
      </div>
    </div>
  );
}

export function CartView({ plans, me, onLogin, onDone }: { plans: Plan[]; me: Me | null; onLogin?: () => void; onDone?: (o: Order) => void }) {
  const cart = useCart();
  const [step, setStep] = useState<'cart' | 'checkout'>(() => window.location.hash === '#checkout' ? 'checkout' : 'cart');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [agree, setAgree] = useState(false);
  const key = useRef<{ sig: string; key: string }>({ sig: '', key: '' });
  const rows = cart.map(i => ({ i, p: plans.find(x => x.code === i.plan) })).filter((r): r is { i: CartItem; p: Plan } => !!r.p);
  const total = rows.reduce((n, r) => n + priceOf(r.p, r.i.period), 0);
  const hemat = saving(plans, cart);
  const upd = (code: string, patch: Partial<CartItem>) => setCart(cart.map(i => i.plan === code ? { ...i, ...patch } : i));
  const school = rows.find(r => r.p.seats > 1);
  const schools = me?.schools || [];
  useEffect(() => { if (school && !school.i.school_id && !school.i.school_name && schools[0]) upd(school.i.plan, { school_id: schools[0].school_id }); }, [school?.i.plan, schools.length]);

  const go = (s: 'cart' | 'checkout') => { setStep(s); setMsg(''); const h = s === 'checkout' ? '#checkout' : '#keranjang'; if (s === 'checkout') history.pushState({ edu: 1 }, '', h); else history.replaceState(history.state, '', h); };
  useEffect(() => {
    const f = () => setStep(window.location.hash === '#checkout' ? 'checkout' : 'cart');
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);

  async function pay() {
    if (!me) return onLogin?.();
    if (!agree) return setMsg('Centang persetujuan sebelum membuat tagihan.');
    if (school && !school.i.school_id && (school.i.school_name || '').trim().length < 3) return setMsg('Isi nama sekolah untuk paket sekolah.');
    const items = rows.map(({ i }) => ({ plan: i.plan, period: i.period, ...(i.school_id ? { school_id: i.school_id } : {}), ...(!i.school_id && i.school_name ? { school_name: i.school_name } : {}) }));
    const sig = JSON.stringify(items);
    if (key.current.sig !== sig) key.current = { sig, key: newKey() };
    setBusy(true); setMsg('');
    try {
      const o = await rpc<Order>('edu_checkout', { p_items: items, p_idempotency_key: key.current.key });
      setCart([]); key.current = { sig: '', key: '' }; onDone?.(o);
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  }

  if (!rows.length) return (
    <section id="keranjang" className="rt-card p-5 scroll-mt-4">
      <h2 className="text-lg font-semibold">Keranjang</h2>
      <p className="mt-2 text-sm text-neutral-700">Keranjang masih kosong. Pilih Paket PRO Terintegrasi atau Lisensi PRO per Aplikasi, lalu tekan <b>Tambah ke keranjang</b>.</p>
    </section>
  );

  return (
    <section id="keranjang" className="rt-card p-5 scroll-mt-4">
      <ol className="flex gap-2 text-xs font-mono uppercase tracking-wide" aria-label="Langkah pembelian">
        <li className={step === 'cart' ? 'rt-pill !bg-[#080B14] !text-white' : 'rt-pill'}>1 · Keranjang</li>
        <li className={step === 'checkout' ? 'rt-pill !bg-[#080B14] !text-white' : 'rt-pill'}>2 · Checkout</li>
        <li className="rt-pill">3 · Transfer</li>
      </ol>
      <h2 className="text-lg font-semibold mt-3">{step === 'cart' ? 'Keranjang' : 'Checkout'}</h2>
      <ul className="mt-3 divide-y divide-[#e5e0da]">
        {rows.map(({ i, p }) => (
          <li key={p.code} className="py-3 grid gap-2 sm:grid-cols-[1fr_auto_auto] sm:items-center">
            <div className="min-w-0">
              <p className="font-semibold">{p.name} <span className="rt-label">{p.kind === 'app' ? 'lisensi aplikasi' : p.seats > 1 ? p.seats + ' kursi pengguna' : 'terintegrasi'}</span></p>
              {batasMurid(p) && <p className="text-sm text-neutral-700">Hadir: {batasMurid(p).replace(/^./, c => c.toLowerCase())}</p>}
              {p.seats > 1 && step === 'checkout' && (
                <div className="mt-2 max-w-md">
                  <label htmlFor={'sk-' + p.code} className="text-sm font-medium">Sekolah</label>
                  {schools.length > 0 && (
                    <select id={'sk-' + p.code} className="rt-input mt-1" value={i.school_id || ''} onChange={e => upd(p.code, { school_id: e.target.value || undefined })}>
                      {schools.map(s => <option key={s.school_id} value={s.school_id}>{s.name}</option>)}
                      <option value="">Sekolah baru…</option>
                    </select>
                  )}
                  {!i.school_id && <input aria-label="Nama sekolah baru" className="rt-input mt-2" maxLength={120} placeholder="Nama sekolah, misalnya SMK Negeri 1 Contoh" value={i.school_name || ''} onChange={e => upd(p.code, { school_name: e.target.value })} />}
                </div>
              )}
            </div>
            {step === 'cart' ? (
              <label className="text-sm"><span className="sr-only">Periode {p.name}</span>
                <select className="rt-input" value={i.period} onChange={e => upd(p.code, { period: e.target.value as Period })}>
                  {PERIODS.map(x => <option key={x.id} value={x.id}>{x.label} · {rp(priceOf(p, x.id))}</option>)}
                </select>
              </label>
            ) : <span className="text-sm text-neutral-700">{PERIODS.find(x => x.id === i.period)?.label}</span>}
            <div className="flex items-center gap-3 justify-between sm:justify-end">
              <span className="font-semibold">{rp(priceOf(p, i.period))}{potonganTahun(p, i.period) > 0 && <span className="block text-xs font-normal text-neutral-700">Sudah dipotong {rp(potonganTahun(p, i.period))}</span>}</span>
              {step === 'cart' && <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={() => setCart(cart.filter(x => x.plan !== p.code))} aria-label={'Hapus ' + p.name}>Hapus</button>}
            </div>
          </li>
        ))}
      </ul>
      {rows.some(r => r.i.period === 'year') && <p className="text-sm text-neutral-700">{ketTahunan(plans, me)}</p>}
      {step === 'cart' && hemat && (
        <div className="mt-3 rt-card-sand p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm min-w-0">
            {hemat.diff >= 0
              ? <><b>Hemat {rp(hemat.diff)}/bulan:</b> {hemat.bundle.name} sudah mencakup {hemat.apps.map(a => a.name).join(', ')}{hemat.bundle.features.length > hemat.apps.length ? ' dan aplikasi lain' : ''}.</>
              : <><b>Hanya +{rp(-hemat.diff)}/bulan:</b> {hemat.bundle.name} mencakup {hemat.apps.map(a => a.name).join(', ')} dan aplikasi lain.</>}
          </p>
          <button type="button" className="rt-btn rt-btn-sm" onClick={() => { const per = rows.find(r => hemat.apps.some(x => x.code === r.p.code))?.i.period || 'quarter'; setCart([...cart.filter(i => !hemat.apps.some(a => a.code === i.plan)), { plan: hemat.bundle.code, period: per }]); }}>Ganti dengan {hemat.bundle.name}</button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e0da] pt-3">
        <p className="text-sm text-neutral-700">Subtotal <span className="text-xl font-semibold text-neutral-900 ml-1">{rp(total)}</span><span className="block text-xs">Ditambah kode unik tiga angka agar transfer mudah dicocokkan.</span></p>
        {step === 'cart'
          ? <button type="button" className="rt-btn rt-btn-primary" onClick={() => me ? go('checkout') : onLogin?.()}>{me ? 'Lanjut ke checkout' : 'Masuk untuk checkout'}</button>
          : <button type="button" className="rt-btn" onClick={() => go('cart')}>Ubah keranjang</button>}
      </div>
      {step === 'checkout' && (
        <div className="mt-4 rt-card-sand p-4 space-y-3">
          <p className="text-sm"><b>Metode pembayaran:</b> transfer Bank Mandiri ke rekening admin Rutusdev Edu, satu transfer untuk seluruh keranjang.</p>
          {me?.sementara_habis
            ? <p className="text-sm text-neutral-700">Setelah Anda menekan <b>Saya sudah transfer</b>, admin mencocokkan mutasi. Masa aktif dan kuota penuh berlaku setelah transfer diverifikasi. Akses sementara 7 hari tidak diberikan lagi karena sudah pernah dipakai pada tagihan yang belum disetujui.</p>
            : <p className="text-sm text-neutral-700">Setelah Anda menekan <b>Saya sudah transfer</b>, aplikasi di keranjang langsung terbuka di ruang kerja selama 7 hari dengan batas rendah (5 cadangan, 100 MB, 100 kiriman murid) sambil admin mencocokkan mutasi. Setelah diverifikasi, masa aktif dan kuota penuh berlaku. Bila transfer tidak ditemukan, akses sementara dicabut.</p>}
          <label className="flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>Saya memahami ketentuan di atas serta <a className="underline" href="/terms/" target="_blank" rel="noopener">ketentuan penggunaan</a>.</span></label>
          {msg && <p role="alert" className="text-sm text-red-800">{msg}</p>}
          <button type="button" className="rt-btn rt-btn-primary w-full !py-3 !whitespace-normal" disabled={busy} onClick={pay}>{busy ? 'Membuat tagihan…' : `Buat tagihan ${rp(total)} + kode unik`}</button>
        </div>
      )}
    </section>
  );
}
