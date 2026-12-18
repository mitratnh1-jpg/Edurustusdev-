import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { apiJson, tgl } from './lib';

export const PLAY = 'https://play.google.com/billing';

type Product = { id: string; plan: string; name: string; billing: 'auto' | 'prepaid'; base_plan?: string | null; students_cap?: number | null; submissions_month?: number; storage_mb?: number };
type Mine = { product: string; name: string; state: string; auto_renew: boolean; billing?: 'auto' | 'prepaid'; ends_at: string | null; test: boolean };
type Config = { on: boolean; package?: string; products: Product[]; mine: Mine[] };
type Detail = { itemId: string; title: string; description?: string; price: { currency: string; value: string }; subscriptionPeriod?: string; freeTrialPeriod?: string; introductoryPrice?: { currency: string; value: string }; introductoryPricePeriod?: string };
type Goods = { getDetails(ids: string[]): Promise<Detail[]>; listPurchases(): Promise<{ itemId: string; purchaseToken: string }[]> };
type GoodsWin = Window & { getDigitalGoodsService?: (m: string) => Promise<Goods> };

const STATE: Record<string, string> = { active: 'Aktif', grace: 'Masa tenggang pembayaran', canceled: 'Dibatalkan, aktif sampai akhir periode', on_hold: 'Ditahan: pembayaran gagal', paused: 'Dijeda', expired: 'Berakhir', revoked: 'Dicabut', pending: 'Menunggu pembayaran' };

export function periode(p?: string): string {
  const m = /^P(\d+)([DWMY])$/.exec(p || '');
  if (!m) return '';
  const n = Number(m[1]), u = { D: 'hari', W: 'minggu', M: 'bulan', Y: 'tahun' }[m[2] as 'D' | 'W' | 'M' | 'Y'];
  return n === 1 ? u : `${n} ${u}`;
}

export function harga(p?: { currency: string; value: string }): string {
  if (!p) return '';
  const v = Number(p.value);
  if (!Number.isFinite(v)) return '';
  try { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: p.currency, maximumFractionDigits: p.currency === 'IDR' ? 0 : 2 }).format(v); } catch { return `${p.currency} ${p.value}`; }
}

async function goods(): Promise<Goods | null> {
  const w = window as GoodsWin;
  if (typeof w.getDigitalGoodsService !== 'function' || typeof window.PaymentRequest !== 'function') return null;
  try { return await w.getDigitalGoodsService(PLAY); } catch { return null; }
}

function rapi(c: Partial<Config> | null): Config {
  return { ...(c || {}), on: !!c?.on, products: Array.isArray(c?.products) ? c.products : [], mine: Array.isArray(c?.mine) ? c.mine : [] } as Config;
}

