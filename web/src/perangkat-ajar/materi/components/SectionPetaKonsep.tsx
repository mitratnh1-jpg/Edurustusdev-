import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronDown, Download, Network, Plus, Trash2, Upload } from 'lucide-react';
import type { JenisRelasi, KonsepPembelajaran, PetaKonsep, PromptFormData, TujuanTerukur, SumberRujukan } from '../types';
import {
  LAPISAN,
  SEMUA_LAPISAN,
  deteksiJenjang,
  eksporRancangan,
  hapusKonsep,
  hapusTujuan,
  imporRancangan,
  konsepBaru,
  lapisanAktif,
  PROFIL_JENJANG,
  petaDari,
  petaSiap,
  petaStrukturalSiap,
  tujuanBaru,
  analisisUrutanBelajar,
  urutanBelajar,
  validasiRancangan,
  type SlideRingkas,
} from '../utils/rancangan';

interface Props {
  data: PromptFormData;
  onChange: <K extends keyof PromptFormData>(field: K, value: PromptFormData[K]) => void;
  /** Slide unit ini (opsional). Bila ada, indikator kesesuaian slide ikut dinilai. */
  slides?: SlideRingkas[];
}

const kolom =
  'w-full px-3 py-2 text-sm border-2 border-stone-900 rounded bg-[#FAF7F2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-stone-900 transition-all';
const label = 'block text-xs font-bold uppercase text-stone-800 mb-1';
const kecil = 'text-[11px] text-stone-600 mt-1';

const JENIS_RELASI: { id: JenisRelasi; nama: string }[] = [
  { id: 'sebab-akibat', nama: 'sebab-akibat' },
  { id: 'bagian', nama: 'bagian-keseluruhan' },
  { id: 'perbandingan', nama: 'perbandingan' },
  { id: 'pengembangan', nama: 'pengembangan (lanjutan)' },
];

/** Daftar satu butir per baris. Baris kosong dipertahankan saat mengetik dan diabaikan saat dipakai. */
const DaftarBaris: React.FC<{
  nama: string;
  nilai: string[];
  onUbah: (v: string[]) => void;
  petunjuk?: string;
  baris?: number;
}> = ({ nama, nilai, onUbah, petunjuk, baris = 2 }) => (
  <div>
    <label className={label}>{nama}</label>
    <textarea
      rows={baris}
      value={nilai.join('\n')}
      onChange={(e) => onUbah(e.target.value === '' ? [] : e.target.value.split('\n'))}
      placeholder={petunjuk}
      className={kolom}
      style={{ fontSize: 16 }}
    />
    <p className={kecil}>Satu butir per baris.</p>
  </div>
);

const Judul: React.FC<{ nomor: string; warna: string; judul: string; ket?: string; children?: React.ReactNode }> = ({ nomor, warna, judul, ket, children }) => (
  <div className="border-b-2 border-stone-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2" style={{ background: warna }}>
    <div className="flex items-center gap-2 min-w-0">
      <span className="w-6 h-6 rounded border border-stone-900 bg-white flex items-center justify-center font-bold text-xs neo-shadow-sm shrink-0">{nomor}</span>
      <div className="min-w-0">
        <h3 className="font-heading font-bold text-sm tracking-tight text-stone-900 uppercase">{judul}</h3>
        {ket && <p className="text-[11px] text-stone-700 normal-case">{ket}</p>}
      </div>
    </div>
    {children}
  </div>
);

