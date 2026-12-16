import { useEffect, useState } from 'react';
import { api, apiJson, APP_NAMES, exportData, jam, tgl, ukuran, type Ent } from './lib';
import { Skeleton } from './Skel';

type Doc = { app: string; slot: string; title: string; bytes: number; version: number; updated_at: string };
const LINKS: Record<string, string> = { 'lesson-planner': '/tools/lesson-planner/', 'assessment-studio': '/tools/assessment-studio/', 'learning-media-studio': '/tools/learning-media-studio/', 'quiz-studio': '/tools/quiz-studio/', 'worksheet-studio': '/tools/worksheet-studio/' };

export default function Cadangan({ ent }: { ent: Ent }) {
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [err, setErr] = useState('');
  const load = () => apiJson<{ docs: Doc[] }>('docs').then(d => setDocs(d.docs)).catch(e => setErr(e.message));
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-4">
      <section className="rt-card-sand p-4 text-sm leading-relaxed">
        <h2 className="text-base font-semibold">Cara memakai cadangan cloud</h2>
        <ol className="mt-2 list-decimal pl-5 space-y-1">
          <li>Buka studio dari ruang kerja akun, lalu tekan tombol <b>Cloud</b> di bilah atas.</li>
          <li>Tekan <b>Simpan ke cloud</b>. Data studio di perangkat ini dipadatkan lalu disimpan ke akun Anda.</li>
          <li>Di perangkat lain, masuk dengan akun yang sama, buka studio yang sama, lalu tekan <b>Pulihkan</b>.</li>
        </ol>
        {ent.status !== 'active' && <p className="mt-2">Menyimpan ke cloud butuh paket PRO aktif. Setelah paket berakhir, cadangan masih bisa dipulihkan dan diekspor{ent.delete_at ? ` sampai ${tgl(ent.delete_at)}` : ''}.</p>}
        <div className="mt-3 flex flex-wrap gap-2"><button type="button" className="rt-btn rt-btn-sm rt-btn-primary" onClick={() => exportData().catch(e => setErr(e instanceof Error ? e.message : String(e)))}>Unduh ekspor data</button>{Object.entries(LINKS).map(([k, h]) => <a key={k} href={h} className="rt-btn rt-btn-sm">{APP_NAMES[k]}</a>)}</div>
      </section>
      {err && <p role="alert" className="text-sm text-red-800">{err}</p>}
      {!docs ? <Skeleton /> : docs.length === 0 ? <p className="text-sm text-neutral-700">Belum ada cadangan cloud.</p> : (
        <ul className="rt-card divide-y divide-[#e5e0da]">
          {docs.map(d => (
            <li key={d.app + d.slot} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-medium truncate">{d.title}</p>
                <p className="text-sm text-neutral-600">{APP_NAMES[d.app] || d.app} · {ukuran(d.bytes)} · versi {d.version} · {jam(d.updated_at)}</p>
              </div>
              <div className="flex gap-2">
                <a className="rt-btn rt-btn-sm" href={LINKS[d.app]}>Buka studio</a>
                <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={async () => {
                  if (!confirm(`Hapus cadangan "${d.title}" dari cloud? Data di perangkat tidak ikut terhapus.`)) return;
                  try { await api(`docs/${d.app}/${d.slot}`, { method: 'DELETE' }); load(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
                }}>Hapus</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
