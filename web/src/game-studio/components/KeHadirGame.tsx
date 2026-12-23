import { useEffect, useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { LinkSessionRow } from '../api';

type NH = typeof import('../../akun/nilaiHadir');
type Lib = typeof import('../../akun/lib');

interface KeHadirGameProps {
  linkId: string;
  title: string;
  sessions: LinkSessionRow[];
}

let siap: Promise<{ nh: NH; lib: Lib }> | null = null;

function muatHadir(): Promise<{ nh: NH; lib: Lib }> {
  if (!siap) {
    siap = (async () => {
      if (!window.SADIRA_PRO_CONFIG) {
        await new Promise<void>((ok, gagal) => {
          const s = document.createElement('script');
          s.src = '/tools/sadira/pro/config.js';
          s.onload = () => ok();
          s.onerror = () => gagal(new Error('Konfigurasi akun belum bisa dimuat.'));
          document.head.appendChild(s);
        });
      }
      const [nh, lib] = await Promise.all([import('../../akun/nilaiHadir'), import('../../akun/lib')]);
      return { nh, lib };
    })();
    siap.catch(() => {
      siap = null;
    });
  }
  return siap;
}

export function KeHadirGame({ linkId, title, sessions }: KeHadirGameProps) {
  const [mod, setMod] = useState<{ nh: NH; lib: Lib } | null>(null);
  const [kelas, setKelas] = useState<import('../../akun/nilaiHadir').Kelas[] | null>(null);
  const [kid, setKid] = useState('');
  const [kolom, setKolom] = useState('f0');
  const [auto, setAuto] = useState(true);
  const [timpa, setTimpa] = useState(false);
  const [murid, setMurid] = useState<import('../../akun/nilaiHadir').Murid[]>([]);
  const [nilai, setNilai] = useState<import('../../akun/nilaiHadir').Nilai[]>([]);
  const [pilih, setPilih] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [konv, setKonv] = useState<import('../../akun/nilaiHadir').KonversiXp>({ min: 1, target: 100 });

  useEffect(() => {
    let hidup = true;
    muatHadir()
      .then(async m => {
        if (!hidup) return;
        setMod(m);
        setKonv(m.nh.muatKonversi(linkId));
        if (!m.lib.configured) throw new Error('Masuk ke akun Rutusdev Edu untuk menyambungkan nilai ke Hadir.');
        const sb = m.lib.db();
        const { data } = await sb.auth.getSession();
        if (!data.session) throw new Error('Sesi akun berakhir. Buka Akun lalu masuk lagi.');
        const [k, l] = await Promise.all([
          m.nh.kelasHadir(sb),
          m.lib.apiJson<{ links: import('../../akun/nilaiHadir').Link[] }>('links').catch(() => ({ links: [] })),
        ]);
        if (!hidup) return;
        setKelas(k);
        const ada = (l.links || []).find(x => x.kind === 'game' && x.ref === linkId);
        if (ada && k.some(x => x.id === ada.class_id)) {
          setKid(ada.class_id);
          setKolom(ada.kolom);
          setAuto(Boolean(ada.auto));
          return;
        }
        const hit = new Map<string, number>();
        sessions.forEach(s => hit.set(m.nh.norm(s.class_name), (hit.get(m.nh.norm(s.class_name)) || 0) + 1));
        const best = [...k].sort((a, b) => (hit.get(m.nh.norm(b.nama)) || 0) - (hit.get(m.nh.norm(a.nama)) || 0))[0];
        if (best && hit.get(m.nh.norm(best.nama))) setKid(best.id);
      })
      .catch(e => hidup && setPesan(e instanceof Error ? e.message : String(e)));
    return () => {
      hidup = false;
    };
  }, [linkId]);

  const kiriman = useMemo(() => (mod ? mod.nh.kirimanGame(linkId, sessions, konv) : []), [mod, linkId, sessions, konv]);
  const ubahKonv = (b: Partial<import('../../akun/nilaiHadir').KonversiXp>) => {
    if (!mod) return;
    const n = mod.nh.rapikanKonversi({ ...konv, ...b });
    setKonv(n);
    mod.nh.simpanKonversi(linkId, n);
  };
  const k = kelas?.find(x => x.id === kid);
  const cocok = kiriman;

  useEffect(() => {
    if (!mod || !kid) {
      setMurid([]);
      setNilai([]);
      return;
    }
    const sb: SupabaseClient = mod.lib.db();
    Promise.all([mod.nh.muridHadir(sb, kid), mod.nh.nilaiHadir(sb, kid)])
      .then(([m, n]) => {
        setMurid(m);
        setNilai(n);
        setPilih(mod.nh.cocokkan(cocok, m));
      })
      .catch(e => setPesan(e instanceof Error ? e.message : String(e)));
  }, [mod, kid, cocok]);

  if (!kelas) {
    return (
      <section className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 text-xs text-zinc-700" aria-live="polite">
        {pesan || (
          <span className="flex items-center gap-2">
            <span className="gs-skeleton h-3 w-3 rounded-full" />
            Menyiapkan sambungan ke Hadir…
          </span>
        )}
      </section>
    );
  }
  if (!mod) return null;
  if (!kelas.length) {
    return <p className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 text-xs text-zinc-700">Buat kelas dan daftar murid di Hadir dulu agar nilai game ini bisa masuk ke buku nilai Hadir.</p>;
  }

  const nh = mod.nh;
  const kolomOpt = k ? nh.kolomList(k) : [];
  const nb = new Map(nilai.map(g => [g.student_id, g]));
  const pasang = cocok.filter(r => pilih[r.id] && nh.skor(r) != null).map(r => [pilih[r.id], nh.skor(r) as number] as [string, number]);
  const ubah = nh.terapkan(nilai, pasang, kolom, timpa);
  const simpanLink = (a: boolean, sync = '') =>
    mod.lib.apiJson('links', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'game', ref: linkId, collector: linkId, title, class_id: kid, class_name: k?.nama || '', kolom, auto: a, synced_at: sync }),
    });

  const masukkan = async () => {
    if (!k) return;
    if (timpa && ubah.some(g => nh.nilaiDi(nb.get(g.student_id), kolom) != null) && !window.confirm('Sebagian murid sudah punya nilai di kolom ini. Timpa dengan nilai game?')) return;
    setSibuk(true);
    setPesan('');
    try {
      const sb = mod.lib.db();
      const { data } = await sb.auth.getSession();
      await nh.simpan(sb, data.session?.user.id || '', k.id, ubah);
      await simpanLink(auto, new Date().toISOString());
      const [m, n] = await Promise.all([nh.muridHadir(sb, k.id), nh.nilaiHadir(sb, k.id)]);
      setMurid(m);
      setNilai(n);
      setPesan(ubah.length ? `${ubah.length} nilai masuk ke Hadir, kelas ${k.nama}.` : 'Tidak ada nilai baru untuk dimasukkan.');
    } catch (e) {
      setPesan(e instanceof Error ? e.message : String(e));
    }
    setSibuk(false);
  };

  const gantiAuto = async (a: boolean) => {
    setAuto(a);
    if (!k) return;
    try {
      await simpanLink(a);
      setPesan(a ? 'Nilai murid yang baru selesai akan masuk ke Hadir saat Hadir dibuka.' : 'Pemasukan otomatis dimatikan.');
    } catch (e) {
      setPesan(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <section className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 space-y-3" aria-labelledby={`gs-hadir-${linkId}`}>
      <div>
        <h4 id={`gs-hadir-${linkId}`} className="text-sm font-bold text-[#080b14]">Masukkan ke nilai Hadir</h4>
        <p className="text-xs text-zinc-600 mt-0.5">XP game diubah menjadi nilai 1-100 sebelum masuk ke Hadir. Diambil dari percobaan terbaik murid yang selesai. Nama dicocokkan dengan daftar murid di Hadir.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-zinc-700">
          Kelas di Hadir
          <select className="gs-input mt-1" value={kid} onChange={e => setKid(e.target.value)}>
            <option value="">Pilih kelas</option>
            {kelas.map(x => (
              <option key={x.id} value={x.id}>{x.nama}</option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-semibold text-zinc-700">
          Kolom nilai
          <select className="gs-input mt-1" value={kolom} disabled={!k} onChange={e => setKolom(e.target.value)}>
            {kolomOpt.map(o => (
              <option key={o.v} value={o.v}>{o.t}</option>
            ))}
          </select>
        </label>
      </div>
      {k && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-zinc-700">
              Nilai terendah murid yang selesai (1-90)
              <input type="number" inputMode="numeric" min={1} max={90} className="gs-input mt-1" value={konv.min} onChange={e => ubahKonv({ min: Number(e.target.value) })} />
            </label>
            <label className="block text-xs font-semibold text-zinc-700">
              Nilai 100 diperoleh pada XP (% dari XP maksimal)
              <input type="number" inputMode="numeric" min={10} max={100} className="gs-input mt-1" value={konv.target} onChange={e => ubahKonv({ target: Number(e.target.value) })} />
            </label>
          </div>
          <p className="text-xs text-zinc-600">Contoh: terendah 50 dan target 80% berarti XP 0 jadi nilai 50, XP 80% dari maksimal atau lebih jadi nilai 100. Pengaturan ini tersimpan di peramban ini dan dipakai juga oleh pemasukan otomatis.</p>
          <label className="flex items-start gap-2 text-xs text-zinc-700">
            <input type="checkbox" className="mt-0.5" checked={auto} onChange={e => gantiAuto(e.target.checked)} />
            <span>Masukkan otomatis setiap Hadir dibuka: hanya nama yang sama persis dan kolom yang masih kosong.</span>
          </label>
          <label className="flex items-start gap-2 text-xs text-zinc-700">
            <input type="checkbox" className="mt-0.5" checked={timpa} onChange={e => setTimpa(e.target.checked)} />
            <span>Timpa nilai yang sudah terisi di kolom ini</span>
          </label>
          {cocok.length === 0 ? (
            <p className="text-xs text-zinc-600">Belum ada murid yang menyelesaikan game ini. Nyalakan pemasukan otomatis agar nilai masuk sendiri ke kelas {k.nama}.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse tabular-nums min-w-[520px]">
                <thead>
                  <tr className="border-b border-[#e5e0da] text-left text-zinc-600">
                    <th className="py-1.5 pr-2">Nama di game</th>
                    <th className="py-1.5 pr-2">Skor</th>
                    <th className="py-1.5 pr-2">Nilai</th>
                    <th className="py-1.5 pr-2">Murid di Hadir</th>
                    <th className="py-1.5">Nilai di Hadir</th>
                  </tr>
                </thead>
                <tbody>
                  {cocok.slice(0, 300).map(r => (
                    <tr key={r.id} className="border-b border-[#e5e0da]/70 last:border-0">
                      <td className="py-1.5 pr-2 font-semibold break-words">{r.name}</td>
                      <td className="py-1.5 pr-2">{String(r.result?.xp ?? '-')}/{String(r.result?.xp_max ?? '-')}</td>
                      <td className="py-1.5 pr-2 font-bold">{nh.skor(r)}</td>
                      <td className="py-1.5 pr-2">
                        <select className="gs-input !py-1 !text-xs" aria-label={`Murid di Hadir untuk ${r.name}`} value={pilih[r.id] || ''} onChange={e => setPilih({ ...pilih, [r.id]: e.target.value })}>
                          <option value="">Lewati</option>
                          {murid.map(m => (
                            <option key={m.id} value={m.id}>{m.no ? `${m.no}. ` : ''}{m.nama}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-1.5">{pilih[r.id] ? nh.nilaiDi(nb.get(pilih[r.id]), kolom) ?? '-' : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button type="button" onClick={masukkan} disabled={sibuk || !ubah.length} className="gs-btn-primary w-full py-2.5 text-sm disabled:opacity-50">
            {sibuk ? 'Menyimpan…' : ubah.length ? `Masukkan ${ubah.length} nilai ke Hadir` : 'Semua nilai sudah masuk'}
          </button>
        </>
      )}
      {pesan && <p role="status" className="text-xs font-semibold text-emerald-800">{pesan}</p>}
    </section>
  );
}
