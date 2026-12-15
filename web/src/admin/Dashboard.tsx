import { useState } from 'react';
import { api, type Meta, type Row, type SadiraSummary } from './api';
import { useLoad, fmt } from './util';
import { SkelStats } from './Skel';
import { Icon, TAB_ICON } from './icons';

const ST = ['draft', 'review', 'scheduled', 'published', 'archived'];
const num = (n: number) => Number(n || 0).toLocaleString('id-ID');
const regionNames = new Intl.DisplayNames(['id'], { type: 'region' });
const country = (c: string) => { if (!c || c === 'XX') return 'Tidak diketahui'; if (c === 'T1') return 'Jaringan Tor'; try { return regionNames.of(c) || c; } catch { return c; } };
const dayLabel = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

function Bars({ title, icon, rows }: { title: string; icon: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return (<section className="box"><h3><Icon n={icon} />{title}</h3>
    {rows.length ? rows.map(([k, n], i) => <div className="hb" key={k + i}><span title={k}>{k}</span><div><i style={{ width: `${Math.max(3, 100 * n / max)}%` }} /></div><b>{num(n)}</b></div>)
      : <p className="dim">Belum ada data pada rentang ini.</p>}
  </section>);
}

function Traffic() {
  const [days, setDays] = useState(30);
  const d = useLoad<Row>(() => api(`traffic?days=${days}`), [days]);
  const t = d.data?.days === days ? d.data : d.data?.ready === false ? d.data : null;
  const head = <div className="bar sec-bar"><h2>Traffic pengunjung</h2><select value={days} onChange={e => setDays(Number(e.target.value))} aria-label="Rentang waktu"><option value={7}>7 hari</option><option value={30}>30 hari</option><option value={90}>90 hari</option></select></div>;
  if (d.err) return <>{head}<p className="err">{d.err}</p></>;
  if (!t) return <>{head}<SkelStats n={4} /></>;
  if (!t.ready) return <>{head}<p className="banner">Tabel traffic belum dibuat. Jalankan <code>npm run d1:migrate</code>, lalu muat ulang halaman ini.</p></>;
  const max = Math.max(1, ...t.series.map((r: Row) => r.views));
  const kpi: [string, number, string, string][] = [
    ['Kunjungan', t.total.visits, 'datang dari luar situs', 'users'], ['Halaman dilihat', t.total.views, `${days} hari terakhir`, 'eye'],
    ['Negara', t.total.countries, 'asal pengunjung', 'globe'], ['Kota', t.total.cities, 'yang terdeteksi', 'pin']];
  return (<>
    {head}
    <div className="kpis">{kpi.map(([l, v, s, ic]) => <div className="kpi" key={l}><div className="kh"><small>{l}</small><span className="chip"><Icon n={ic} /></span></div><b>{num(v)}</b><span>{s}</span></div>)}</div>
    <section className="box">
      <h3><Icon n="trend" />Halaman dilihat per hari</h3>
      <div className={'trend' + (days > 30 ? ' dense' : '')} role="img" aria-label={`Grafik halaman dilihat ${days} hari, total ${t.total.views}`}>
        {t.series.map((r: Row) => <div key={r.day} title={`${dayLabel(r.day)}: ${num(r.views)} dilihat, ${num(r.visits)} kunjungan`}><i style={{ height: `${r.views ? Math.max(4, 100 * r.views / max) : 1}%` }} /></div>)}
      </div>
      <div className="axis"><span>{dayLabel(t.series[0].day)}</span><span>Puncak {num(max === 1 && !t.total.views ? 0 : max)}</span><span>Hari ini</span></div>
    </section>
    <div className="cols">
      <Bars title="Asal kunjungan" icon="arrow" rows={t.sources.map((r: Row) => [r.source, r.n])} />
      <Bars title="Negara" icon="globe" rows={t.countries.map((r: Row) => [country(r.country), r.n])} />
      <Bars title="Provinsi / wilayah" icon="pin" rows={t.regions.map((r: Row) => [r.country === 'ID' ? r.region : `${r.region}, ${country(r.country)}`, r.n])} />
      <Bars title="Kota" icon="pin" rows={t.cities.map((r: Row) => [r.country === 'ID' ? r.city : `${r.city}, ${country(r.country)}`, r.n])} />
    </div>
    <Bars title="Halaman terpopuler" icon="doc" rows={t.pages.map((r: Row) => [r.path, r.n])} />
    <p className="dim note">Lokasi diperkirakan dari jaringan pengunjung, sehingga kota bisa meleset (terutama pada data seluler). Tautan yang dibuka dari WhatsApp sering tercatat sebagai “Langsung”; tambahkan <code>?utm_source=whatsapp</code> pada tautan yang Anda bagikan. IP dan identitas tidak disimpan.</p>
  </>);
}

export function Dashboard({ meta, go, sadira }: { meta: Meta; go: (k: string) => void; sadira: SadiraSummary | null }) {
  const pending = sadira?.configured ? Number(sadira.pending || 0) : 0, paying = sadira?.configured ? Number(sadira.payments_waiting || 0) : 0;
  const parts = [pending > 0 ? `${num(pending)} pendaftar` : '', paying > 0 ? `${num(paying)} pembayaran` : ''].filter(Boolean).join(' dan ');
  const d = useLoad<Row>(() => api('dashboard'), []);
  const content = meta.entities.filter(e => e.content);
  const has = (k: string) => content.some(e => e.key === k);
  return (<>
    <div className="ph">
      <div><h1>Pusat Kendali Rutusdev Edu</h1><p>Lihat dari mana guru datang, konten yang tayang, dan aktivitas terbaru.</p></div>
      <div className="qa">
        {has('articles') && <button className="btn pri" onClick={() => go('articles')}><Icon n="doc" s={14} />Kelola artikel</button>}
        {has('guides') && <button className="btn dk" onClick={() => go('guides')}><Icon n="flag" s={14} />Kelola panduan</button>}
      </div>
    </div>
    {sadira?.configured && (parts
      ? <section className="sp-alert" role="status"><div><b><Icon n="alert" />SADIRA PRO: {parts} menunggu verifikasi</b><span>{pending > 0 ? `Pendaftar terlama masuk ${fmt(sadira.oldest_pending_at)}.` : 'Cocokkan nominal unik dengan mutasi Bank Mandiri.'}</span></div><button className="btn pri" onClick={() => go('sadira_pro')}>Buka SADIRA PRO</button></section>
      : <p className="dim sp-calm"><Icon n="check" s={14} />SADIRA PRO: tidak ada pendaftar atau pembayaran yang menunggu verifikasi.</p>)}
    <Traffic />
    <div className="bar sec-bar"><h2>Konten</h2></div>
    {d.err && <p className="err">{d.err}</p>}
    {!d.data && !d.err && <SkelStats n={5} />}
    {d.data && <>
      <div className="stats">{content.map(e => <button key={e.key} className="stat" onClick={() => go(e.key)}><b><Icon n={TAB_ICON[e.key] || 'doc'} />{e.plural}</b>{ST.map(s => <span key={s}><i className={'st st-' + s}>{s}</i><em>{d.data!.counts[e.key]?.[s] || 0}</em></span>)}</button>)}
        <button className="stat" onClick={() => go('media')}><b><Icon n="image" />Media</b><span>Total berkas<em>{d.data.media}</em></span></button></div>
      <section className="box acts-box"><h3><Icon n="history" />Aktivitas terbaru</h3>
        {d.data.activity.map((a: Row, i: number) => <div className="row" key={i}><div><b>{a.actor_email}</b> {a.action} {a.entity_type}</div><small>{fmt(a.created_at)}</small></div>)}
        {!d.data.activity.length && <p className="dim">Belum ada aktivitas.</p>}
      </section>
    </>}
  </>);
}
