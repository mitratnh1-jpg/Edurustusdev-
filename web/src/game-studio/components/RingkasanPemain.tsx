import { pembahasanAkhir } from '../aturanGuru';
import { computeLevelInfo, getMasteryState } from '../masteryEngine';
import type { Mission } from '../types';

export function RingkasanPemain({ gameId, misi, benda, level = false }: { gameId: string; misi: Mission[]; benda?: { jumlah: number; dari: number; nama: string }; level?: boolean }) {
  const st = getMasteryState();
  const ids = new Set(misi.map(m => m.id));
  const catatan = Object.values(st.questions).filter(r => r.gameId === gameId && ids.has(r.questionId));
  const dikuasai = catatan.filter(r => r.status === 'recovered' || r.status === 'mastered').length;
  const bantuan = catatan.reduce((n, r) => n + r.recoverySuccessCount, 0);
  const totalXp = st.knowledgeXp + st.skillXp;
  const tingkat = computeLevelInfo(totalXp);
  const belum = misi.length - dikuasai;
  const kurang = tingkat.nextLevelXp - tingkat.currentLevelXp;
  const tujuan = belum > 0
    ? `Kuasai ${belum} soal lagi`
    : tingkat.nextLevelXp > 0
      ? `Kumpulkan ${kurang} XP untuk naik ke tingkat ${tingkat.level + 1}`
      : 'Pertahankan tingkat tertinggimu';
  const bahas = pembahasanAkhir(gameId);
  const baris: [string, string][] = [
    ['Soal dikuasai', `${dikuasai} dari ${misi.length}`],
    ['Bantuan belajar selesai', `${bantuan} kali`],
    ...(benda ? [[benda.nama, `${benda.jumlah} dari ${benda.dari}`] as [string, string]] : []),
    ...(level ? [['Total XP', `${totalXp} (tingkat ${tingkat.level}, ${tingkat.title})`] as [string, string]] : []),
    ['Tujuan berikutnya', tujuan],
  ];

  return (
    <div className="mt-3 space-y-2 text-left text-xs">
      <dl className="rounded-xl bg-white border border-[#e5e0da] px-3 py-2.5 space-y-1 text-[#080b14]">
        {baris.map(([k, v]) => (
          <div key={k} className="flex items-start justify-between gap-3">
            <dt className="text-zinc-600 shrink-0">{k}</dt>
            <dd className="font-bold text-right break-words min-w-0">{v}</dd>
          </div>
        ))}
      </dl>
      {bahas.size > 0 && (
        <details className="rounded-xl bg-white border border-[#e5e0da] text-[#080b14]">
          <summary className="cursor-pointer px-3 py-2.5 font-bold">Pembahasan ({bahas.size} soal)</summary>
          <ol className="px-3 pb-3 space-y-2">
            {misi.filter(m => bahas.has(m.id)).map(m => (
              <li key={m.id} className="break-words">
                <span className="block font-semibold">{m.prompt}</span>
                <span className="block text-zinc-700">{bahas.get(m.id)}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
    </div>
  );
}
