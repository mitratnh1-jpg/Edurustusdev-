import { useEffect, useMemo, useState } from 'react';
import type { Kelas, Kiriman, KonversiXp, Link, Murid, Nilai } from '../akun/nilaiHadir';
import { masukHadir, type ModulAkun, type ModulNilai } from './sambungHadir';

interface KeHadirProps {
  jenis: 'game' | 'ruang' | 'live';
  refId: string;
  title: string;
  susun: (nh: ModulNilai, k: KonversiXp) => Kiriman[];
  gaya?: 'gs' | 'rt';
}

const INGAT = 'edu.hadir.pilihan.';

function pilihanLama(kunci: string): { kid?: string; kolom?: string } {
  try {
    return JSON.parse(localStorage.getItem(INGAT + kunci) || '{}') as { kid?: string; kolom?: string };
  } catch {
    return {};
  }
}

export function KeHadir({ jenis, refId, title, susun, gaya = 'gs' }: KeHadirProps) {
  const [mod, setMod] = useState<{ nh: ModulNilai; lib: ModulAkun; uid: string } | null>(null);
  const [kelas, setKelas] = useState<Kelas[] | null>(null);
  const [kid, setKid] = useState('');
  const [kolom, setKolom] = useState('f0');
  const [auto, setAuto] = useState(false);
  const [timpa, setTimpa] = useState(false);
  const [murid, setMurid] = useState<Murid[]>([]);
  const [nilai, setNilai] = useState<Nilai[]>([]);
  const [pilih, setPilih] = useState<Record<string, string>>({});
  const [tolak, setTolak] = useState<Record<string, boolean>>({});
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);
  const [konv, setKonv] = useState<KonversiXp>({ min: 0, target: 100 });
  const pakaiXp = jenis !== 'live';
  const isian = `${gaya}-input`;
  const utama = gaya === 'gs' ? 'gs-btn-primary' : 'rt-btn rt-btn-primary';

  useEffect(() => {
    let hidup = true;
    masukHadir()
      .then(async m => {
        if (!hidup) return;
        const awal = m.nh.muatKonversi(refId);
        setMod(m);
        setKonv(awal);
        const [k, l] = await Promise.all([
          m.nh.kelasHadir(m.lib.db()),
          jenis === 'game' ? m.lib.apiJson<{ links: Link[] }>('links').catch(() => ({ links: [] as Link[] })) : Promise.resolve({ links: [] as Link[] }),
        ]);
        if (!hidup) return;
        setKelas(k);
        const ada = (l.links || []).find(x => x.kind === jenis && x.ref === refId);
        const ingat = ada ? { kid: ada.class_id, kolom: ada.kolom } : pilihanLama(refId);
        if (ingat.kolom) setKolom(ingat.kolom);
        if (ada) setAuto(Boolean(ada.auto));
        if (ingat.kid && k.some(x => x.id === ingat.kid)) {
          setKid(ingat.kid);
          return;
        }
        const hit = new Map<string, number>();
        susun(m.nh, awal).forEach(r => hit.set(m.nh.norm(r.cls), (hit.get(m.nh.norm(r.cls)) || 0) + 1));
        const best = [...k].sort((a, b) => (hit.get(m.nh.norm(b.nama)) || 0) - (hit.get(m.nh.norm(a.nama)) || 0))[0];
        if (best && hit.get(m.nh.norm(best.nama))) setKid(best.id);
      })
      .catch(e => hidup && setPesan(e instanceof Error ? e.message : String(e)));
    return () => {
      hidup = false;
    };
  }, [refId, jenis]);

  const k = kelas?.find(x => x.id === kid);
  const semua = useMemo(() => (mod ? susun(mod.nh, konv) : []), [mod, susun, konv]);
  const rows = useMemo(() => (mod && k && kelas ? mod.nh.milikKelas(semua, k.nama, kelas) : semua), [mod, k, kelas, semua]);

  useEffect(() => {
    if (!mod || !kid) {
      setMurid([]);
      setNilai([]);
      return;
    }
    let hidup = true;
    Promise.all([mod.nh.muridHadir(mod.lib.db(), kid), mod.nh.nilaiHadir(mod.lib.db(), kid)])
      .then(([m, n]) => {
        if (!hidup) return;
        setMurid(m);
        setNilai(n);
      })
      .catch(e => hidup && setPesan(e instanceof Error ? e.message : String(e)));
    return () => {
      hidup = false;
    };
  }, [mod, kid]);

  useEffect(() => {
    if (mod) setPilih(mod.nh.cocokkan(rows, murid));
  }, [mod, rows, murid]);

  if (!kelas || !mod) {
    return (
      <section className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 text-xs text-zinc-700" aria-live="polite">
        {pesan || 'Menyiapkan sambungan ke Hadir…'}
      </section>
    );
  }
  if (!kelas.length) {
    return <p className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 text-xs text-zinc-700">Buat kelas dan daftar murid di Hadir dulu agar nilai ini bisa masuk ke buku nilai Hadir.</p>;
  }

  const nh = mod.nh;
  const kolomOpt = k ? nh.kolomList(k) : [];
  const nb = new Map(nilai.map(g => [g.student_id, g]));
  const siap = rows.filter(r => pilih[r.id] && nh.skor(r) != null);
  const pasang = siap.filter(r => !tolak[r.id]).map(r => [pilih[r.id], nh.skor(r) as number] as [string, number]);
  const ubah = nh.terapkan(nilai, pasang, kolom, timpa);

  const ingatkan = (a: string, b: string) => {
    try {
      localStorage.setItem(INGAT + refId, JSON.stringify({ kid: a, kolom: b }));
    } catch {
      return;
    }
  };
  const ubahKonv = (b: Partial<KonversiXp>) => {
    const n = nh.rapikanKonversi({ ...konv, ...b });
    setKonv(n);
    nh.simpanKonversi(refId, n);
  };
  const simpanLink = (a: boolean, sync = '') =>
    mod.lib.apiJson('links', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: jenis, ref: refId, collector: refId, title, class_id: kid, class_name: k?.nama || '', kolom, auto: a, synced_at: sync }),
    });

  const masukkan = async () => {
    if (!k) return;
    if (timpa && ubah.some(g => nh.nilaiDi(nb.get(g.student_id), kolom) != null) && !window.confirm('Sebagian murid sudah punya nilai di kolom ini. Timpa dengan nilai yang disetujui?')) return;
    setSibuk(true);
    setPesan('');
    try {
      await nh.simpan(mod.lib.db(), mod.uid, k.id, ubah);
      ingatkan(kid, kolom);
      if (jenis === 'game') await simpanLink(auto, new Date().toISOString());
      setNilai(await nh.nilaiHadir(mod.lib.db(), k.id));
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
    <section className="rounded-xl border border-[#e5e0da] bg-[#f4f1ec] p-4 space-y-3" aria-labelledby={`hadir-${refId}`}>
      <div>
        <h4 id={`hadir-${refId}`} className="text-sm font-bold text-[#080b14]">Masukkan ke nilai Hadir</h4>
        <p className="text-xs text-zinc-700 mt-0.5">
          {pakaiXp ? 'XP diubah menjadi nilai 0-100, diambil dari hasil terbaik murid yang selesai.' : 'Nilai 0-100 dihitung dari jawaban tepat dibagi jumlah soal yang punya kunci.'} Periksa dulu, hilangkan centang yang tidak disetujui, lalu masukkan. Yang masuk hanya nilai; absen tetap dibuat di Hadir.
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-zinc-700">
          Kelas di Hadir
          <select className={`${isian} mt-1`} value={kid} onChange={e => { setKid(e.target.value); ingatkan(e.target.value, kolom); }}>
            <option value="">Pilih kelas</option>
            {kelas.map(x => <option key={x.id} value={x.id}>{x.nama}</option>)}
          </select>
        </label>
        <label className="block text-xs font-semibold text-zinc-700">
          Kolom nilai
          <select className={`${isian} mt-1`} value={kolom} disabled={!k} onChange={e => { setKolom(e.target.value); ingatkan(kid, e.target.value); }}>
            {kolomOpt.map(o => <option key={o.v} value={o.v}>{o.t}</option>)}
          </select>
        </label>
      </div>
      {k && (
        <>
          {pakaiXp && (
            <details className="rounded-lg border border-[#e5e0da] bg-white p-2">
              <summary className="cursor-pointer text-xs font-semibold text-zinc-800">Atur konversi XP (terendah {konv.min}, nilai 100 pada {konv.target}% XP)</summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-zinc-700">
                  Nilai terendah murid yang selesai (0-90)
                  <input type="number" inputMode="numeric" min={0} max={90} className={`${isian} mt-1`} value={konv.min} onChange={e => ubahKonv({ min: Number(e.target.value) })} />
                </label>
                <label className="block text-xs font-semibold text-zinc-700">
                  Nilai 100 diperoleh pada XP (% dari XP maksimal)
                  <input type="number" inputMode="numeric" min={10} max={100} className={`${isian} mt-1`} value={konv.target} onChange={e => ubahKonv({ target: Number(e.target.value) })} />
                </label>
              </div>
              <p className="mt-2 text-xs text-zinc-700">Contoh: terendah 50 dan target 80% berarti XP 0 jadi nilai 50, dan XP 80% dari maksimal atau lebih jadi nilai 100. Tersimpan di peramban ini.</p>
            </details>
          )}
          {jenis === 'game' && (
            <label className="flex items-start gap-2 text-xs text-zinc-700">
              <input type="checkbox" className="mt-0.5" checked={auto} onChange={e => gantiAuto(e.target.checked)} />
              <span>Setujui otomatis: nilai baru masuk setiap Hadir dibuka, hanya untuk nama yang sama persis dan kolom yang masih kosong.</span>
            </label>
          )}
          <label className="flex items-start gap-2 text-xs text-zinc-700">
            <input type="checkbox" className="mt-0.5" checked={timpa} onChange={e => setTimpa(e.target.checked)} />
            <span>Timpa nilai yang sudah terisi di kolom ini</span>
          </label>
          {rows.length === 0 ? (
            <p className="text-xs text-zinc-700">Belum ada hasil murid untuk kelas {k.nama}.</p>
          ) : (
            <div className="overflow-x-auto" role="region" aria-label="Tabel persetujuan nilai" tabIndex={0}>
              <table className="w-full text-xs border-collapse tabular-nums min-w-[520px]">
                <thead>
                  <tr className="border-b border-[#e5e0da] text-left text-zinc-700">
                    <th className="py-1.5 pr-2">Setuju</th>
                    <th className="py-1.5 pr-2">Nama</th>
                    {pakaiXp && <th className="py-1.5 pr-2">XP</th>}
                    <th className="py-1.5 pr-2">Nilai</th>
                    <th className="py-1.5 pr-2">Murid di Hadir</th>
                    <th className="py-1.5">Nilai di Hadir</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 300).map(r => (
                    <tr key={r.id} className="border-b border-[#e5e0da]/70 last:border-0">
                      <td className="py-1.5 pr-2"><input type="checkbox" aria-label={`Setujui nilai ${r.name}`} disabled={!pilih[r.id]} checked={Boolean(pilih[r.id]) && !tolak[r.id]} onChange={e => setTolak({ ...tolak, [r.id]: !e.target.checked })} /></td>
                      <td className="py-1.5 pr-2 font-semibold break-words">{r.name || 'Tanpa nama'}{r.cls ? <span className="font-normal text-zinc-700"> · {r.cls}</span> : null}</td>
                      {pakaiXp && <td className="py-1.5 pr-2">{String(r.result?.xp ?? '-')}/{String(r.result?.xp_max ?? '-')}</td>}
                      <td className="py-1.5 pr-2 font-bold">{nh.skor(r)}</td>
                      <td className="py-1.5 pr-2">
                        <select className={`${isian} !py-1 !text-xs`} aria-label={`Murid di Hadir untuk ${r.name}`} value={pilih[r.id] || ''} onChange={e => setPilih({ ...pilih, [r.id]: e.target.value })}>
                          <option value="">Lewati</option>
                          {murid.map(m => <option key={m.id} value={m.id}>{m.no ? `${m.no}. ` : ''}{m.nama}</option>)}
                        </select>
                      </td>
                      <td className="py-1.5">{pilih[r.id] ? nh.nilaiDi(nb.get(pilih[r.id]), kolom) ?? 'kosong' : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <button type="button" onClick={masukkan} disabled={sibuk || !ubah.length} className={`${utama} w-full py-2.5 text-sm disabled:opacity-50`}>
            {sibuk ? 'Menyimpan…' : ubah.length ? `Masukkan ${ubah.length} nilai ke Hadir` : 'Tidak ada nilai baru'}
          </button>
        </>
      )}
      {pesan && <p role="status" className="text-xs font-semibold text-emerald-900">{pesan}</p>}
    </section>
  );
}
