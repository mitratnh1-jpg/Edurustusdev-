import { computeLevelInfo } from '../masteryEngine';
import { useMasteryState } from './MasteryBadges';
import { useState } from 'react';
import { BookOpen, CheckCircle2, Lock, MapPin, Medal, PawPrint, X } from 'lucide-react';
import type { IslandZoneStage } from '../contentAdapter';
import { CANDI, GUA, KAWASAN, RUMAH, WARGA, islandHalfWidthAtZ, type IslandCheckpoint } from '../engine3d/islandWorld';
import {
  ARTEFAK,
  HARTA_RAHASIA,
  JUDUL_TEKA,
  LENCANA,
  SATWA,
  kemajuanTeka,
  type KeadaanPetualangan,
  type KoleksiPulau,
} from '../engine3d/petualanganPulau';

interface Props {
  keadaan: KeadaanPetualangan;
  koleksi: KoleksiPulau;
  zona: IslandZoneStage[];
  pos: IslandCheckpoint[];
  selesai: Record<string, boolean>;
  babBuka: number;
  pemain: { x: number; z: number; arah: number };
  onPergi: (bab: number) => void;
  onTutup: () => void;
}

const TAB = [
  { id: 'peta', label: 'Peta', Ikon: MapPin },
  { id: 'bab', label: 'Bab', Ikon: BookOpen },
  { id: 'koleksi', label: 'Koleksi', Ikon: PawPrint },
  { id: 'lencana', label: 'Lencana', Ikon: Medal },
] as const;

function garisPantai(dari: number, ke: number): string {
  const kiri: string[] = [];
  const kanan: string[] = [];
  for (let z = dari; z >= ke; z -= 1.5) {
    const h = (islandHalfWidthAtZ(z) + 0.6).toFixed(1);
    kiri.push(`${-Number(h)},${z}`);
    kanan.unshift(`${h},${z}`);
  }
  return [...kiri, ...kanan].join(' ');
}

const WARNA_PETA = ['#f3dca4', '#8fcf86', '#b7d8a0', '#d9cfae', '#a9d3a0'];

