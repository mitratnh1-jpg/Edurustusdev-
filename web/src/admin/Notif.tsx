import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { Icon } from './icons';

type Item = { id: string; kind: string; title: string; body: string; ref: string; created_at: string };
type Hook = { pg_net: boolean; cfg: boolean; last: string | null; checked: string | null };
type Feed = { items: Item[]; unread: number; last_read: string; live: boolean; hook?: Hook };

const TARGET: Record<string, string> = { signup: 'edu_pro/tindakan', order_new: 'edu_pro/pembayaran', order_submitted: 'edu_pro/tindakan', order_paid: 'edu_pro/pembayaran', play_purchase: 'edu_pro/pengguna', sub_ended: 'edu_pro/pengguna', sadira_register: 'sadira_pro', sadira_payment: 'sadira_pro', health: 'edu_pro/laporan/server' };
const LABEL: Record<string, string> = { signup: 'Pendaftar', order_new: 'Tagihan', order_submitted: 'Pembayaran', order_paid: 'Pembeli', play_purchase: 'Google Play', sub_ended: 'Langganan habis', sadira_register: 'SADIRA PRO', sadira_payment: 'SADIRA PRO', health: 'Kesehatan server' };
const MAX = 40;
const fmt = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? '' : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }); };
const wsUrl = () => (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/admin/notif/ws';

export default function Notif({ go }: { go: (k: string) => void }) {
  const [items, setItems] = useState<Item[]>([]), [unread, setUnread] = useState(0), [lastRead, setLastRead] = useState(''), [open, setOpen] = useState(false);
  const [state, setState] = useState<'off' | 'wait' | 'live'>('wait'), [toast, setToast] = useState<Item | null>(null), [hook, setHook] = useState<Hook | null>(null), [perm, setPerm] = useState<string>(typeof Notification === 'undefined' ? 'na' : Notification.permission), [err, setErr] = useState('');
  const base = useRef(document.title), seen = useRef(new Set<string>()), timer = useRef(0), tt = useRef(0), openRef = useRef(false), box = useRef<HTMLDivElement>(null);
  openRef.current = open;

  const load = useCallback(async () => {
    try {
      const f = await api<Feed>('notif');
      const fresh = f.items.filter(i => !seen.current.has(i.id));
      const first = seen.current.size === 0;
      f.items.forEach(i => seen.current.add(i.id));
      if (!first && fresh.length) { window.dispatchEvent(new Event('adm-kabar')); setToast(fresh[0]); window.clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(null), 7000); }
      setHook(f.hook || null);
      setItems(f.items); setUnread(f.unread); setLastRead(f.last_read); setErr('');
      if (!f.live) setState('off');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Gagal memuat notifikasi.'); }
  }, []);

  const incoming = useCallback((list: Item[]) => {
    const fresh = list.filter(i => !seen.current.has(i.id));
    if (!fresh.length) return;
    fresh.forEach(i => seen.current.add(i.id));
    setItems(p => [...fresh, ...p].sort((a, b) => (a.created_at < b.created_at ? 1 : -1)).slice(0, MAX));
    setUnread(n => n + fresh.length);
    window.dispatchEvent(new Event('adm-kabar'));
    const last = fresh[fresh.length - 1];
    setToast(last);
    window.clearTimeout(tt.current); tt.current = window.setTimeout(() => setToast(null), 7000);
    if (document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try { new Notification(last.title, { body: last.body, tag: last.id }); } catch { }
    }
  }, []);

  useEffect(() => {
    let ws: WebSocket | null = null, stop = false, wait = 1000, ping = 0, re = false;
    const connect = () => {
      if (stop) return;
      setState(s => (s === 'off' ? s : 'wait'));
      try { ws = new WebSocket(wsUrl()); } catch { retry(); return; }
      ws.onopen = () => { wait = 1000; setState('live'); if (re) void load(); re = false; window.clearInterval(ping); ping = window.setInterval(() => { try { ws?.send('ping'); } catch { } }, 30000); };
      ws.onmessage = e => { try { const m = JSON.parse(String(e.data)); if (m && m.t === 'notif' && Array.isArray(m.items)) incoming(m.items as Item[]); } catch { } };
      ws.onclose = () => { window.clearInterval(ping); retry(); };
      ws.onerror = () => { try { ws?.close(); } catch { } };
    };
    const retry = () => {
      if (stop) return;
      re = true;
      setState(s => (s === 'off' ? s : 'wait'));
      window.clearTimeout(timer.current); timer.current = window.setTimeout(connect, wait); wait = Math.min(wait * 2, 30000);
    };
    const back = () => { if (document.hidden) return; void load(); if (!ws || ws.readyState > 1) { window.clearTimeout(timer.current); wait = 1000; connect(); } };
    void load(); connect();
    document.addEventListener('visibilitychange', back);
    window.addEventListener('online', back);
    return () => { stop = true; window.clearTimeout(timer.current); window.clearTimeout(tt.current); window.clearInterval(ping); document.removeEventListener('visibilitychange', back); window.removeEventListener('online', back); try { ws?.close(); } catch { } };
  }, [load, incoming]);

  useEffect(() => { document.title = unread > 0 ? `(${unread > 99 ? '99+' : unread}) ${base.current}` : base.current; }, [unread]);

  const markRead = useCallback(async () => { try { await api('notif/read', { method: 'POST', json: {} }); setUnread(0); } catch { } }, []);
  const show = () => { setOpen(true); setToast(null); void load().then(markRead); };
  const hide = useCallback(() => { setOpen(false); setLastRead(items[0]?.created_at || ''); }, [items]);
  const pick = (i: Item) => { hide(); go(TARGET[i.kind] || 'dashboard'); };

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); };
    const c = (e: MouseEvent) => { const t = e.target as Node; if (box.current && !box.current.contains(t) && !(t as Element).closest?.('.nt-bell')) hide(); };
    document.addEventListener('keydown', k); document.addEventListener('mousedown', c);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('mousedown', c); };
  }, [open, hide]);

  const ask = async () => { try { setPerm(await Notification.requestPermission()); } catch { } };

  return (<>
    <button type="button" className="ib nt-bell" onClick={show} aria-haspopup="dialog" aria-expanded={open} aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}>
      <Icon n="bell" s={20} />{unread > 0 && <b className="nt-badge" aria-hidden="true">{unread > 99 ? '99+' : unread}</b>}
    </button>
    {toast && !open && <div className="nt-toast" role="status" aria-live="polite">
      <button type="button" className="nt-toast-main" onClick={() => { setToast(null); show(); }}><b>{toast.title}</b><span>{toast.body}</span></button>
      <button type="button" className="ib nt-x" onClick={() => setToast(null)} aria-label="Tutup kabar"><Icon n="x" s={16} /></button>
    </div>}
    {open && <div className="nt-panel" ref={box} role="dialog" aria-label="Notifikasi admin">
      <div className="nt-hd">
        <div><h2>Notifikasi</h2><p className={'nt-st ' + state}>{state === 'live' ? 'Realtime aktif' : state === 'off' ? 'Realtime belum aktif' : 'Menyambungkan ulang…'}</p>
          {hook && hook.checked && !(hook.pg_net && hook.cfg) && <p className="nt-warn">Kabar instan dari database cloud belum tersambung{!hook.pg_net ? ' (ekstensi pg_net belum aktif)' : ''}. Kabar tetap masuk paling lambat 10 menit, atau saat panel ini dibuka.</p>}</div>
        <button type="button" className="ib nt-x" onClick={hide} aria-label="Tutup notifikasi"><Icon n="x" s={18} /></button>
      </div>
      {perm === 'default' && <button type="button" className="btn nt-perm" onClick={ask}>Aktifkan pemberitahuan di perangkat ini</button>}
      {err && <p className="err">{err}</p>}
      {!items.length && !err && <p className="nt-empty">Belum ada kabar. Pendaftar, tagihan, pembayaran, pembelian, dan langganan yang habis akan muncul di sini.</p>}
      <ul className="nt-list">
        {items.map(i => <li key={i.id}><button type="button" className={'nt-item' + (lastRead && i.created_at > lastRead ? ' new' : '')} onClick={() => pick(i)}>
          <span className="nt-k">{LABEL[i.kind] || 'Kabar'}</span><b>{i.title}</b>{i.body && <span className="nt-b">{i.body}</span>}<time dateTime={i.created_at}>{fmt(i.created_at)}</time>
        </button></li>)}
      </ul>
    </div>}
  </>);
}
