import { useEffect, useState } from 'react';
import { Award, BookOpen, Shield, Zap } from 'lucide-react';
import {
  ACHIEVEMENTS,
  computeLevelInfo,
  getMasteryLabel,
  getMasteryState,
  setPracticeMode,
  subscribeMasteryState,
  type MasteryState,
  type MasteryStatus,
} from '../masteryEngine';

export function useMasteryState(): MasteryState {
  const [state, setState] = useState<MasteryState>(() => getMasteryState());
  useEffect(() => subscribeMasteryState(setState), []);
  return state;
}

export function MasteryStatusPill({ status }: { status: MasteryStatus }) {
  const cls =
    status === 'mastered'
      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
      : status === 'recovered'
        ? 'bg-sky-100 text-sky-900 border-sky-300'
        : status === 'learning'
          ? 'bg-amber-100 text-amber-950 border-amber-300'
          : 'bg-slate-100 text-slate-700 border-slate-300';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-lg border text-[11px] font-black ${cls}`}>
      {getMasteryLabel(status)}
    </span>
  );
}

export function DualXpBadge({ compact = false }: { compact?: boolean }) {
  const st = useMasteryState();
  const totalXp = st.knowledgeXp + st.skillXp;
  const lvl = computeLevelInfo(totalXp);

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-[#fffdf7] border-2 border-amber-300 text-xs font-black text-[#0f2942] tabular-nums shadow-xs">
        <span className="px-1.5 py-0.5 rounded-lg bg-amber-400 text-[#451a03] text-[10px]">
          Lv.{lvl.level}
        </span>
        <span className="inline-flex items-center gap-0.5 text-sky-700">
          <BookOpen className="w-3.5 h-3.5" />
          {st.knowledgeXp}
        </span>
        <span className="text-slate-300">·</span>
        <span className="inline-flex items-center gap-0.5 text-emerald-700">
          <Zap className="w-3.5 h-3.5" />
          {st.skillXp}
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white border border-[#e5e0da] p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-9 h-9 rounded-xl bg-amber-100 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-black text-[#0f2942] truncate">
              Level {lvl.level} · {lvl.title}
            </p>
            <p className="text-[11px] font-semibold text-slate-600 tabular-nums">
              {totalXp} XP {lvl.nextLevelXp > 0 ? `(${lvl.currentLevelXp}/${lvl.nextLevelXp} ke Lv.${lvl.level + 1})` : '(level tertinggi)'}
            </p>
          </div>
        </div>
        <span className="text-xs font-black text-amber-700 tabular-nums">{lvl.pct}%</span>
      </div>

      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-400 transition-all duration-500"
          style={{ width: `${lvl.pct}%` }}
        />
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-2.5 py-2 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-sky-700 shrink-0" />
          <div>
            <span className="block text-[10px] font-bold uppercase text-sky-800">XP Pengetahuan</span>
            <span className="font-black text-[#0f2942]">{st.knowledgeXp} XP</span>
          </div>
        </div>
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-2.5 py-2 flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-700 shrink-0" />
          <div>
            <span className="block text-[10px] font-bold uppercase text-emerald-800">XP Keterampilan</span>
            <span className="font-black text-[#0f2942]">{st.skillXp} XP</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MasteryProgressPanel() {
  const st = useMasteryState();
  const recs = Object.values(st.questions);
  const mastered = recs.filter(r => r.status === 'mastered').length;
  const recovered = recs.filter(r => r.status === 'recovered').length;
  const learning = recs.filter(r => r.status === 'learning').length;

  return (
    <div className="space-y-3">
      <DualXpBadge />

      <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2">
          <span className="block text-base font-black text-emerald-900">{mastered}</span>
          <span className="text-[10px] font-bold text-emerald-800">Dikuasai</span>
        </div>
        <div className="rounded-xl bg-sky-50 border border-sky-200 p-2">
          <span className="block text-base font-black text-sky-900">{recovered}</span>
          <span className="text-[10px] font-bold text-sky-800">Pulih</span>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-2">
          <span className="block text-base font-black text-amber-900">{learning}</span>
          <span className="text-[10px] font-bold text-amber-800">Learning</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setPracticeMode(!st.practiceMode)}
        className={`w-full min-h-[44px] rounded-xl border-2 px-3 py-2 text-left text-xs font-bold flex items-center justify-between gap-2 transition-colors ${
          st.practiceMode
            ? 'bg-sky-50 border-sky-400 text-sky-950'
            : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <Shield className="w-4 h-4 shrink-0" />
          <span>Mode Latihan Tanpa Penalti</span>
        </span>
        <span
          className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
            st.practiceMode ? 'bg-sky-600 text-white' : 'bg-slate-300 text-slate-800'
          }`}
        >
          {st.practiceMode ? 'AKTIF' : 'MISI'}
        </span>
      </button>

      <div className="space-y-1.5">
        <p className="text-[11px] font-black uppercase tracking-wide text-slate-600 flex items-center gap-1">
          <Award className="w-3.5 h-3.5" />
          Lencana Kualitas Belajar
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ACHIEVEMENTS.map(ach => {
            const unlocked = st.achievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-2.5 text-left ${
                  unlocked
                    ? 'bg-white border-amber-300 shadow-xs'
                    : 'bg-slate-50 border-slate-200 opacity-70'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-lg text-white flex items-center justify-center shrink-0 text-[10px] font-black"
                    style={{ background: unlocked ? ach.accent : '#94a3b8' }}
                  >
                    {unlocked ? '✓' : '·'}
                  </span>
                  <span className="text-xs font-black text-[#0f2942] truncate">{ach.title}</span>
                </div>
                <p className="text-[10px] font-medium text-slate-600 mt-1 leading-snug">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
