import { api } from './api';
import { useLoad, fmt } from './util';
import { SkelStats } from './Skel';
import { Icon } from './icons';

type Hitung = { akses: number; sering: number; tebak: number; pindai: number };
type Data = { jam: (Hitung & { jam: string })[]; ip: (Hitung & { ip: string; jumlah: number; negara: string; jalur: string; terakhir: string })[]; batas: number; hari: number };

const num = (n: number) => Number(n || 0).toLocaleString('id-ID');
const SEBAB: [keyof Hitung, string][] = [['akses', 'salah akses'], ['sering', 'terlalu sering'], ['tebak', 'menebak kode'], ['pindai', 'mencari celah']];
const sebab = (x: Hitung) => SEBAB.filter(([k]) => x[k] > 0).map(([k, l]) => `${num(x[k])} ${l}`).join(' · ') || '—';
const jumlah = (x: Hitung) => SEBAB.reduce((a, [k]) => a + Number(x[k] || 0), 0);

export function EduKeamanan() {
  const d = useLoad<Data>(() => api('edu/keamanan'), []);
  const k = d.data;
  if (d.err) return <section className="box"><h3><Icon n="shield" />Keamanan</h3><p className="err" role="alert">{d.err}</p></section>;
  if (!k) return <SkelStats n={3} />;
  const tolak = k.jam.reduce((a, x) => a + jumlah(x), 0), puncak = k.jam.reduce((a, x) => Math.max(a, jumlah(x)), 0);
  const kartu: [string, string, string, boolean][] = [
    ['Ditolak 24 jam', num(tolak), 'perkiraan, semua alasan', false],
    ['Jam tersibuk', num(puncak), 'penolakan dalam satu jam', puncak >= 1000],
    ['Jaringan mencurigakan', num(k.ip.length), `${k.hari} hari terakhir, paling banyak 50`, false],
    ['Terbanyak satu jaringan', num(k.ip[0]?.jumlah || 0), 'kali ditolak', (k.ip[0]?.jumlah || 0) >= 500],
  ];
  return (<section className="box" id="edu-keamanan"><h3><Icon n="shield" />Keamanan</h3>
    <div className="kpis">{kartu.map(([l, v, s, bad]) => <div className={'kpi' + (bad ? ' kpi-bahaya' : '')} key={l}><div className="kh"><small>{l}</small></div><b>{v}</b><span>{s}</span></div>)}</div>
    {k.ip.length > 0 ? <div className="tbl"><table><thead><tr><th>Alamat IP</th><th>Negara</th><th>Ditolak</th><th>Alasan</th><th>Terakhir dicoba</th><th>Waktu</th></tr></thead><tbody>
      {k.ip.map(x => <tr key={x.ip}><td className="mono">{x.ip}</td><td>{x.negara || '—'}</td><td>{num(x.jumlah)}</td><td className="aman-sebab">{sebab(x)}</td><td className="mono">{x.jalur}</td><td>{fmt(x.terakhir)}</td></tr>)}
    </tbody></table></div> : <p className="dim">Belum ada jaringan yang mencurigakan.</p>}
    {k.jam.length > 0 && <details className="sp-add"><summary>Penolakan per jam</summary>
      <div className="tbl"><table><thead><tr><th>Jam</th><th>Ditolak</th><th>Alasan</th></tr></thead><tbody>
        {k.jam.map(x => <tr key={x.jam}><td>{fmt(x.jam + ':00:00Z')}</td><td>{num(jumlah(x))}</td><td>{sebab(x)}</td></tr>)}
      </tbody></table></div></details>}
    <p className="dim">Alamat IP dicatat hanya bila ditolak sedikitnya {k.batas} kali dalam 10 menit, lalu dihapus setelah {k.hari} hari. Satu alamat bisa dipakai banyak orang, misalnya Wi-Fi sekolah, jadi periksa alasannya dulu. Untuk memblokir, buka dasbor Cloudflare, domain rutusdev.com, Security, lalu Security rules. Percobaan masuk akun guru tidak lewat sini; lihat log Auth di dasbor database cloud.</p>
  </section>);
}
