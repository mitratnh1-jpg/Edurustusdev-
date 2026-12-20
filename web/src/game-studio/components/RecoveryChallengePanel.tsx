import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brain,
  CheckCircle2,
  Lightbulb,
  Lock,
  RotateCcw,
  X,
} from 'lucide-react';
import { sound } from '../audio';
import {
  getProgressiveHints,
  pickRecoveryQuestion,
  recordHintUsed,
  recordQuestionAttempt,
  type RecoveryChoice,
  type XpAwardResult,
} from '../masteryEngine';
import type { Mission } from '../types';

interface RecoveryChallengePanelProps {
  gameId: string;
  missedMission: Mission;
  allMissions: Mission[];
  contextLabel?: string;
  apiMode?: boolean;
  onRecovered: (result: { xpAwarded: XpAwardResult; retriesUsed: number; hintLevel: number }) => void;
  onCancel?: () => void;
}

export function RecoveryChallengePanel({
  gameId,
  missedMission,
  allMissions,
  contextLabel = 'Gerbang Pengetahuan Terkunci',
  apiMode = false,
  onRecovered,
  onCancel,
}: RecoveryChallengePanelProps) {
  const initialChoice = useMemo<RecoveryChoice>(
    () => pickRecoveryQuestion(gameId, missedMission, allMissions),
    [gameId, missedMission, allMissions],
  );
  const hints = useMemo(() => getProgressiveHints(missedMission), [missedMission]);

  const [step, setStep] = useState<'review' | 'retry' | 'done'>('review');
  const [reviewPicked, setReviewPicked] = useState<number | null>(null);
  const [reviewFeedback, setReviewFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [retryPicked, setRetryPicked] = useState<number | null>(null);
  const [retryWrongCount, setRetryWrongCount] = useState(0);
  const [retryFeedback, setRetryFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [lastXp, setLastXp] = useState<XpAwardResult | null>(null);
  const [stepStartMs, setStepStartMs] = useState(() => Date.now());

  useEffect(() => {
    setStep('review');
    setReviewPicked(null);
    setReviewFeedback(null);
    setRetryPicked(null);
    setRetryWrongCount(0);
    setRetryFeedback(null);
    setHintLevel(0);
    setLastXp(null);
    setStepStartMs(Date.now());
  }, [missedMission.id]);

  function openNextHint() {
    setHintLevel(prev => {
      const next = Math.min(3, prev + 1);
      recordHintUsed(gameId, missedMission.id, missedMission.category || missedMission.title, next);
      return next;
    });
  }

  function handleReviewAnswer(idx: number) {
    if (reviewFeedback?.ok) return;
    setReviewPicked(idx);
    const spentSec = Math.max(1, Math.round((Date.now() - stepStartMs) / 1000));

    if (initialChoice.kind === 'review' && initialChoice.mission) {
      const revMission = initialChoice.mission;
      const expected = typeof revMission.correctIndex === 'number' ? revMission.correctIndex : 0;
      const ok = idx === expected;
      recordQuestionAttempt({
        gameId,
        questionId: revMission.id,
        category: revMission.category || revMission.title,
        correct: ok,
        isReviewRecall: true,
        timeSpentSec: spentSec,
      });
      if (ok) {
        sound.correct();
        setReviewFeedback({
          ok: true,
          text: 'Ingatan kuat! Status soal sebelumnya meningkat ke Dikuasai (+70 XP Pengetahuan). Sekarang coba ulang soal utama.',
        });
      } else {
        sound.wrong();
        setReviewFeedback({
          ok: false,
          text: 'Belum tepat. Ingat kembali konsep dasarnya lalu coba pilih sekali lagi.',
        });
      }
      return;
    }

    if (initialChoice.kind === 'reflection' && initialChoice.reflection) {
      const ok = idx === initialChoice.reflection.guideIndex;
      if (ok) {
        sound.correct();
        setReviewFeedback({
          ok: true,
          text: initialChoice.reflection.explanation,
        });
      } else {
        sound.wrong();
        setReviewFeedback({
          ok: false,
          text: 'Menebak acak tidak memperkuat pemahaman. Pilih strategi belajar yang membantu mengingat konsep.',
        });
      }
    }
  }

  function proceedToRetry() {
    setStep('retry');
    setRetryPicked(null);
    setRetryFeedback(null);
    setStepStartMs(Date.now());
  }

  function handleRetryAnswer(idx: number) {
    if (step !== 'retry') return;
    setRetryPicked(idx);
    const spentSec = Math.max(1, Math.round((Date.now() - stepStartMs) / 1000));
    const expected = typeof missedMission.correctIndex === 'number' ? missedMission.correctIndex : null;

    if (apiMode || expected === null) {
      const xpRes = recordQuestionAttempt({
        gameId,
        questionId: missedMission.id,
        category: missedMission.category || missedMission.title,
        correct: true,
        isRecoveryRetry: true,
        hintLevel,
        timeSpentSec: spentSec,
      });
      sound.checkpoint();
      setLastXp(xpRes);
      setStep('done');
      setRetryFeedback({
        ok: true,
        text: 'Refleksi dan pemulihan selesai! Gerbang terbuka agar petualangan berlanjut.',
      });
      return;
    }

    const ok = idx === expected;
    const xpRes = recordQuestionAttempt({
      gameId,
      questionId: missedMission.id,
      category: missedMission.category || missedMission.title,
      correct: ok,
      isRecoveryRetry: true,
      hintLevel,
      timeSpentSec: spentSec,
    });

    if (ok) {
      sound.correct();
      setLastXp(xpRes);
      setStep('done');
      setRetryFeedback({
        ok: true,
        text:
          xpRes.knowledgeDelta > 0
            ? `Berhasil dipulihkan! +${xpRes.knowledgeDelta} XP Pengetahuan. Gerbang kini terbuka.`
            : 'Berhasil dipulihkan! Gerbang kini terbuka.',
      });
      return;
    }

    sound.wrong();
    const nextTries = retryWrongCount + 1;
    setRetryWrongCount(nextTries);
    const autoHint = Math.min(3, Math.max(hintLevel + 1, nextTries));
    if (autoHint > hintLevel) {
      setHintLevel(autoHint);
      recordHintUsed(gameId, missedMission.id, missedMission.category || missedMission.title, autoHint);
    }
    setRetryFeedback({
      ok: false,
      text:
        autoHint >= 3
          ? 'Belum tepat. Baca panduan berpikir di atas dengan tenang, bandingkan tiap pilihan, lalu coba lagi.'
          : 'Belum tepat. Jangan khawatir — jawaban tidak dibocorkan agar kamu memahami konsepnya. Petunjuk baru terbuka!',
    });
  }

  return (
    <div
      className="gs-scroll-panel absolute inset-0 z-40 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pemulihan Konsep"
    >
      <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] bg-[#fffdf7] border-[3px] border-amber-300 shadow-2xl p-4 sm:p-6 my-auto space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-amber-800 bg-amber-100 border border-amber-300 rounded-lg px-2 py-0.5">
              <Lock className="w-3.5 h-3.5" />
              {contextLabel}
            </span>
            <h3 className="text-base sm:text-lg font-black text-[#0f2942] leading-tight">
              Pemulihan Konsep
            </h3>
          </div>
          {onCancel && step !== 'done' && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Tutup pemulihan konsep"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-black">
          <div
            className={`rounded-xl px-2 py-1.5 text-center border ${
              step === 'review'
                ? 'bg-sky-100 border-sky-400 text-sky-900'
                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
            }`}
          >
            1. Review Konsep
          </div>
          <div
            className={`rounded-xl px-2 py-1.5 text-center border ${
              step === 'retry'
                ? 'bg-amber-100 border-amber-400 text-amber-950'
                : step === 'done'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            2. Coba Ulang
          </div>
          <div
            className={`rounded-xl px-2 py-1.5 text-center border ${
              step === 'done'
                ? 'bg-emerald-500 border-emerald-600 text-white'
                : 'bg-slate-100 border-slate-200 text-slate-500'
            }`}
          >
            3. Gerbang Buka
          </div>
        </div>

        {step === 'review' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-xs font-semibold text-sky-950 flex items-start gap-2">
              <Brain className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
              <span>
                {initialChoice.kind === 'review'
                  ? 'Ingat kembali materi yang pernah kamu kuasai sebelum mencoba ulang soal tadi.'
                  : 'Jawab refleksi singkat ini untuk memperkuat cara berpikirmu sebelum mencoba ulang.'}
              </span>
            </div>

            <p className="text-sm sm:text-base font-bold text-[#0f2942] leading-snug">
              {initialChoice.kind === 'review' ? initialChoice.mission?.prompt : initialChoice.reflection?.prompt}
            </p>

            <div className="grid gap-2">
              {(initialChoice.kind === 'review'
                ? initialChoice.mission?.options || []
                : initialChoice.reflection?.options || []
              ).map((opt, idx) => {
                const chosen = reviewPicked === idx;
                const lockedOk = Boolean(reviewFeedback?.ok);
                const cls =
                  chosen && lockedOk
                    ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                    : chosen && reviewFeedback && !reviewFeedback.ok
                      ? 'bg-amber-50 border-amber-500 text-amber-950'
                      : 'bg-white border-slate-200 hover:border-sky-500 text-[#0f2942]';
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={lockedOk}
                    onClick={() => handleReviewAnswer(idx)}
                    className={`min-h-[46px] w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2.5 ${cls}`}
                  >
                    <span className="font-mono text-xs font-black w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="break-words">{opt}</span>
                  </button>
                );
              })}
            </div>

            {reviewFeedback && (
              <div
                className={`rounded-xl border p-3 text-xs font-semibold ${
                  reviewFeedback.ok
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                {reviewFeedback.text}
              </div>
            )}

            {reviewFeedback?.ok && (
              <button
                type="button"
                onClick={proceedToRetry}
                className="min-h-[46px] w-full rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-black text-sm inline-flex items-center justify-center gap-1.5 border-b-4 border-[#075985]"
              >
                <span>Kembali ke Soal Utama</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        )}

        {step === 'retry' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">{missedMission.title}</span>
              <button
                type="button"
                disabled={hintLevel >= 3}
                onClick={openNextHint}
                className="min-h-[38px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 disabled:opacity-60 text-amber-950 border border-amber-300 text-xs font-black inline-flex items-center gap-1"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{hintLevel >= 3 ? 'Petunjuk Lengkap (3/3)' : `Petunjuk ${hintLevel + 1}/3`}</span>
              </button>
            </div>

            <p className="text-sm sm:text-base font-bold text-[#0f2942] leading-snug">
              {apiMode
                ? `Pastikan kamu memahami konsep "${missedMission.title}". Pilih pernyataan yang paling menjelaskan inti soal tadi untuk membuka gerbang.`
                : missedMission.prompt}
            </p>

            {hintLevel > 0 && (
              <div className="space-y-1.5">
                {hintLevel >= 1 && (
                  <div className="rounded-xl bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-950">
                    <b>Level 1 · Konteks:</b> {hints.level1}
                  </div>
                )}
                {hintLevel >= 2 && (
                  <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-950">
                    <b>Level 2 · Konsep:</b> {hints.level2}
                  </div>
                )}
                {hintLevel >= 3 && (
                  <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs text-amber-950">
                    <b>Level 3 · Panduan Berpikir:</b> {hints.level3}
                  </div>
                )}
              </div>
            )}

            <div className="grid gap-2">
              {apiMode ? (
                <button
                  type="button"
                  onClick={() => handleRetryAnswer(0)}
                  className="min-h-[48px] w-full rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-black text-sm px-4 py-2.5 border-b-4 border-[#065f46]"
                >
                  Saya Memahami Konsepnya &amp; Buka Gerbang
                </button>
              ) : (
                missedMission.options.map((opt, idx) => {
                  const chosen = retryPicked === idx;
                  const wrongNow = chosen && retryFeedback && !retryFeedback.ok;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleRetryAnswer(idx)}
                      className={`min-h-[46px] w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2.5 ${
                        wrongNow
                          ? 'bg-amber-50 border-amber-500 text-amber-950'
                          : 'bg-white border-slate-200 hover:border-sky-500 text-[#0f2942]'
                      }`}
                    >
                      <span className="font-mono text-xs font-black w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="break-words">{opt}</span>
                    </button>
                  );
                })
              )}
            </div>

            {retryFeedback && !retryFeedback.ok && (
              <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs font-semibold text-amber-950 flex items-start gap-2">
                <RotateCcw className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{retryFeedback.text}</span>
              </div>
            )}
          </div>
        )}

        {step === 'done' && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <h4 className="text-lg font-black text-[#0f2942]">Konsep Dipulihkan!</h4>
              <p className="text-sm font-semibold text-slate-700">{retryFeedback?.text}</p>
            </div>
            {lastXp && lastXp.knowledgeDelta > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 border border-sky-300 text-sky-900 px-3 py-1.5 text-xs font-black">
                <BookOpen className="w-4 h-4" />
                <span>+{lastXp.knowledgeDelta} XP Pengetahuan</span>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                onRecovered({
                  xpAwarded: lastXp || {
                    knowledgeDelta: 0,
                    skillDelta: 0,
                    totalDelta: 0,
                    duplicate: true,
                    leveledUp: false,
                    newLevel: 1,
                    newAchievements: [],
                  },
                  retriesUsed: retryWrongCount,
                  hintLevel,
                })
              }
              className="min-h-[48px] w-full rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-black text-sm border-b-4 border-[#065f46]"
            >
              Lanjutkan Petualangan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
