import { useState, type ReactNode } from 'react';
import { Icon } from './icons';
import { tglPanjang } from '../lib/tanggal';

export const lalu = (iso: string) => {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 6e4);
  return !(m >= 0) ? tglPanjang(iso) : m < 1 ? 'baru saja' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.floor(m / 60)} jam lalu` : tglPanjang(iso);
};

export function Kotak({ id, judul, jumlah, tautan, children }: { id?: string; judul: string; jumlah?: number; tautan?: [string, string]; children: ReactNode }) {
  return (<section className="pro-kotak" id={id}>
    <header><h2>{judul}</h2>{!!jumlah && <span className="pro-n">{jumlah.toLocaleString('id-ID')}<span className="sr-only"> menunggu</span></span>}{tautan && <a href={tautan[1]}>{tautan[0]}</a>}</header>
    {children}
  </section>);
}

export function Lipat({ id, judul, ikon, jumlah, buka, children }: { id?: string; judul: string; ikon: string; jumlah?: number; buka?: boolean; children: ReactNode }) {
  const [pernah, setPernah] = useState(!!buka);
  return (<details className="pro-lipat" id={id} open={buka} onToggle={e => { if (e.currentTarget.open) setPernah(true); }}>
    <summary><Icon n={ikon} />{judul}{!!jumlah && <span className="pro-n">{jumlah.toLocaleString('id-ID')}<span className="sr-only"> baru</span></span>}</summary>
    {pernah && <div className="pro-isi">{children}</div>}
  </details>);
}

export function Baris({ judul, rinci, status, warna, tanda, aksi, children }: { judul: ReactNode; rinci: ReactNode[]; status: ReactNode; warna?: 'tunggu' | 'aktif'; tanda?: boolean; aksi?: ReactNode; children?: ReactNode }) {
  return (<li className={'pro-baris' + (tanda ? ' tanda' : '')}>
    <div className="pro-siapa"><b>{judul}</b>{rinci.filter(Boolean).map((r, i) => <small key={i}>{r}</small>)}</div>
    <div className="pro-st">{typeof status === 'string' ? <span className={warna || undefined}>{status}</span> : status}</div>
    {aksi && <div className="pro-aksi">{aksi}</div>}
    {children && <div className="pro-form">{children}</div>}
  </li>);
}
