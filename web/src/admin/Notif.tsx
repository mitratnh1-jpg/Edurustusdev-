import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { Icon } from './icons';
import { tglPendek } from '../lib/tanggal';

export type NotifItem = { id: string; at: string; kind: string; label?: string | null; email?: string | null; ref?: string | null; amount?: number | null; review?: boolean };
type Init = { configured: boolean; items: NotifItem[]; cursor: string; poll: number };

const KIND: Record<string, { t: string; i: string; tab: string }> = {
  signup: { t: 'Pendaftar baru', i: 'users', tab: 'edu_pro' },
  order_new: { t: 'Pesanan baru', i: 'card', tab: 'edu_pro' },
  order_submitted: { t: 'Konfirmasi transfer', i: 'wallet', tab: 'edu_pro' },
  play_new: { t: 'Pembelian Google Play', i: 'award', tab: 'edu_pro' },
  play_revoked: { t: 'Pembatalan Google Play', i: 'alert', tab: 'edu_pro' },
  sadira_signup: { t: 'Pendaftar SADIRA PRO', i: 'users', tab: 'sadira_pro' },
  sadira_order: { t: 'Pesanan SADIRA PRO', i: 'card', tab: 'sadira_pro' },
  sadira_submitted: { t: 'Konfirmasi bayar SADIRA PRO', i: 'wallet', tab: 'sadira_pro' },
  contact: { t: 'Pesan kontak', i: 'mail', tab: 'contact_messages' },
  delete_request: { t: 'Permintaan hapus akun', i: 'alert', tab: 'contact_messages' },
  report: { t: 'Laporan konten', i: 'flag', tab: 'contact_messages' },
};
const SEEN = 'adm_notif_seen', DESK = 'adm_notif_desk', MAX = 60;
const kindOf = (k: string) => KIND[k] || { t: 'Aktivitas baru', i: 'bell', tab: 'dashboard' };
const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID');
export const notifTitle = (x: NotifItem) => kindOf(x.kind).t + (x.kind === 'signup' && x.review ? ' · perlu ditinjau' : '');
export const notifBody = (x: NotifItem) => [x.label, x.email && x.email !== x.label ? x.email : null, x.ref, typeof x.amount === 'number' && x.amount > 0 ? rp(x.amount) : null].filter(Boolean).join(' · ');
const jam = (d: Date) => String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
function kapan(at: string, now: number) {
  const d = new Date(at), s = Math.max(0, Math.round((now - d.getTime()) / 1000));
  if (s < 60) return 'baru saja';
  if (s < 3600) return Math.floor(s / 60) + ' mnt lalu';
  if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
  return tglPendek(at) + ', ' + jam(d);
}
const merge = (a: NotifItem[], b: NotifItem[]) => {
  const m = new Map<string, NotifItem>();
  for (const x of [...a, ...b]) m.set(x.id, x);
  return [...m.values()].sort((x, y) => (x.at < y.at ? 1 : x.at > y.at ? -1 : 0)).slice(0, MAX);
};
const lsGet = (k: string) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const lsSet = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { return; } };

