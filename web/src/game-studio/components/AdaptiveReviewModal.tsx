import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Brain, CheckCircle2, Lightbulb, RotateCcw, X } from 'lucide-react';
import { sound } from '../audio';
import { getProgressiveHints, recordQuestionAttempt } from '../masteryEngine';
import type { Mission } from '../types';

interface AdaptiveReviewModalProps {
  gameId: string;
  candidates: Mission[];
  apiMode?: boolean;
  title?: string;
  subtitle?: string;
  onComplete: (summary: { reviewedCount: number; masteredCount: number; xpEarned: number }) => void;
  onSkip?: () => void;
}

export function AdaptiveReviewModal({
  gameId,
  candidates,
  apiMode = false,
  title = 'Pos Review Adaptif',
  subtitle = 'Ulas singkat soal yang pernah keliru agar pemahaman makin kuat dan naik status Dikuasai.',
  onComplete,
  onSkip,
}: AdaptiveReviewModalProps) {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [solvedCurrent, setSolvedCurrent] = useState(false);
  const [feedbackText, setFeedbackText] = useState('');
  const [showConceptHint, setShowConceptHint] = useState(false);
  const [xpEarned, setXpEarned] = useState(0);
  const [masteredCount, setMasteredCount] = useState(0);
  const [finishedReview, setFinishedReview] = useState(false);
  const [startMs, setStartMs] = useState(() => Date.now());

  const current = candidates[idx] || null;
  const hints = useMemo(() => (current ? getProgressiveHints(current) : null), [current]);

  if (!current && !finishedReview) return null;

  function handleAnswerOption(optIdx: number) {
    if (!current || solvedCurrent) return;
    setPicked(optIdx);
    const spentSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));
    const expected = typeof current.correctIndex === 'number' ? current.correctIndex : null;

    if (apiMode || expected === null) {
      if (optIdx !== 0) {
        sound.wrong();
        setShowConceptHint(true);
        setFeedbackText('Pilih strategi pemahaman konsep yang paling tepat sebelum menandai soal ini selesai.');
        return;
      }
      const res = recordQuestionAttempt({
        gameId,
        questionId: current.id,
        category: current.category || current.title,
        correct: true,
        isReviewRecall: true,
        timeSpentSec: spentSec,
      });
      sound.correct();
      setSolvedCurrent(true);
      setXpEarned(x => x + res.knowledgeDelta);
      setMasteredCount(c => c + 1);
      setFeedbackText(
        res.knowledgeDelta > 0
          ? `Mantap! Status soal ini naik ke Dikuasai (+${res.knowledgeDelta} XP Pengetahuan).`
          : 'Mantap! Pemahaman konsep terkonfirmasi dikuasai.',
      );
      return;
    }

    const ok = optIdx === expected;
    const res = recordQuestionAttempt({
      gameId,
      questionId: current.id,
      category: current.category || current.title,
      correct: ok,
      isReviewRecall: true,
      timeSpentSec: spentSec,
    });
    if (ok) {
      sound.correct();
      setSolvedCurrent(true);
      setXpEarned(x => x + res.knowledgeDelta);
      setMasteredCount(c => c + 1);
      setFeedbackText(
        res.knowledgeDelta > 0
          ? `Tepat sekali! Naik ke Dikuasai (+${res.knowledgeDelta} XP Pengetahuan).`
          : 'Tepat sekali! Konsep sudah terkuasai penuh.',
      );
    } else {
      sound.wrong();
      setShowConceptHint(true);
      setFeedbackText('Belum tepat — baca petunjuk konsep di bawah, lalu pilih jawaban yang benar.');
    }
  }

  function handleNext() {
    if (idx + 1 < candidates.length) {
      setIdx(i => i + 1);
      setPicked(null);
      setSolvedCurrent(false);
      setFeedbackText('');
      setShowConceptHint(false);
      setStartMs(Date.now());
    } else {
      setFinishedReview(true);
    }
  }

  const useApiConceptChoices = apiMode || typeof current?.correctIndex !== 'number';
  const apiChoices = useMemo(() => {
    if (!current || !hints) return [];
    return [
      `Saya meninjau ulang kata kunci "${current.title}" dan memahami konsep intinya`,
      'Saya hanya menebak jawaban tanpa membaca ulang konsepnya',
    ];
  }, [current, hints]);

  return (
    <div
      className="gs-scroll-panel fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Pos Review Adaptif"
    >
      <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] bg-[#fffdf7] border-[3px] border-sky-300 shadow-2xl p-4 sm:p-6 my-auto space-y-4 gs-pop">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-sky-900 bg-sky-100 border border-sky-300 rounded-lg px-2 py-0.5">
              <Brain className="w-3.5 h-3.5" />
              {title}
            </span>
            <h3 className="text-base sm:text-lg font-black text-[#0f2942] leading-tight">
              {finishedReview
                ? 'Sesi Review Selesai!'
                : `Penguatan Konsep (${idx + 1}/${candidates.length})`}
            </h3>
            <p className="text-xs text-slate-600">{subtitle}</p>
          </div>
          {onSkip && !finishedReview && (
            <button
              type="button"
              onClick={onSkip}
              aria-label="Lewati pos review"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {finishedReview ? (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-[#0f2942]">
                {masteredCount} soal berhasil diperkuat ke status Dikuasai!
              </p>
              {xpEarned > 0 && (
                <div className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 border border-sky-300 text-sky-900 px-3 py-1.5 text-xs font-black">
                  <BookOpen className="w-4 h-4" />
                  <span>+{xpEarned} XP Pengetahuan</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                onComplete({
                  reviewedCount: candidates.length,
                  masteredCount,
                  xpEarned,
                })
              }
              className="min-h-[48px] w-full rounded-xl bg-[#059669] hover:bg-[#047857] text-white font-black text-sm border-b-4 border-[#065f46]"
            >
              Lanjutkan
            </button>
          </div>
        ) : current ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-950 flex items-center justify-between gap-2">
              <span className="font-bold truncate">Topik: {current.category || current.title}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-amber-200 font-extrabold shrink-0">
                Pernah Keliru
              </span>
            </div>

            <p className="text-sm sm:text-base font-bold text-[#0f2942] leading-snug break-words">
              {current.prompt}
            </p>

            {(showConceptHint || useApiConceptChoices) && hints && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs text-indigo-950 space-y-1">
                <p className="font-extrabold inline-flex items-center gap-1">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                  Pengingat Konsep
                </p>
                <p>{hints.level2}</p>
              </div>
            )}

            <div className="grid gap-2">
              {(useApiConceptChoices ? apiChoices : current.options).map((opt, oIdx) => {
                const chosen = picked === oIdx;
                const wrongNow = chosen && !solvedCurrent && feedbackText.length > 0;
                const rightNow = chosen && solvedCurrent;
                return (
                  <button
                    key={`${current.id}-rev-${oIdx}`}
                    type="button"
                    disabled={solvedCurrent}
                    onClick={() => handleAnswerOption(oIdx)}
                    className={`min-h-[46px] w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2.5 ${
                      rightNow
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
                        : wrongNow
                          ? 'bg-amber-50 border-amber-500 text-amber-950'
                          : 'bg-white border-slate-200 hover:border-sky-500 text-[#0f2942]'
                    }`}
                  >
                    <span className="font-mono text-xs font-black w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">
                      {oIdx + 1}
                    </span>
                    <span className="break-words">{opt}</span>
                  </button>
                );
              })}
            </div>

            {feedbackText && (
              <div
                className={`rounded-xl border p-3 text-xs font-semibold flex items-start gap-2 ${
                  solvedCurrent
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                {solvedCurrent ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                ) : (
                  <RotateCcw className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                )}
                <div className="space-y-1">
                  <p>{feedbackText}</p>
                  {solvedCurrent && current.explanation && (
                    <p className="text-slate-700 font-medium">{current.explanation}</p>
                  )}
                </div>
              </div>
            )}

            {solvedCurrent && (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[46px] w-full rounded-xl bg-[#0284c7] hover:bg-[#0369a1] text-white font-black text-sm inline-flex items-center justify-center gap-1.5 border-b-4 border-[#075985]"
              >
                <span>{idx + 1 < candidates.length ? 'Soal Review Berikutnya' : 'Lihat Hasil Review'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
