import { Check } from 'lucide-react';
import { TIER_LABEL } from '../access';
import { TutorialPro } from './TutorialPro';
import { SESSION_PACK, TIER_PLANS } from '../templates';
import type { AppMode, GameTier, TeacherQuota, TierMeta, UsageState } from '../types';

interface PlansViewProps {
  mode: AppMode;
  tier: GameTier;
  quota: TeacherQuota | null;
  gamesCount: number;
  usage: UsageState;
  activeRooms: number;
}

const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID');

const GROUPS: { id: TierMeta['group']; title: string; desc: string }[] = [
  { id: 'free', title: 'Paket Free', desc: 'Versi mandiri tanpa akun dan tanpa server. Satu jenis game; guru membagikan satu tautan, murid bermain di situs dan mengirim nilai sendiri.' },
  { id: 'pro', title: 'Paket PRO', desc: 'Game Studio ikut di akun PRO. PRO Terbatas memberi kuota coba, Paket PRO membuka semua game.' },
  { id: 'game', title: 'Paket Khusus Game', desc: 'Lisensi Game Studio saja, tanpa aplikasi guru lain. Harga rencana, belum bisa dibeli.' },
];

function PlanCard({ plan, current }: { plan: TierMeta; current: boolean }) {
  return (
    <div className={`rounded-2xl p-5 flex flex-col border min-w-0 ${current ? 'bg-white border-[#0369a1] ring-1 ring-[#0369a1]' : 'bg-white border-[#e5e0da]'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="text-lg font-extrabold break-words">{plan.name}</h4>
        {current && <span className="text-[11px] font-bold text-[#0369a1] whitespace-nowrap">Paket Anda</span>}
      </div>
      <p className="text-xs text-zinc-600 mt-1">{plan.tagline}</p>
      {plan.group !== 'free' && <p className="mt-4 text-xl font-extrabold text-[#080b14] break-words">{plan.priceLabel}</p>}
      <p className={`text-[11px] text-zinc-600 break-words ${plan.group === 'free' ? 'mt-4' : 'mt-0.5'}`}>{plan.access}</p>
      <ul className="mt-4 space-y-2 text-sm text-zinc-800 flex-1">
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span className="break-words">{plan.genresLabel}</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span>Maks. {plan.gamesLimit} game tersimpan</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span>{plan.monthlySessions > 0 ? `${plan.monthlySessions} sesi permainan per bulan` : 'Sesi di perangkat, tanpa kuota server'}</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span>{plan.multiplayer ? `Ruang kelas: ${plan.maxPlayers} murid, ${plan.activeRooms} ruang (${plan.roomMinutes} menit)${plan.classSessionsMonth ? `, ${plan.classSessionsMonth} sesi kelas per bulan` : ''}` : 'Single Player saja, tanpa ruang kelas'}</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span>Penyimpanan: {plan.storage}</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span className="break-words">Tautan tugas bertoken: {plan.linksLabel}</span></li>
        <li className="flex items-start gap-2 min-w-0"><Check className="w-4 h-4 text-[#0369a1] shrink-0 mt-0.5" /><span>Laporan: {plan.reportLabel}</span></li>
      </ul>
      {!current && plan.ctaHref && (
        <a href={plan.ctaHref} className="mt-5 py-2.5 text-center text-sm gs-btn-secondary">{plan.ctaLabel}</a>
      )}
    </div>
  );
}

export function PlansView({ mode, tier, quota, gamesCount, usage, activeRooms }: PlansViewProps) {
  const showQuota = mode === 'api' && quota;
  const totalSessions = showQuota
    ? quota.usage.solo_sessions + quota.usage.class_sessions
    : usage.soloSessions + usage.classSessions;
  const monthLabel = showQuota ? quota.usage.month : usage.month;
  const activeGamesDisplay = showQuota ? quota.activeGames : gamesCount;
  const soloCount = showQuota ? quota.usage.solo_sessions : usage.soloSessions;
  const classCount = showQuota ? quota.usage.class_sessions : usage.classSessions;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#080b14]">Paket, Kuota, dan Kapasitas</h2>
        <p className="text-sm text-zinc-600 mt-0.5">
          Ada tiga jalur: Paket Free tanpa akun, Paket PRO di akun guru (PRO Terbatas dan Paket PRO), serta Paket Khusus Game. Batas di bawah diperiksa server, bukan hanya di tampilan.
        </p>
      </div>

      <div className="gs-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">Pemakaian Bulan Ini ({monthLabel})</h3>
          <span className="text-xs font-semibold text-[#0369a1]">Paket aktif: {TIER_LABEL[tier]}</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
          <div className="gs-sand p-3.5">
            <span className="text-xs text-zinc-600">Game tersimpan</span>
            <span className="block text-xl font-extrabold mt-0.5">
              {activeGamesDisplay}
              {showQuota ? <span className="text-sm font-normal text-zinc-500"> / {quota.limits.games}</span> : null}
            </span>
          </div>
          <div className="gs-sand p-3.5">
            <span className="text-xs text-zinc-600">Sesi permainan bulan ini</span>
            <span className="block text-xl font-extrabold mt-0.5">
              {totalSessions}
              {showQuota ? <span className="text-sm font-normal text-zinc-500"> / {quota.limits.monthly_sessions}</span> : null}
            </span>
            <span className="text-[11px] text-zinc-600">{soloCount} solo · {classCount} kelas</span>
          </div>
          {showQuota && quota.classQuota && (
            <div className="gs-sand p-3.5">
              <span className="text-xs text-zinc-600">Sesi ruang kelas bulan ini</span>
              <span className="block text-xl font-extrabold mt-0.5">
                {quota.classQuota.used}
                <span className="text-sm font-normal text-zinc-500"> / {quota.classQuota.limit}</span>
              </span>
              <span className="text-[11px] text-zinc-600 break-words">
                Sisa {quota.classQuota.monthlyLeft} sesi bulanan{quota.classQuota.creditsLeft > 0 ? ` + ${quota.classQuota.creditsLeft} sesi tambahan` : ''}
              </span>
            </div>
          )}
          <div className="gs-sand p-3.5">
            <span className="text-xs text-zinc-600">Ruang aktif</span>
            <span className="block text-xl font-extrabold mt-0.5">
              {activeRooms}
              {showQuota ? <span className="text-sm font-normal text-zinc-500"> / {quota.limits.active_rooms}</span> : null}
            </span>
          </div>
        </div>
      </div>

      {GROUPS.map(g => {
        const plans = TIER_PLANS.filter(p => p.group === g.id);
        return (
          <section key={g.id} className="space-y-3" aria-labelledby={`grup-${g.id}`}>
            <div>
              <h3 id={`grup-${g.id}`} className="text-base font-extrabold text-[#080b14]">{g.title}</h3>
              <p className="text-xs text-zinc-600 mt-0.5">{g.desc}</p>
            </div>
            <div className={`grid gap-4 ${plans.length > 1 ? 'md:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
              {plans.map(plan => <PlanCard key={plan.id} plan={plan} current={plan.id === tier} />)}
            </div>
            {g.id === 'pro' && <TutorialPro />}
          </section>
        );
      })}

      <div className="gs-card p-5 space-y-2">
        <h3 className="text-base font-bold">Paket Sesi Kelas Tambahan</h3>
        <p className="text-sm text-zinc-700">
          Satu sesi kelas dihitung saat guru menekan Mulai pada ruang yang berisi minimal 2 murid. Ruang yang ditutup tanpa dimulai atau kurang dari 2 murid mengembalikan jatah. Jatah bulanan tidak dibawa ke bulan berikutnya.
        </p>
        <p className="text-sm font-bold text-[#080b14]">
          {SESSION_PACK.sessions} sesi kelas tambahan: {rp(SESSION_PACK.price)} <span className="font-normal text-zinc-600">(berlaku {SESSION_PACK.validDays} hari sejak diaktifkan)</span>
        </p>
        <p className="text-xs text-zinc-600">Pembelian dikonfirmasi admin lewat WhatsApp di halaman Akun. Sesi tambahan dipakai setelah jatah bulanan habis.</p>
      </div>
    </div>
  );
}