async function verify(token: string, product?: string, intent?: string) {
  return apiJson<{ ok: boolean; access: boolean; state: string }>('play/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token, product, intent }) });
}

function Inti({ reload, paid, email }: { reload: () => Promise<void> | void; paid: boolean; email?: string }) {
  const [cfg, setCfg] = useState<Config | null>(null);
  const [svc, setSvc] = useState<Goods | null | undefined>(undefined);
  const [items, setItems] = useState<Detail[]>([]);
  const [busy, setBusy] = useState('');
  const [tanya, setTanya] = useState('');
  const muat = useRef(reload);
  muat.current = reload;
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);

  const load = useCallback(async () => {
    setMsg(null);
    const c = rapi(await apiJson<Config>('play/config').catch(() => null));
    setCfg(c);
    if (!c.on || !c.products.length) return;
    const s = await goods(); setSvc(s);
    if (!s) return;
    const d = await s.getDetails(c.products.map(p => p.id)).catch(() => [] as Detail[]);
    setItems(d);
    if (!sessionStorage.getItem('edu.play.pulih')) {
      sessionStorage.setItem('edu.play.pulih', '1');
      const list = await s.listPurchases().catch(() => []);
      let got = false;
      for (const x of list.slice(0, 5)) { const r = await verify(x.purchaseToken, x.itemId).catch(() => null); if (r?.access) got = true; }
      if (got) { await muat.current(); const c2 = await apiJson<Config>('play/config').catch(() => null); if (c2) setCfg(rapi(c2)); }
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (!cfg || (!cfg.on && !cfg.mine.length)) return null;

  const buy = async (p: Product) => {
    setTanya(''); setBusy(p.id); setMsg(null);
    try {
      const niat = await apiJson<{ ok: boolean; intent: string }>('play/intent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ product: p.id }) });
      const req = new PaymentRequest([{ supportedMethods: PLAY, data: { sku: p.id } }], { total: { label: 'Total', amount: { currency: 'IDR', value: '0' } } });
      const res = await req.show();
      const token = String((res.details as { purchaseToken?: string })?.purchaseToken || '');
      let r: { access: boolean; state: string } | null = null;
      try { r = token ? await verify(token, p.id, niat.intent) : null; } catch (x) { await res.complete('fail'); throw x; }
      await res.complete(r ? 'success' : 'fail');
      if (r?.access) { setMsg({ ok: true, t: 'Pembayaran berhasil diverifikasi. Paket akun Anda sudah aktif.' }); await reload(); }
      else if (r?.state === 'pending') setMsg({ ok: true, t: 'Pembayaran sedang diproses Google Play. Paket aktif otomatis setelah pembayaran selesai.' });
      else setMsg({ ok: false, t: 'Pembayaran belum bisa diverifikasi. Bila Google Play sudah menagih, buka halaman ini lagi untuk memulihkan pembelian.' });
      const c2 = await apiJson<Config>('play/config').catch(() => null); if (c2) setCfg(rapi(c2));
    } catch (x) {
      const n = x instanceof DOMException ? x.name : '';
      if (n !== 'AbortError') setMsg({ ok: false, t: x instanceof Error && n !== 'NotSupportedError' ? x.message : 'Pembelian lewat Google Play sementara tidak tersedia. Coba lagi.' });
    } finally { setBusy(''); }
  };

  const restore = async () => {
    if (!svc) return;
    setBusy('pulih'); setMsg(null);
    try {
      const list = await svc.listPurchases();
      let got = 0;
      for (const x of list.slice(0, 5)) { const r = await verify(x.purchaseToken, x.itemId).catch(() => null); if (r?.access) got++; }
      setMsg(got ? { ok: true, t: 'Pembelian dipulihkan. Paket akun Anda aktif.' } : { ok: false, t: 'Tidak ada langganan aktif di akun Google Play perangkat ini.' });
      if (got) await reload();
      const c2 = await apiJson<Config>('play/config').catch(() => null); if (c2) setCfg(rapi(c2));
    } catch { setMsg({ ok: false, t: 'Pemulihan pembelian sementara tidak tersedia. Coba lagi.' }); } finally { setBusy(''); }
  };

  const prabayar = paid && cfg.mine.some(m => m.billing === 'prepaid' && (m.state === 'active' || m.state === 'canceled') && !!m.ends_at && Date.parse(m.ends_at) > Date.now());
  const manage = (sku: string) => `https://play.google.com/store/account/subscriptions?sku=${encodeURIComponent(sku)}&package=${encodeURIComponent(cfg.package || '')}`;
  const shown = cfg.products.map(p => ({ p, d: items.find(x => x.itemId === p.id) })).filter(x => !!x.d) as { p: Product; d: Detail }[];

  return (
    <section className="rt-card p-4 sm:p-5 mt-4" aria-labelledby="play-judul" data-play>
      <h2 id="play-judul" className="text-lg font-semibold">Paket dan langganan</h2>
      {cfg.mine.length > 0 && (
        <ul className="mt-3 grid gap-2">
          {cfg.mine.slice(0, 3).map((m, i) => (
            <li key={i} className="rt-card-sand p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2"><b>{m.name}</b><span className="text-xs border rounded px-2 py-0.5 border-[#e5e0da] bg-white">{STATE[m.state] || m.state}</span></div>
              {m.ends_at && <p className="mt-1 text-neutral-700">{m.auto_renew && (m.state === 'active' || m.state === 'grace') ? 'Diperpanjang otomatis pada' : 'Aktif sampai'} {tgl(m.ends_at)}{m.test ? ' (pembelian uji)' : ''}</p>}
              <a className="rt-btn rt-btn-sm w-full mt-2" href={manage(m.product)} target="_blank" rel="noopener noreferrer">{m.billing === 'prepaid' ? 'Lihat di Google Play' : 'Kelola atau batalkan di Google Play'}</a>
            </li>
          ))}
        </ul>
      )}
      {cfg.on && (!paid || prabayar) && (svc === null ? (
        <div className="mt-3 text-sm">
          <p className="text-neutral-700">Pembelian lewat Google Play sementara tidak tersedia di perangkat ini. Pastikan aplikasi dipasang dari Google Play.</p>
          <button type="button" className="rt-btn rt-btn-sm w-full mt-2" onClick={() => load()}>Coba lagi</button>
        </div>
      ) : svc === undefined && cfg.products.length ? <div className="mt-3 h-24 rounded-lg bg-neutral-100 animate-pulse" aria-hidden="true" /> : (
        <ul className="mt-3 grid gap-3">
          {shown.map(({ p, d }) => {
            const per = periode(d.subscriptionPeriod), trial = periode(d.freeTrialPeriod), intro = d.introductoryPrice ? harga(d.introductoryPrice) : '';
            return (
              <li key={p.id} className="rt-card-sand p-4 text-sm" data-produk={p.id}>
                <p className="font-semibold text-base">{d.title || p.name}</p>
                <p className="mt-1 text-2xl font-semibold leading-none">{harga(d.price)}<span className="text-sm font-normal text-neutral-600">{per ? ` / ${per}` : ''}</span></p>
                <ul className="mt-2 list-disc pl-5 text-neutral-800">
                  <li>Hadir dan lima modul mengajar dalam satu akun guru{p.students_cap ? `, hingga ${p.students_cap} murid` : ''}.</li>
                  <li>Cadangan cloud, pengumpul hasil, dan penyimpanan berkas.</li>
                </ul>
                <p className="mt-2 text-neutral-700">
                  {p.billing === 'auto'
                    ? `Langganan diperpanjang otomatis${per ? ` setiap ${per}` : ''} sebesar ${harga(d.price)} sampai dibatalkan. Batalkan kapan saja di Google Play.`
                    : `Prabayar: dibayar sekali di muka${per ? ` untuk ${/^\d/.test(per) ? per : '1 ' + per}` : ''}. Tidak diperpanjang otomatis dan tidak ada tagihan berulang. Akses berakhir pada tanggal yang tertera; perpanjang sendiri bila masih dibutuhkan.`}
                  {trial ? ` Uji coba gratis ${trial}; tagihan pertama ${harga(d.price)} setelah uji coba berakhir kecuali dibatalkan sebelumnya.` : ''}
                  {intro && d.introductoryPricePeriod ? ` Harga awal ${intro} untuk ${periode(d.introductoryPricePeriod)} pertama, lalu ${harga(d.price)}.` : ''}
                </p>
                {tanya === p.id ? (
                  <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50 p-3" data-konfirmasi>
                    <p className="text-sky-950">Paket akan dihubungkan ke akun <b className="break-all">{email || 'yang sedang masuk'}</b>. Pembelian tidak dipindahkan otomatis ke akun lain. Pastikan ini akun Hadir Anda.</p>
                    <div className="mt-2 grid gap-2">
                      <button type="button" className="rt-btn rt-btn-primary w-full" disabled={!!busy} onClick={() => buy(p)}>Ya, lanjut ke Google Play</button>
                      <button type="button" className="rt-btn w-full" onClick={() => setTanya('')}>Batal</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" className="rt-btn rt-btn-primary w-full mt-3" disabled={!!busy} onClick={() => { setMsg(null); setTanya(p.id); }}>{busy === p.id ? 'Memproses…' : prabayar ? 'Perpanjang lewat Google Play' : p.billing === 'auto' ? 'Berlangganan lewat Google Play' : 'Beli lewat Google Play'}</button>
                )}
              </li>
            );
          })}
        </ul>
      ))}
      {cfg.on && svc && <button type="button" className="rt-btn rt-btn-sm w-full mt-3" disabled={!!busy} onClick={restore}>{busy === 'pulih' ? 'Memeriksa…' : 'Pulihkan pembelian'}</button>}
      {msg && <p role="status" className={`mt-3 rounded-lg border px-3 py-2 text-sm ${msg.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>{msg.t}</p>}
      <p className="mt-3 text-xs text-neutral-600">Pembayaran diproses Google Play. Rutusdev Edu tidak menerima data kartu atau rekening. Paket prabayar berakhir sendiri pada tanggalnya. Untuk langganan yang diperpanjang otomatis, menghapus aplikasi atau akun tidak membatalkan langganan; batalkan di Google Play.</p>
    </section>
  );
}

class Aman extends Component<{ children: ReactNode }, { gagal: boolean }> {
  state = { gagal: false };
  static getDerivedStateFromError() { return { gagal: true }; }
  render() { return this.state.gagal ? null : this.props.children; }
}

export function PlayBilling(p: { reload: () => Promise<void> | void; paid: boolean; email?: string }) {
  return <Aman><Inti {...p} /></Aman>;
}