export const SectionPetaKonsep: React.FC<Props> = ({ data, onChange, slides }) => {
  const peta = petaDari(data);
  const aktif = lapisanAktif(data.kedalaman);
  const jenjang = deteksiJenjang(data);
  const [terbuka, setTerbuka] = useState<Record<string, boolean>>({});
  const [pesanImpor, setPesanImpor] = useState<{ ok: boolean; teks: string } | null>(null);
  const berkas = useRef<HTMLInputElement>(null);

  const validasi = useMemo(() => validasiRancangan(data, slides), [data, slides]);
  const siap = petaStrukturalSiap(data);

  /** Perubahan substansi membuat approval lama kedaluwarsa dan menaikkan revisi. */
  const simpan = (next: PetaKonsep, tetapSetuju = false) => {
    const sebelumnya = peta.approval?.currentRevision || 1;
    const revisi = tetapSetuju ? sebelumnya : sebelumnya + 1;
    const approval = tetapSetuju
      ? { status: 'approved' as const, currentRevision: sebelumnya, approvedRevision: sebelumnya, approvedAt: new Date().toISOString() }
      : { status: 'revision-required' as const, currentRevision: revisi, approvedRevision: peta.approval?.approvedRevision };
    onChange('petaKonsep', { ...next, disetujui: tetapSetuju ? true : false, approval });
  };

  const ubahKonsep = (id: string, patch: Partial<KonsepPembelajaran>) =>
    simpan({ ...peta, konsep: peta.konsep.map((k) => (k.id === id ? { ...k, ...patch } : k)) });
  const ubahTujuan = (id: string, patch: Partial<TujuanTerukur>) =>
    simpan({ ...peta, tujuan: peta.tujuan.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

  const tambahSumber = () => {
    const sumber: SumberRujukan = { id: `src-${Date.now().toString(36)}`, judul: '', penulis: '', tahun: '', penerbit: '', url: '', jenis: 'situs', statusVerifikasi: 'belum-diverifikasi', catatan: '' };
    simpan({ ...peta, sumberRujukan: [...(peta.sumberRujukan || []), sumber] });
  };
  const ubahSumber = (id: string, patch: Partial<SumberRujukan>) => simpan({ ...peta, sumberRujukan: (peta.sumberRujukan || []).map((x) => x.id === id ? { ...x, ...patch } : x) });

  const tambahKonsep = () => {
    const k = konsepBaru();
    simpan({ ...peta, konsep: [...peta.konsep, k] });
    setTerbuka((p) => ({ ...p, [k.id]: true }));
  };

  const unduh = () => {
    const url = URL.createObjectURL(new Blob([eksporRancangan(data)], { type: 'application/json;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `rancangan-${(data.topikMateri || 'materi').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const baca = (f: File | undefined) => {
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) {
      setPesanImpor({ ok: false, teks: 'Berkas terlalu besar (maksimal 2 MB).' });
      return;
    }
    const r = new FileReader();
    r.onload = () => {
      const hasil = imporRancangan(String(r.result || ''));
      setPesanImpor({ ok: hasil.ok, teks: hasil.pesan });
      if (hasil.ok && hasil.patch) {
        (Object.keys(hasil.patch) as (keyof PromptFormData)[]).forEach((k) => onChange(k, hasil.patch![k] as never));
      }
    };
    r.onerror = () => setPesanImpor({ ok: false, teks: 'Berkas tidak dapat dibaca.' });
    r.readAsText(f);
    if (berkas.current) berkas.current.value = '';
  };

  const warnaSkor = (n: number | null) => (n === null ? 'bg-stone-300' : n >= 80 ? 'bg-emerald-500' : n >= 60 ? 'bg-amber-400' : 'bg-rose-500');
  const analisis = analisisUrutanBelajar(peta);
  const tertata = analisis.konsep;

  return (
    <div className="space-y-6">
      {/* Kerangka */}
      <div className="border-2 border-stone-900 bg-white rounded-lg neo-shadow overflow-hidden">
        <Judul nomor="3b" warna="#BAE6FD" judul="Peta Konsep: Masalah, Tujuan, dan Capaian" ket="Peta konsep adalah kerangka yang mengendalikan materi dan slide.">
          <Network className="w-4 h-4 text-stone-800" aria-hidden />
        </Judul>
        <div className="p-4 sm:p-5 space-y-4">
          <div>
            <label className={label}>Masalah utama</label>
            <textarea
              rows={2}
              value={peta.masalahUtama}
              onChange={(e) => simpan({ ...peta, masalahUtama: e.target.value })}
              placeholder="mis. Mengapa sepeda motor membutuhkan jarak pengereman lebih panjang di jalan basah?"
              className={kolom}
              style={{ fontSize: 16 }}
            />
          </div>
          <div>
            <label className={label}>Capaian akhir</label>
            <textarea
              rows={2}
              value={peta.capaianAkhir}
              onChange={(e) => simpan({ ...peta, capaianAkhir: e.target.value })}
              placeholder="mis. Murid mampu menjelaskan, menganalisis, dan menyusun prosedur pemeriksaan sistem pengereman secara tepat dan aman."
              className={kolom}
              style={{ fontSize: 16 }}
            />
          </div>
          {jenjang && (
            <p className="text-[11px] text-stone-700 bg-[#F0F9FF] border border-sky-300 rounded px-2.5 py-2">
              Jenjang terdeteksi <b>{jenjang}</b>: materi bersifat {PROFIL_JENJANG[jenjang].karakter}. Bentuk penerapan yang cocok: {PROFIL_JENJANG[jenjang].penerapan}.
            </p>
          )}
        </div>
      </div>

      {/* Tujuan terukur */}
      <div className="border-2 border-stone-900 bg-white rounded-lg neo-shadow overflow-hidden">
        <Judul nomor="3c" warna="#FDE68A" judul="Tujuan dan Keterukuran" ket="Tiap tujuan punya tindakan teramati, kriteria, dan bukti belajar.">
          <button type="button" onClick={() => simpan({ ...peta, tujuan: [...peta.tujuan, tujuanBaru()] })} className="rt-btn rt-btn-sm">
            <Plus className="w-3.5 h-3.5" /> Tujuan
          </button>
        </Judul>
        <div className="p-4 sm:p-5 space-y-3">
          {peta.tujuan.length === 0 && <p className="text-xs text-stone-600 italic">Belum ada tujuan terukur. Tambahkan minimal satu.</p>}
          {peta.tujuan.map((t, i) => (
            <div key={t.id} className="border-2 border-stone-300 rounded-lg p-3 space-y-2 bg-[#FCFBFA]">
              <div className="flex items-start gap-2">
                <span className="font-mono text-[11px] font-black bg-white border border-stone-900 rounded px-1.5 py-0.5 mt-1 shrink-0">T{i + 1}</span>
                <textarea
                  rows={2}
                  aria-label={`Pernyataan tujuan ${i + 1}`}
                  value={t.pernyataan}
                  onChange={(e) => ubahTujuan(t.id, { pernyataan: e.target.value })}
                  placeholder="Pernyataan tujuan, diawali kata kerja operasional"
                  className={kolom}
                  style={{ fontSize: 16 }}
                />
                <button type="button" aria-label={`Hapus tujuan ${i + 1}`} onClick={() => simpan(hapusTujuan(peta, t.id))} className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className={label}>Tindakan teramati</label>
                  <input type="text" value={t.tindakanTeramati} onChange={(e) => ubahTujuan(t.id, { tindakanTeramati: e.target.value })} placeholder="mis. menyusun lembar pemeriksaan komponen" className={kolom} style={{ fontSize: 16 }} />
                </div>
                <div>
                  <label className={label}>Bukti belajar</label>
                  <input type="text" value={t.buktiBelajar} onChange={(e) => ubahTujuan(t.id, { buktiBelajar: e.target.value })} placeholder="mis. lembar pemeriksaan terisi dan rekomendasi tindakan" className={kolom} style={{ fontSize: 16 }} />
                </div>
              </div>
              <DaftarBaris nama="Kriteria ketercapaian" nilai={t.kriteria} onUbah={(v) => ubahTujuan(t.id, { kriteria: v })} petunjuk="mis. Minimal 4 dari 5 komponen diperiksa sesuai urutan" />
            </div>
          ))}
        </div>
      </div>

      {/* Konsep */}
      <div className="border-2 border-stone-900 bg-white rounded-lg neo-shadow overflow-hidden">
        <Judul nomor="3d" warna="#BBF7D0" judul="Konsep dan Hubungan Antarkonsep" ket={`${peta.konsep.length} konsep. Urutan pembahasan mengikuti prasyarat dan hubungan pengembangan.`}>
          <button type="button" onClick={tambahKonsep} className="rt-btn rt-btn-sm">
            <Plus className="w-3.5 h-3.5" /> Konsep
          </button>
        </Judul>
        <div className="p-4 sm:p-5 space-y-3">
          {analisis.siklus.length > 0 && <div className="border-2 border-red-500 bg-red-50 rounded-lg p-3 text-xs text-red-900"><b>Siklus prasyarat terdeteksi.</b> Urutan belum dapat ditentukan untuk: {analisis.siklus.flat().join(', ')}. Putus salah satu arah hubungan.</div>}
          {analisis.prasyaratTidakValid.length > 0 && <div className="border-2 border-amber-500 bg-amber-50 rounded-lg p-3 text-xs text-amber-900"><b>Referensi prasyarat rusak.</b> Ada ID konsep yang tidak ditemukan; periksa pilihan prasyarat.</div>}
          {peta.konsep.length === 0 && <p className="text-xs text-stone-600 italic">Belum ada konsep. Tambahkan konsep utama lalu subkonsepnya. Anda juga bisa membiarkan kosong agar AI merancang peta lebih dulu dan menunggu persetujuan Anda.</p>}

          {peta.konsep.length > 0 && <section className="rounded-lg border-2 border-sky-300 bg-sky-50 p-3 space-y-2" aria-label="Peta hubungan konsep">
            <div className="flex items-center justify-between gap-2"><b className="text-xs uppercase tracking-wide">Peta hubungan konsep</b><span className="text-[10px] text-stone-600">Urutan belajar dari prasyarat ke konsep lanjutan</span></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {tertata.map((node, index) => <div key={node.id} className="min-w-0 rounded-lg border-2 border-stone-900 bg-white p-2 shadow-[2px_2px_0_#1c1917]">
                <div className="text-[10px] font-mono text-stone-500">NODE {index + 1}</div><div className="font-semibold text-xs break-words">{node.judul || 'Konsep tanpa judul'}</div>
                {node.prasyaratIds.length > 0 && <div className="mt-1 text-[10px] text-sky-800">← Prasyarat: {node.prasyaratIds.map(id => peta.konsep.find(k => k.id === id)?.judul || 'Referensi hilang').join(', ')}</div>}
                {node.relasi.length > 0 && <div className="mt-1 text-[10px] text-emerald-800">Relasi: {node.relasi.map(r => `${r.jenis} → ${peta.konsep.find(k => k.id === r.targetId)?.judul || 'Referensi hilang'}`).join('; ')}</div>}
              </div>)}
            </div>
            <p className="text-[10px] text-stone-600">Tampilan ini memiliki alternatif daftar di bawah, sehingga tetap dapat digunakan dengan keyboard dan layar kecil.</p>
          </section>}

          {tertata.map((k, i) => {
            const buka = terbuka[k.id] ?? false;
            const lainnya = peta.konsep.filter((x) => x.id !== k.id);
            return (
              <div key={k.id} className="border-2 border-stone-900 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setTerbuka((p) => ({ ...p, [k.id]: !buka }))}
                  aria-expanded={buka}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-left bg-[#F0FDF4] min-h-12"
                >
                  <span className="font-mono text-[11px] font-black bg-white border border-stone-900 rounded px-1.5 py-0.5 shrink-0">{i + 1}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-sm text-stone-900 truncate">{k.judul || '(konsep tanpa judul)'}</span>
                    <span className="block text-[11px] text-stone-600 truncate">
                      {(k.subKonsepNodes?.length || k.subKonsep.filter((x) => x.trim()).length)} subkonsep · {k.relasi.length} hubungan · {k.indikator.filter((x) => x.trim()).length} indikator
                    </span>
                  </span>
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${buka ? 'rotate-180' : ''}`} aria-hidden />
                </button>

                {buka && (
                  <div className="p-3 space-y-3 bg-white">
                    <div className="flex items-start gap-2">
                      <input type="text" aria-label="Judul konsep" value={k.judul} onChange={(e) => ubahKonsep(k.id, { judul: e.target.value })} placeholder="Judul konsep, mis. Gaya gesek pada ban dan jalan basah" className={kolom} style={{ fontSize: 16 }} />
                      <button type="button" aria-label="Hapus konsep" onClick={() => simpan(hapusKonsep(peta, k.id))} className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-rose-50">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div>
                      <label className={label}>Penjelasan singkat konsep</label>
                      <textarea rows={2} value={k.deskripsi} onChange={(e) => ubahKonsep(k.id, { deskripsi: e.target.value })} className={kolom} style={{ fontSize: 16 }} />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="md:col-span-2 rounded-lg border border-violet-300 bg-violet-50 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2"><b className={label}>Subkonsep terstruktur</b><button type="button" className="rt-btn rt-btn-sm" onClick={() => ubahKonsep(k.id, { subKonsepNodes: [...(k.subKonsepNodes || []), { id: `sub-${Date.now().toString(36)}`, judul: '', deskripsi: '', indikator: [], contoh: [] }] })}><Plus className="w-3 h-3"/> Subkonsep</button></div>
                        {(k.subKonsepNodes || []).map((sub, si) => <div key={sub.id} className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded border border-violet-200 bg-white p-2">
                          <input className={kolom} value={sub.judul} placeholder={`Nama subkonsep ${si + 1}`} onChange={e => ubahKonsep(k.id, { subKonsepNodes: (k.subKonsepNodes || []).map(x => x.id === sub.id ? { ...x, judul: e.target.value } : x) })}/>
                          <button type="button" className="text-xs text-rose-700 underline text-left" onClick={() => ubahKonsep(k.id, { subKonsepNodes: (k.subKonsepNodes || []).filter(x => x.id !== sub.id) })}>Hapus subkonsep</button>
                          <textarea className={kolom} rows={2} value={sub.deskripsi} placeholder="Penjelasan subkonsep" onChange={e => ubahKonsep(k.id, { subKonsepNodes: (k.subKonsepNodes || []).map(x => x.id === sub.id ? { ...x, deskripsi: e.target.value } : x) })}/>
                          <DaftarBaris nama="Indikator subkonsep" nilai={sub.indikator} onUbah={v => ubahKonsep(k.id, { subKonsepNodes: (k.subKonsepNodes || []).map(x => x.id === sub.id ? { ...x, indikator: v } : x) })}/>
                          <DaftarBaris nama="Contoh subkonsep" nilai={sub.contoh} onUbah={v => ubahKonsep(k.id, { subKonsepNodes: (k.subKonsepNodes || []).map(x => x.id === sub.id ? { ...x, contoh: v } : x) })}/>
                        </div>)}
                        <DaftarBaris nama="Subkonsep teks lama (kompatibilitas)" nilai={k.subKonsep} onUbah={(v) => ubahKonsep(k.id, { subKonsep: v })} />
                      </div>
                      <div>
                        <label className={label}>Prasyarat berbasis konsep</label>
                        <select multiple value={k.prasyaratIds || []} onChange={(e) => ubahKonsep(k.id, { prasyaratIds: Array.from(e.target.selectedOptions, (o) => o.value), prasyarat: Array.from(e.target.selectedOptions, (o) => peta.konsep.find((x) => x.id === o.value)?.judul || o.value) })} className={kolom} style={{ fontSize: 16, minHeight: 80 }}>
                          {lainnya.map((x) => <option key={x.id} value={x.id}>{x.judul || '(konsep tanpa judul)'}</option>)}
                        </select>
                        <p className={kecil}>Pilih konsep yang wajib dipelajari lebih dahulu.</p>
                      </div>
                      <DaftarBaris nama="Catatan prasyarat lama" nilai={k.prasyarat} onUbah={(v) => ubahKonsep(k.id, { prasyarat: v })} petunjuk="Opsional; ID konsep di atas menjadi sumber urutan." />
                      <DaftarBaris nama="Indikator penguasaan" nilai={k.indikator} onUbah={(v) => ubahKonsep(k.id, { indikator: v })} petunjuk="Bukti bahwa konsep sudah dikuasai" />
                      <DaftarBaris nama="Miskonsepsi" nilai={k.miskonsepsi} onUbah={(v) => ubahKonsep(k.id, { miskonsepsi: v })} petunjuk="Kesalahan pemahaman yang perlu diantisipasi" />
                      <DaftarBaris nama="Contoh konkret" nilai={k.contoh} onUbah={(v) => ubahKonsep(k.id, { contoh: v })} />
                      <div>
                        <label className={label}>Penerapan dalam situasi nyata</label>
                        <textarea rows={2} value={k.penerapan} onChange={(e) => ubahKonsep(k.id, { penerapan: e.target.value })} className={kolom} style={{ fontSize: 16 }} />
                      </div>
                    </div>

                    {peta.tujuan.length > 0 && (
                      <fieldset>
                        <legend className={label}>Melayani tujuan</legend>
                        <div className="flex flex-wrap gap-2">
                          {peta.tujuan.map((t, ti) => {
                            const on = k.tujuanIds.includes(t.id);
                            return (
                              <label key={t.id} className={`flex items-center gap-1.5 text-xs border-2 rounded-full px-2.5 py-1.5 cursor-pointer ${on ? 'bg-[#FEF08A] border-stone-900' : 'bg-white border-stone-300'}`}>
                                <input type="checkbox" checked={on} onChange={() => ubahKonsep(k.id, { tujuanIds: on ? k.tujuanIds.filter((x) => x !== t.id) : [...k.tujuanIds, t.id] })} />
                                T{ti + 1}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>
                    )}

                    <div>
                      <label className={label}>Hubungan ke konsep lain</label>
                      {k.relasi.map((r, ri) => (
                        <div key={ri} className="flex flex-wrap items-center gap-2 mb-2">
                          <select
                            aria-label="Jenis hubungan"
                            value={r.jenis}
                            onChange={(e) => ubahKonsep(k.id, { relasi: k.relasi.map((x, xi) => (xi === ri ? { ...x, jenis: e.target.value as JenisRelasi } : x)) })}
                            className={`${kolom} !w-auto`}
                            style={{ fontSize: 16 }}
                          >
                            {JENIS_RELASI.map((j) => (
                              <option key={j.id} value={j.id}>{j.nama}</option>
                            ))}
                          </select>
                          <span className="text-xs">menuju</span>
                          <select
                            aria-label="Konsep tujuan hubungan"
                            value={r.targetId}
                            onChange={(e) => ubahKonsep(k.id, { relasi: k.relasi.map((x, xi) => (xi === ri ? { ...x, targetId: e.target.value } : x)) })}
                            className={`${kolom} !w-auto flex-1 min-w-0`}
                            style={{ fontSize: 16 }}
                          >
                            {!lainnya.some((x) => x.id === r.targetId) && <option value={r.targetId}>(konsep tidak ditemukan)</option>}
                            {lainnya.map((x) => (
                              <option key={x.id} value={x.id}>{x.judul || '(konsep tanpa judul)'}</option>
                            ))}
                          </select>
                          <button type="button" aria-label="Hapus hubungan" onClick={() => ubahKonsep(k.id, { relasi: k.relasi.filter((_, xi) => xi !== ri) })} className="w-10 h-10 flex items-center justify-center rounded-lg border-2 border-stone-900 bg-white hover:bg-rose-50">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        disabled={lainnya.length === 0}
                        onClick={() => ubahKonsep(k.id, { relasi: [...k.relasi, { targetId: lainnya[0].id, jenis: 'pengembangan' }] })}
                        className="rt-btn rt-btn-sm disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" /> Hubungan
                      </button>
                      <p className={kecil}>Hubungan "pengembangan" berarti konsep ini menjadi dasar bagi konsep tujuan, sehingga dibahas lebih dulu.</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Lapisan kedalaman */}
      <div className="border-2 border-stone-900 bg-white rounded-lg neo-shadow overflow-hidden">
        <Judul nomor="3e" warna="#FBCFE8" judul="Kedalaman Materi: Tujuh Lapisan" ket="Lapisan menjadi kerangka isi materi, bukan tujuh slide yang kaku." />
        <div className="p-4 sm:p-5 space-y-2">
          {LAPISAN.map((l) => {
            const on = aktif.includes(l.id);
            return (
              <label key={l.id} className={`flex items-start gap-3 border-2 rounded-lg p-3 cursor-pointer ${on ? 'border-stone-900 bg-[#FFF7ED]' : 'border-stone-300 bg-white'}`}>
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={on}
                  onChange={() => {
                    const next = on ? aktif.filter((x) => x !== l.id) : SEMUA_LAPISAN.filter((x) => x === l.id || aktif.includes(x));
                    onChange('kedalaman', { aktif: next.length > 0 ? next : SEMUA_LAPISAN });
                  }}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-stone-900">{l.nama}</span>
                  <span className="block text-[11px] text-stone-700">{l.fungsi}</span>
                  <span className="block text-[11px] text-stone-500">Di slide: {l.wujudSlide}</span>
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Validasi */}
      <div className="border-2 border-stone-900 bg-white rounded-lg neo-shadow overflow-hidden">
        <Judul nomor="3f" warna="#DDD6FE" judul="Validasi Kualitas Rancangan" ket="Dihitung dari rubrik tetap di bawah, bukan dari penilaian AI.">
          <span className="font-mono font-black text-lg" aria-label={`Skor rancangan ${validasi.skor} dari 100`}>{validasi.skor}/100</span>
        </Judul>
        <div className="p-4 sm:p-5 space-y-3">
          <ul className="space-y-2">
            {validasi.indikator.map((h) => (
              <li key={h.kode}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold w-36 shrink-0">{h.nama}</span>
                  <div className="flex-1 h-3 rounded-full bg-stone-200 border border-stone-400 overflow-hidden" role="img" aria-label={`${h.nama}: ${h.skor === null ? 'belum dinilai' : `${h.skor} dari 100`}`}>
                    <div className={`h-full ${warnaSkor(h.skor)}`} style={{ width: `${h.skor ?? 0}%` }} />
                  </div>
                  <span className="font-mono text-[11px] w-14 text-right shrink-0">{h.skor === null ? 'belum' : `${h.skor}/100`}</span>
                </div>
                <p className="text-[10px] text-stone-500 ml-[9.5rem]">{h.rubrik}</p>
              </li>
            ))}
          </ul>

          {validasi.rekomendasi.length > 0 ? (
            <div className="border-2 border-amber-500 bg-amber-50 rounded-lg p-3">
              <p className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-1.5">
                <AlertTriangle className="w-4 h-4" aria-hidden /> Rekomendasi perbaikan
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs text-stone-800">
                {validasi.rekomendasi.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs font-bold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden /> Semua indikator terpenuhi.
            </p>
          )}

          {/* Sumber rujukan akademik */}
          <section className="border-t-2 border-stone-200 pt-3 space-y-3">
            <div className="flex items-center justify-between gap-2"><div><h4 className="text-xs font-black uppercase">Sumber dan verifikasi materi</h4><p className={kecil}>Catat referensi yang dipakai; pemeriksaan guru bukan verifikasi otomatis.</p></div><button type="button" onClick={tambahSumber} className="rt-btn rt-btn-sm"><Plus className="w-3.5 h-3.5"/> Sumber</button></div>
            {(peta.sumberRujukan || []).map(src => <div key={src.id} className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded-lg border border-violet-300 p-3 bg-violet-50">
              <input className={kolom} value={src.judul} onChange={e => ubahSumber(src.id, { judul: e.target.value })} placeholder="Judul sumber" aria-label="Judul sumber"/>
              <input className={kolom} value={src.penulis} onChange={e => ubahSumber(src.id, { penulis: e.target.value })} placeholder="Penulis/lembaga" aria-label="Penulis atau lembaga"/>
              <input className={kolom} value={src.tahun} onChange={e => ubahSumber(src.id, { tahun: e.target.value })} placeholder="Tahun" aria-label="Tahun sumber"/>
              <input className={kolom} value={src.penerbit} onChange={e => ubahSumber(src.id, { penerbit: e.target.value })} placeholder="Penerbit/jurnal" aria-label="Penerbit atau jurnal"/>
              <input className={kolom} value={src.url} onChange={e => ubahSumber(src.id, { url: e.target.value })} placeholder="https://..." aria-label="URL sumber" inputMode="url"/>
              <div className="flex gap-2"><select className={kolom} value={src.jenis} onChange={e => ubahSumber(src.id, { jenis: e.target.value as SumberRujukan['jenis'] })}><option value="buku">Buku</option><option value="jurnal">Jurnal</option><option value="dokumen-resmi">Dokumen resmi</option><option value="situs">Situs</option></select><select className={kolom} value={src.statusVerifikasi} onChange={e => ubahSumber(src.id, { statusVerifikasi: e.target.value as SumberRujukan['statusVerifikasi'] })}><option value="belum-diverifikasi">Belum diverifikasi</option><option value="diperiksa-guru">Diperiksa guru</option></select></div>
              <textarea className={kolom} rows={2} value={src.catatan} onChange={e => ubahSumber(src.id, { catatan: e.target.value })} placeholder="Halaman/bagian yang dirujuk atau catatan"/>
              <button type="button" className="text-xs text-rose-700 underline text-left" onClick={() => simpan({ ...peta, sumberRujukan: (peta.sumberRujukan || []).filter(x => x.id !== src.id) })}>Hapus sumber</button>
            </div>)}
            {(peta.sumberRujukan || []).length === 0 && <p className="text-xs text-stone-500">Belum ada referensi tercatat.</p>}
          </section>

          {/* Persetujuan */}
          <div className="border-t-2 border-stone-200 pt-3 space-y-2">
            <p className="text-xs text-stone-700">
              Aturan: AI tidak boleh membuat slide sebelum peta konsep selesai dan Anda periksa. Tandai setujui bila peta sudah sesuai.
            </p>
            <label className={`flex items-center gap-2 text-sm font-semibold ${siap ? '' : 'opacity-50'}`}>
              <input
                type="checkbox"
                disabled={!siap}
                checked={peta.approval?.status === 'approved' && peta.approval.approvedRevision === peta.approval.currentRevision && siap}
                onChange={(e) => simpan({ ...peta, disetujui: e.target.checked }, true)}
              />
              Peta konsep sudah saya periksa dan setujui
            </label>
            {!siap && <p className={kecil}>Syarat: minimal 2 konsep, 1 tujuan, masalah utama terisi, tidak ada siklus, dan semua prasyarat menunjuk konsep yang ada. Jika dikosongkan, AI akan merancang peta dan menunggu persetujuan Anda.</p>}
          </div>

          {/* Ekspor / impor */}
          <div className="flex flex-wrap gap-2 border-t-2 border-stone-200 pt-3">
            <button type="button" className="rt-btn rt-btn-sm" onClick={unduh}>
              <Download className="w-3.5 h-3.5" /> Ekspor JSON
            </button>
            <button type="button" className="rt-btn rt-btn-sm" onClick={() => berkas.current?.click()}>
              <Upload className="w-3.5 h-3.5" /> Impor JSON
            </button>
            <input ref={berkas} type="file" accept="application/json,.json" className="hidden" onChange={(e) => baca(e.target.files?.[0])} />
          </div>
          {pesanImpor && (
            <p role="status" className={`text-xs font-bold ${pesanImpor.ok ? 'text-emerald-800' : 'text-red-700'}`}>{pesanImpor.teks}</p>
          )}
        </div>
      </div>
    </div>
  );
};
