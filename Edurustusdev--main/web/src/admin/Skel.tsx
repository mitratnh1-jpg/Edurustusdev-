// Komponen kerangka (skeleton) panel admin. Gaya ada di admin.css (kelas .sk*).
export const SkelLine = ({ w = '100%', h = 14 }: { w?: string; h?: number }) => <i className="sk" style={{ width: w, height: h }} />;

export function SkelTable({ cols = 4, rows = 6 }: { cols?: number; rows?: number }) {
  return (<div className="tbl sk-tbl" role="status" aria-busy="true" aria-label="Memuat data">
    {Array.from({ length: rows }, (_, r) => <div className="sk-row" key={r}>{Array.from({ length: Math.min(cols, 6) }, (_, c) => <i className="sk" key={c} style={{ flex: c === 0 ? 2 : 1 }} />)}</div>)}
  </div>);
}
export function SkelStats({ n = 6 }: { n?: number }) {
  return (<div className="stats" role="status" aria-busy="true" aria-label="Memuat ringkasan">{Array.from({ length: n }, (_, i) => <div className="stat sk-stat" key={i}><i className="sk" style={{ width: '60%', height: 16 }} /><i className="sk" style={{ width: '90%', height: 12 }} /><i className="sk" style={{ width: '75%', height: 12 }} /></div>)}</div>);
}
export function SkelForm({ n = 6 }: { n?: number }) {
  return (<div className="form" role="status" aria-busy="true" aria-label="Memuat formulir">{Array.from({ length: n }, (_, i) => <div className="fld" key={i}><i className="sk" style={{ width: '35%', height: 12 }} /><i className="sk" style={{ width: '100%', height: 38, borderRadius: 12 }} /></div>)}</div>);
}
export function SkelGrid({ n = 8 }: { n?: number }) {
  return (<div className="grid" role="status" aria-busy="true" aria-label="Memuat media">{Array.from({ length: n }, (_, i) => <div className="mi" key={i}><div className="th"><i className="sk sk-fill" /></div><div style={{ padding: '.6rem', display: 'grid', gap: 6 }}><i className="sk" style={{ width: '70%', height: 11 }} /><i className="sk" style={{ width: '90%', height: 11 }} /></div></div>)}</div>);
}
export function SkelPage() {
  return (<div role="status" aria-busy="true" aria-label="Memuat halaman"><div className="bar"><i className="sk" style={{ width: 200, height: 28 }} /></div><SkelStats n={6} /></div>);
}
