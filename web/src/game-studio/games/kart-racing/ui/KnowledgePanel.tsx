import { pembahasanTampil } from '../../../aturanGuru';
import { BantuSoal } from '../../../components/BantuSoal';
import { useEffect, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
import { getMasteryState, recordQuestionAttempt } from '../../../masteryEngine';
import { RecoveryChallengePanel } from '../../../components/RecoveryChallengePanel';
import { gradeLocal } from '../learning/QuestionAdapter';
import type { ChallengeOutcome } from '../core/GameEvents';
import type { AnswerFeedback, Mission } from '../../../types';

interface Props {
  gameId: string;
  mission: Mission;
  allMissions: Mission[];
  gateLabel: string;
  onSubmitAnswer?: (missionId: string, answerIndex: number, ulang?: boolean) => Promise<AnswerFeedback>;
  onAnswered: (correct: boolean, points: number) => void;
  onDone: (outcome: ChallengeOutcome) => void;
}

export function KnowledgePanel({ gameId, mission, allMissions, gateLabel, onSubmitAnswer, onAnswered, onDone }: Props) {
  const [picked, setPicked] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    setPicked(null);
    setFeedback(null);
    setError('');
    setRecovering(false);
  }, [mission.id]);

  async function choose(idx: number) {
    if (feedback || busy) return;
    setPicked(idx);
    setError('');
    let res: AnswerFeedback;
    if (onSubmitAnswer) {
      setBusy(true);
      try {
        res = await onSubmitAnswer(mission.id, idx);
      } catch (e) {
        setPicked(null);
        setError(e instanceof Error ? e.message : 'Gagal memeriksa jawaban di server.');
        setBusy(false);
        return;
      }
      setBusy(false);
    } else {
      const g = gradeLocal(mission, idx);
      res = { missionId: mission.id, correct: g.correct, correctIndex: g.correctIndex, explanation: mission.explanation || '', pointsEarned: g.correct ? mission.points : 0 };
    }
    recordQuestionAttempt({ gameId, questionId: mission.id, category: mission.category || mission.title, correct: res.correct, remedial: res.remedial || mission, pilihan: idx });
    setFeedback(res);
    onAnswered(res.correct, res.pointsEarned);
  }

  const bahas = feedback?.correct ? pembahasanTampil(gameId, feedback.missionId, feedback.explanation) : '';

  function next() {
    if (!feedback) return;
    if (feedback.correct) onDone('correct');
    else if (getMasteryState().practiceMode) onDone('wrong');
    else setRecovering(true);
  }

  if (recovering) {
    return (
      <RecoveryChallengePanel
        gameId={gameId}
        missedMission={mission}
        allMissions={allMissions}
        periksaUlang={onSubmitAnswer ? (id, i) => onSubmitAnswer(id, i, true) : undefined}
        contextLabel={`Turbo ditahan · ${gateLabel}`}
        onRecovered={() => onDone('recovered')}
        onCancel={() => onDone('wrong')}
      />
    );
  }

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-3 overflow-y-auto">
      <div className="w-full max-w-md rounded-2xl bg-white p-4 space-y-3 my-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#0369a1]">{gateLabel}</p>
            <h2 className="text-base font-black text-[#080b14] break-words">{mission.prompt}</h2>
          </div>
          <button type="button" className="gs-btn-danger p-1.5 shrink-0" aria-label="Lewati soal" onClick={() => onDone('skipped')}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <BantuSoal misi={mission} terjawab={Boolean(feedback) || busy} />
        <div className="grid gap-2">
          {mission.options.map((o, i) => {
            let tone = 'border-[#e5e0da] bg-white';
            if (feedback) {
              if (i === picked) tone = feedback.correct ? 'border-emerald-600 bg-emerald-50' : 'border-amber-600 bg-amber-50';
            } else if (i === picked) tone = 'border-[#0369a1] bg-sky-50';
            return (
              <button key={i} type="button" disabled={!!feedback || busy} onClick={() => choose(i)} className={`w-full text-left rounded-xl border-2 px-3 py-2.5 text-sm font-semibold text-[#080b14] flex items-center justify-between gap-2 ${tone}`}>
                <span className="min-w-0 break-words">{o}</span>
                {feedback && i === picked && (feedback.correct ? <Check className="w-4 h-4 shrink-0" aria-label="Benar" /> : <X className="w-4 h-4 shrink-0" aria-label="Belum tepat" />)}
              </button>
            );
          })}
        </div>
        {error && <p className="text-xs font-semibold text-red-700">{error}</p>}
        {feedback && (
          <div className={`rounded-xl p-3 text-sm ${feedback.correct ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
            <p className="font-black">{feedback.correct ? 'Benar! Turbo menunggu.' : 'Belum tepat. Mari periksa konsep dasarnya.'}</p>
            {bahas && <p className="mt-1 text-xs leading-relaxed">{bahas}</p>}
          </div>
        )}
        {feedback && (
          <button type="button" className="gs-btn-primary w-full px-4 py-2.5 text-sm inline-flex items-center justify-center gap-1" onClick={next}>
            {feedback.correct || getMasteryState().practiceMode ? 'Lanjut balapan' : 'Periksa konsep dasar'}
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
