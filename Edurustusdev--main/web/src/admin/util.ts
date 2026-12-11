import { useEffect, useState } from 'react';
import { errMsg } from './api';
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; err: string; reload: () => void } {
  const [data, setData] = useState<T | null>(null), [err, setErr] = useState(''), [n, setN] = useState(0);
  useEffect(() => { let off = false; setErr(''); fn().then(d => { if (!off) setData(d); }).catch(e => { if (!off) setErr(errMsg(e)); }); return () => { off = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, err, reload: () => setN(x => x + 1) };
}
export const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
// <input type=datetime-local> memakai waktu lokal; API memakai ISO UTC.
export const toLocalInput = (iso?: string | null) => { if (!iso) return ''; const d = new Date(iso); if (isNaN(+d)) return ''; return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : '');
export const slugify = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