export function JurnalPulau({ keadaan, koleksi, zona, pos, selesai, babBuka, pemain, onPergi, onTutup }: Props) {
  const [tab, setTab] = useState<(typeof TAB)[number]['id']>('peta');
  const mastery = useMasteryState();
  const lv = computeLevelInfo(mastery.knowledgeXp + mastery.skillXp);
  const petaUtuh = keadaan.teka[0];

  return (
    <div className="gs-scroll-panel fixed inset-0 z-30 bg-[#080b14]/70 flex items-center justify-center p-2 sm:p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label="Jurnal Penjelajah">
      <div className="w-full max-w-2xl max-h-[calc(100dvh-1rem)] flex flex-col rounded-2xl bg-[#fcfbfa] border border-[#e5e0da] shadow-xl overflow-hidden">
        <div className="flex items-start gap-3 px-4 pt-3 pb-2 border-b border-[#e5e0da]">
          <div className="min-w-0 flex-1">
            <h3 className="text-base sm:text-lg font-extrabold text-[#080b14] leading-tight">Jurnal Penjelajah</h3>
            <p className="text-xs text-zinc-700 mt-0.5">Level {lv.level} · {lv.title}{lv.nextLevelXp > 0 ? ` · ${lv.currentLevelXp}/${lv.nextLevelXp} XP` : ' · level tertinggi'}</p>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#e5e0da] overflow-hidden">
              <div className="h-full bg-[#0f766e]" style={{ width: `${lv.pct}%` }} />
            </div>
          </div>
          <button type="button" onClick={onTutup} aria-label="Tutup jurnal" className="min-h-[44px] min-w-[44px] rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1 px-2 pt-2" role="tablist">
          {TAB.map(({ id, label, Ikon }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1 min-w-0 ${tab === id ? 'bg-[#0f766e] text-white' : 'text-zinc-700 hover:bg-[#f1ece4]'}`}>
              <Ikon className="w-4 h-4 shrink-0 hidden min-[360px]:block" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </div>
        <div className="gs-scroll-panel overflow-y-auto p-3 sm:p-4">
          {tab === 'peta' && (
            <div className="flex flex-col min-[560px]:flex-row gap-3">
              <div className="rounded-xl bg-[#bfe6ee] border border-[#8fc7d3] p-2 shrink-0 mx-auto">
                <svg viewBox="-24 -70 48 144" className="h-[min(40dvh,460px)] min-h-[220px] w-auto block" role="img" aria-label="Peta pulau, utara di atas">
                  {KAWASAN.map((k, i) => {
                    const terlihat = i < babBuka && (i === 0 || petaUtuh);
                    return (
                      <g key={k.judul}>
                        <polygon points={garisPantai(i === 0 ? 63.5 : k.awal, i === 4 ? -64 : k.akhir)} fill={terlihat ? WARNA_PETA[i] : '#cbd5d8'} stroke={terlihat ? '#7c6a45' : '#9fb0b5'} strokeWidth=".5" />
                        {!terlihat && <text x="0" y={(k.awal + k.akhir) / 2 + 2} textAnchor="middle" fontSize="6" fontWeight="800" fill="#5b6b70">?</text>}
                      </g>
                    );
                  })}
                  <rect x="-1.4" y="62" width="2.8" height="8" fill="#a9713f" />
                  {RUMAH.map(r => <path key={r.x} d={`M${r.x - 2.4} ${r.z + 1.8}h4.8v-2.4l-2.4-2.2-2.4 2.2z`} fill="#a4532f" />)}
                  {babBuka > 2 && petaUtuh && (
                    <>
                      <path d="M-20 4.2Q-10 4.6-6 4.2T0 5t6 .9 8-1" fill="none" stroke="#38a7c9" strokeWidth="4" />
                      <rect x="-1.4" y="1" width="2.8" height="8" fill={keadaan.teka[2] ? '#a9713f' : 'none'} stroke="#7c4a24" strokeWidth=".4" strokeDasharray={keadaan.teka[2] ? undefined : '1 1'} />
                      <rect x={-GUA.dalam} y={GUA.zMin} width={GUA.dalam * 2} height={GUA.zMax - GUA.zMin} fill="#6b7280" rx="1" />
                    </>
                  )}
                  {babBuka > 3 && petaUtuh && CANDI.teras.map((t, i) => <rect key={t.hx} x={-t.hx} y={CANDI.z - t.hz} width={t.hx * 2} height={t.hz * 2} fill={['#8f8b80', '#a7a294', '#c2bca9'][i]} />)}
                  {babBuka > 4 && petaUtuh && <path d="M-1.6-58.5h3.2l-.7-6h-1.8z" fill="#e5484d" />}
                  {pos.filter(p => p.zoneIndex < babBuka && (p.zoneIndex === 0 || petaUtuh)).map(p => (
                    <circle key={p.mission.id} cx={p.x} cy={p.z} r="1.35" fill={selesai[p.mission.id] ? '#059669' : '#f59e0b'} stroke="#fff" strokeWidth=".5" />
                  ))}
                  {WARGA.map((w, i) => i < babBuka && (i === 0 || petaUtuh) && <rect key={w.nama} x={w.x - 0.9} y={w.z - 0.9} width="1.8" height="1.8" fill="#7c3aed" stroke="#fff" strokeWidth=".4" />)}
                  <g transform={`translate(${pemain.x.toFixed(1)} ${pemain.z.toFixed(1)}) rotate(${(180 - (pemain.arah * 180) / Math.PI).toFixed(0)})`}>
                    <path d="M0-3L2.1 2.4 0 1.2-2.1 2.4z" fill="#dc2626" stroke="#fff" strokeWidth=".6" />
                  </g>
                  <g transform="translate(19 -59)"><path d="M0-5L1.8 0H-1.8z" fill="#dc2626" /><path d="M0 5L1.8 0H-1.8z" fill="#fff" /><text x="0" y="-6" textAnchor="middle" fontSize="4.5" fontWeight="800" fill="#080b14">U</text></g>
                </svg>
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-xs text-zinc-700">{petaUtuh ? 'Kawasan terbuka satu per satu. Pilih kawasan untuk kembali ke pintunya.' : 'Peta masih robek. Kumpulkan tiga pecahannya di pantai dan desa.'}</p>
                <ul className="space-y-1.5">
                  {KAWASAN.map((k, i) => (
                    <li key={k.judul}>
                      <button type="button" disabled={i >= babBuka} onClick={() => onPergi(i)}
                        className="w-full min-h-[44px] rounded-xl border border-[#e5e0da] bg-white px-3 py-1.5 text-left text-xs font-bold text-[#080b14] flex items-center gap-2 disabled:bg-[#f1ece4] disabled:text-zinc-600 hover:enabled:border-[#0f766e]">
                        {i < babBuka ? <MapPin className="w-4 h-4 shrink-0 text-[#0f766e]" /> : <Lock className="w-4 h-4 shrink-0" />}
                        <span className="min-w-0">{i < babBuka ? `Ke ${k.tempat}` : `Bab ${i + 1} masih terkunci`}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-[11px] text-zinc-700">Merah: posisimu · kuning: pos misi · hijau: selesai · ungu: warga</p>
              </div>
            </div>
          )}

          {tab === 'bab' && (
            <ol className="space-y-2">
              {KAWASAN.map((k, i) => {
                const misi = zona[i]?.missions || [];
                const tuntas = misi.filter(m => selesai[m.id]).length;
                const buka = i < babBuka;
                return (
                  <li key={k.judul} className={`rounded-xl border p-3 ${buka ? 'bg-white border-[#e5e0da]' : 'bg-[#f1ece4] border-[#e5e0da]'}`}>
                    <p className="text-xs font-bold text-[#0f766e]">Bab {i + 1}</p>
                    <p className="text-sm font-extrabold text-[#080b14]">{buka ? k.judul : 'Belum terungkap'}</p>
                    {buka && (
                      <>
                        <p className="text-xs text-zinc-700 mt-0.5">{k.cerita}</p>
                        <ul className="mt-2 space-y-1 text-xs font-semibold text-zinc-800">
                          <li className="flex items-center gap-1.5">{keadaan.teka[i] ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" /> : <span className="w-4 h-4 rounded-full border-2 border-zinc-400 shrink-0" />}{JUDUL_TEKA[i]} · {kemajuanTeka(keadaan, i)}</li>
                          {misi.length > 0 && <li className="flex items-center gap-1.5">{tuntas === misi.length ? <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" /> : <span className="w-4 h-4 rounded-full border-2 border-zinc-400 shrink-0" />}Pos misi · {tuntas} dari {misi.length}</li>}
                        </ul>
                        {keadaan.teka[i] && <p className="mt-2 text-xs text-[#080b14] bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"><b>{ARTEFAK[i].nama}.</b> {ARTEFAK[i].cerita}</p>}
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          )}

          {tab === 'koleksi' && (
            <div className="space-y-4">
              {[
                { judul: 'Satwa Nusantara', isi: SATWA, punya: koleksi.satwa, kosong: 'Belum diamati' },
                { judul: 'Tempat rahasia', isi: HARTA_RAHASIA, punya: koleksi.rahasia, kosong: 'Belum ditemukan' },
              ].map(kel => (
                <section key={kel.judul}>
                  <h4 className="text-sm font-extrabold text-[#080b14]">{kel.judul} · {kel.punya.filter(Boolean).length}/{kel.isi.length}</h4>
                  <ul className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                    {kel.isi.map((s, i) => (
                      <li key={s.nama} className={`rounded-xl border border-[#e5e0da] p-2.5 text-xs ${kel.punya[i] ? 'bg-white' : 'bg-[#f1ece4]'}`}>
                        <p className="font-bold text-[#080b14]">{kel.punya[i] ? s.nama : kel.kosong}</p>
                        {kel.punya[i] && <p className="text-zinc-700 mt-0.5">{s.cerita}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}

          {tab === 'lencana' && (
            <ul className="grid gap-2 grid-cols-1 min-[420px]:grid-cols-2">
              {LENCANA.map(l => {
                const punya = koleksi.lencana.includes(l.id);
                return (
                  <li key={l.id} className={`rounded-xl border p-3 flex items-center gap-2.5 ${punya ? 'bg-amber-50 border-amber-300' : 'bg-[#f1ece4] border-[#e5e0da]'}`}>
                    <span className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${punya ? 'bg-amber-500 text-[#080b14]' : 'bg-zinc-300 text-zinc-600'}`}><Medal className="w-5 h-5" /></span>
                    <span className="min-w-0"><span className="block text-sm font-extrabold text-[#080b14]">{l.nama}</span><span className="block text-xs text-zinc-700">{l.syarat}</span></span>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-zinc-700">XP, lencana, dan koleksi tersimpan di perangkat ini dan tidak mengubah nilai soal.</p>
        </div>
      </div>
    </div>
  );
}