export function NotifBell({ go, onEvent }: { go: (k: string) => void; onEvent: () => void }) {
  const [items, setItems] = useState<NotifItem[]>([]);
  const [seen, setSeen] = useState(() => lsGet(SEEN));
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState('');
  const [toast, setToast] = useState<NotifItem | null>(null);
  const [desk, setDesk] = useState(() => lsGet(DESK) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted');
  const [now, setNow] = useState(() => Date.now());
  const cur = useRef(''), es = useRef<EventSource | null>(null), retry = useRef(0), toastT = useRef(0), deskR = useRef(desk), evR = useRef(onEvent), goR = useRef(go);
  const box = useRef<HTMLDivElement>(null);
  deskR.current = desk; evR.current = onEvent; goR.current = go;

  const unread = items.filter(x => !seen || x.at > seen).length;

  const incoming = useCallback((fresh: NotifItem[]) => {
    if (!fresh.length) return;
    setItems(p => merge(p, fresh));
    const last = fresh[fresh.length - 1];
    setToast(last); window.clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(null), 7000);
    evR.current();
    if (deskR.current && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      for (const x of fresh.slice(-3)) {
        try { const n = new Notification(notifTitle(x), { body: notifBody(x), tag: x.id }); n.onclick = () => { window.focus(); goR.current(kindOf(x.kind).tab); n.close(); }; } catch { return; }
      }
    }
  }, []);

  const stop = useCallback(() => { es.current?.close(); es.current = null; setLive(false); }, []);
  const start = useCallback(() => {
    if (es.current || !cur.current) return;
    const s = new EventSource('/api/admin/notif/stream?c=' + encodeURIComponent(cur.current));
    es.current = s;
    s.onopen = () => { setLive(true); setErr(''); retry.current = 0; };
    s.addEventListener('notif', e => {
      const m = e as MessageEvent<string>;
      if (m.lastEventId) cur.current = m.lastEventId;
      try { incoming((JSON.parse(m.data) as { items: NotifItem[] }).items || []); } catch { return; }
    });
    s.onerror = () => {
      if (s.readyState !== EventSource.CLOSED) { setLive(false); return; }
      stop();
      const wait = Math.min(60_000, 5000 * 2 ** retry.current++);
      window.setTimeout(() => { api<Init>('notif').then(r => { cur.current = r.cursor; setItems(p => merge(p, r.items)); start(); }).catch(() => setErr('Notifikasi terputus. Menyambung ulang…')); }, wait);
    };
  }, [incoming, stop]);

  useEffect(() => {
    let off = false;
    api<Init>('notif').then(r => {
      if (off) return;
      cur.current = r.cursor; setItems(merge([], r.items)); setReady(true);
      if (!lsGet(SEEN) && r.items[0]) { lsSet(SEEN, r.items[0].at); setSeen(r.items[0].at); }
      if (!r.configured) setErr('Database cloud belum terhubung; hanya pesan kontak yang dipantau.');
      if (!document.hidden || deskR.current) start();
    }).catch(() => { if (!off) { setReady(true); setErr('Notifikasi belum bisa dimuat.'); } });
    return () => { off = true; stop(); window.clearTimeout(toastT.current); };
  }, [start, stop]);

  useEffect(() => {
    const f = () => { if (document.hidden) { if (!deskR.current) stop(); } else { setNow(Date.now()); start(); } };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [start, stop]);

  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 60_000); return () => window.clearInterval(t); }, []);

  useEffect(() => {
    const base = document.title.replace(/^\(\d+\+?\) /, '');
    document.title = unread ? `(${unread > 9 ? '9+' : unread}) ${base}` : base;
  }, [unread]);

  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [open]);

  const markRead = () => { const t = items[0]?.at || new Date().toISOString(); lsSet(SEEN, t); setSeen(t); };
  const toggle = () => { setNow(Date.now()); setOpen(o => !o); };
  const pick = (x: NotifItem) => { setOpen(false); setToast(null); goR.current(kindOf(x.kind).tab); };
  const askDesk = async () => {
    if (typeof Notification === 'undefined') return;
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (p === 'granted') { lsSet(DESK, '1'); setDesk(true); } else setErr('Izin notifikasi desktop ditolak browser.');
  };
  const offDesk = () => { lsSet(DESK, '0'); setDesk(false); if (document.hidden) stop(); };

  return (
    <div className="nf" ref={box}>
      <button className={'ib nf-b' + (unread ? ' on' : '')} onClick={toggle} aria-haspopup="dialog" aria-expanded={open} aria-label={unread ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'} title="Notifikasi">
        <Icon n="bell" s={18} />{unread > 0 && <i className="nf-n">{unread > 9 ? '9+' : unread}</i>}
      </button>
      {open && <div className="nf-p" role="dialog" aria-label="Notifikasi">
        <div className="nf-h">
          <b>Notifikasi</b>
          <span className={'nf-live' + (live ? ' ok' : '')} title={live ? 'Tersambung, diperbarui otomatis' : 'Tidak tersambung'}>{live ? 'Langsung' : 'Jeda'}</span>
          <button className="nf-x" onClick={() => setOpen(false)} aria-label="Tutup"><Icon n="x" s={16} /></button>
        </div>
        {err && <p className="nf-e">{err}</p>}
        <div className="nf-l">
          {!ready ? <><i className="sk nf-sk" /><i className="sk nf-sk" /><i className="sk nf-sk" /></>
            : !items.length ? <p className="nf-0">Belum ada aktivitas baru.</p>
            : items.map(x => {
              const k = kindOf(x.kind), b = notifBody(x), nw = !seen || x.at > seen;
              return <button key={x.id} className={'nf-i' + (nw ? ' new' : '') + (x.kind === 'play_revoked' || x.kind === 'delete_request' || x.kind === 'report' ? ' warn' : '')} onClick={() => pick(x)}>
                <span className="nf-ic"><Icon n={k.i} s={15} /></span>
                <span className="nf-t"><b>{notifTitle(x)}</b>{b && <small>{b}</small>}<em>{kapan(x.at, now)}</em></span>
              </button>;
            })}
        </div>
        <div className="nf-f">
          <button className="btn soft" onClick={markRead} disabled={!unread}>Tandai dibaca</button>
          {typeof Notification !== 'undefined' && (desk ? <button className="btn soft" onClick={offDesk}>Matikan notifikasi desktop</button> : <button className="btn soft" onClick={askDesk}>Notifikasi desktop</button>)}
        </div>
      </div>}
      {toast && !open && <div className="nf-toast" role="status" aria-live="polite">
        <button className="nf-tb" onClick={() => pick(toast)}><span className="nf-ic"><Icon n={kindOf(toast.kind).i} s={15} /></span><span className="nf-t"><b>{notifTitle(toast)}</b>{notifBody(toast) && <small>{notifBody(toast)}</small>}</span></button>
        <button className="nf-x" onClick={() => setToast(null)} aria-label="Tutup"><Icon n="x" s={16} /></button>
      </div>}
    </div>
  );
}
