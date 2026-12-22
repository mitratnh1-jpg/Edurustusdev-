import { useEffect, useRef, useState } from 'react';
import { api, apiJson, APP_NAMES, compressImage, copy, jam, ukuran, type Cloud, type Ent } from './lib';
import { Skeleton } from './Skel';

type P = { id: string; app: string; title: string; bytes: number; updated_at: string; url: string };
type F = { key: string; name: string; type: string; bytes: number; created_at: string; url: string };
const TYPES = 'image/png,image/jpeg,image/webp,image/gif,application/pdf,audio/mpeg';

export default function Berkas({ ent, cloud, reload }: { ent: Ent; cloud: Cloud | null; reload: (fresh?: boolean) => Promise<void> }) {
  const [files, setFiles] = useState<F[] | null>(null);
  const [msg, setMsg] = useState<{ t: 'ok' | 'err'; s: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  const [pages, setPages] = useState<P[] | null>(null);
  const load = () => apiJson<{ files: F[] }>('files').then(d => setFiles(d.files)).catch(e => setMsg({ t: 'err', s: e.message }));
  const loadPages = () => apiJson<{ pages: P[] }>('pages').then(d => setPages(d.pages)).catch(() => setPages([]));
  useEffect(() => { load(); loadPages(); }, []);
  const full = (u: string) => window.location.origin + u;
  return (
    <div className="space-y-4">
      <section className="rt-card p-5">
        <h2 className="text-lg font-semibold">Berkas untuk materi</h2>
        <p className="mt-1 text-sm text-neutral-700">Unggah gambar, PDF, atau audio, lalu tempel tautannya di studio mana pun (kolom gambar/tautan). Siapa pun yang memegang tautannya bisa membuka berkas tanpa masuk; tautannya acak dan tidak diindeks mesin pencari. </p>
        <p className="mt-2 text-sm rt-card-sand p-3" data-peringatan-berkas=""><strong>Jangan unggah data pribadi murid</strong> (daftar nilai, presensi, foto murid, rapor). Berkas di sini untuk materi yang memang boleh dibagikan. Data kelas tetap di Hadir.</p>
        <p className="mt-2 text-sm text-neutral-700">Foto dikompres otomatis di perangkat ini (sisi terpanjang 1600 piksel, data lokasi dihapus) sebelum diunggah; maksimal 8 MB sebelum dikompres. PDF dan MP3 maksimal 5 MB. Video tidak diunggah: tempel tautan YouTube, Vimeo, atau Google Drive langsung di studio.</p>
        {cloud && <p className="mt-2 text-sm">Terpakai {ukuran((cloud.usage.doc_bytes || 0) + (cloud.usage.file_bytes || 0))} dari {ent.storage_mb ? ukuran(ent.storage_mb * 1048576) : '-'}.</p>}
        {ent.status !== 'active'
          ? <p className="mt-3 text-sm rt-card-sand p-3">Mengunggah berkas butuh paket PRO aktif.</p>
          : (
            <div className="mt-3">
              <label htmlFor="up" className="text-sm font-medium">Pilih berkas</label>
              <input id="up" ref={inp} type="file" accept={TYPES} multiple disabled={busy} className="rt-input mt-1" onChange={async e => {
                const list = [...(e.target.files || [])]; if (!list.length) return;
                setBusy(true); setMsg(null); let n = 0;
                for (const f of list) {
                  try { if (!f.type.startsWith('image/') && f.size > 5 * 1048576) throw new Error('PDF dan MP3 maksimal 5 MB.'); const x = await compressImage(f); await api('files', { method: 'POST', headers: { 'Content-Type': x.type, 'X-Name': encodeURIComponent(x.name) }, body: x }); n++; }
                  catch (err) { setMsg({ t: 'err', s: `${f.name}: ${err instanceof Error ? err.message : String(err)}` }); }
                }
                if (n) setMsg(m => m || { t: 'ok', s: `${n} berkas terunggah.` });
                if (inp.current) inp.current.value = '';
                setBusy(false); load(); reload();
              }} />
            </div>
          )}
        {msg && <p role={msg.t === 'err' ? 'alert' : 'status'} className={`mt-2 text-sm ${msg.t === 'err' ? 'text-red-800' : 'text-sky-900'}`}>{msg.s}</p>}
      </section>
      {!files ? <Skeleton /> : files.length === 0 ? <p className="text-sm text-neutral-700">Belum ada berkas.</p> : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {files.map(f => (
            <li key={f.key} className="rt-card p-3 flex gap-3 items-start min-w-0">
              {f.type.startsWith('image/') ? <img src={f.url} alt="" loading="lazy" width={64} height={64} className="w-16 h-16 object-cover rounded-md border border-[#e5e0da] shrink-0" /> : <span className="w-16 h-16 rounded-md bg-[#f4f1ee] grid place-items-center rt-label shrink-0">{f.type.endsWith('pdf') ? 'PDF' : 'MP3'}</span>}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate" title={f.name}>{f.name}</p>
                <p className="text-xs text-neutral-600">{ukuran(f.bytes)} · {jam(f.created_at)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="rt-btn rt-btn-sm" onClick={async () => setMsg(await copy(full(f.url)) ? { t: 'ok', s: 'Tautan ' + f.name + ' disalin.' } : { t: 'err', s: 'Gagal menyalin.' })}>Salin tautan</button>
                  <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={async () => {
                    if (!confirm(`Hapus ${f.name}? Materi yang memakai tautan ini tidak bisa menampilkannya lagi.`)) return;
                    try { await api('files/' + f.key, { method: 'DELETE' }); load(); reload(); } catch (err) { setMsg({ t: 'err', s: err instanceof Error ? err.message : String(err) }); }
                  }}>Hapus</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <section className="rt-card p-5">
        <h2 className="text-lg font-semibold">Tautan murid</h2>
        <p className="mt-1 text-sm text-neutral-700">Lembar, kuis, dan materi yang Anda bagikan lewat tombol Buat tautan murid di studio. Ukurannya ikut dihitung dalam kuota penyimpanan. Maksimal 50 tautan.</p>
        {!pages ? <div className="mt-3"><Skeleton /></div> : pages.length === 0 ? <p className="mt-2 text-sm text-neutral-700">Belum ada tautan murid.</p> : (
          <ul className="mt-3 grid sm:grid-cols-2 gap-3">
            {pages.map(p => (
              <li key={p.id} className="rounded-lg border border-[#e5e0da] p-3 min-w-0">
                <p className="text-sm font-medium truncate" title={p.title}>{p.title}</p>
                <p className="text-xs text-neutral-600">{APP_NAMES[p.app] || p.app} · {ukuran(p.bytes)} · {jam(p.updated_at)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className="rt-btn rt-btn-sm" onClick={async () => setMsg(await copy(p.url) ? { t: 'ok', s: 'Tautan ' + p.title + ' disalin.' } : { t: 'err', s: 'Gagal menyalin.' })}>Salin tautan</button>
                  <a className="rt-btn rt-btn-sm" href={p.url} target="_blank" rel="noopener">Buka</a>
                  <button type="button" className="rt-btn rt-btn-sm rt-btn-danger" onClick={async () => {
                    if (!confirm(`Hapus tautan ${p.title}? Murid tidak bisa membukanya lagi. Hasil yang sudah terkirim tetap tersimpan.`)) return;
                    try { await api('pages/' + p.id, { method: 'DELETE' }); loadPages(); reload(); } catch (err) { setMsg({ t: 'err', s: err instanceof Error ? err.message : String(err) }); }
                  }}>Hapus</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
