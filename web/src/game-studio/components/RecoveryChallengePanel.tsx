import { aturanAktif, pembahasanTampil } from '../aturanGuru';
import { BantuSoal } from './BantuSoal';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Brain, Check, CheckCircle2, Lightbulb, Lock, RotateCcw, X } from 'lucide-react';
import { sound } from '../audio';
import {
  getProgressiveHints,
  pickRecoveryQuestion,
  recordHintUsed,
  recordQuestionAttempt,
  type RecoveryChoice,
  type XpAwardResult,
} from '../masteryEngine';
import { bacaRemedial, majuRemedial, mulaiRemedial, urutanAcak, type TahapRemedial } from '../remedial';
import type { AnswerFeedback, Mission, RemedialIsi, SoalBantu } from '../types';

interface RecoveryChallengePanelProps {
  gameId: string;
  missedMission: Mission;
  allMissions: Mission[];
  contextLabel?: string;
  periksaUlang?: (soalId: string, pilihan: number) => Promise<AnswerFeedback>;
  onRecovered: (hasil: { xpAwarded: XpAwardResult; pilihan: number }) => void;
  onCancel?: () => void;
}

type SoalDukungan = SoalBantu & { ulasan?: string };

const TANPA_XP: XpAwardResult = {
  knowledgeDelta: 0,
  skillDelta: 0,
  totalDelta: 0,
  duplicate: true,
  leveledUp: false,
  newLevel: 1,
  newAchievements: [],
};

const JUDUL_TAHAP: Record<TahapRemedial, string> = {
  prasyarat: 'Periksa konsep dasar',
  penjelasan: 'Pelajari penjelasan',
  penguatan: 'Selesaikan soal penguatan',
  utama: 'Tantangan utama',
};

const PENGANTAR: Record<TahapRemedial, string> = {
  prasyarat: 'Belum tepat. Mari periksa konsep dasarnya. Coba pecahkan petunjuk ini terlebih dahulu.',
  penjelasan: 'Baca penjelasan ini pelan-pelan, lalu lanjutkan.',
  penguatan: 'Uji pemahamanmu dengan satu soal singkat.',
  utama: 'Kamu sudah lebih dekat. Sekarang coba tantangan utamanya lagi.',
};

function susunTahap(isi: RemedialIsi): TahapRemedial[] {
  if (aturanAktif().remedial === 'singkat') return ['penjelasan', 'utama'];
  return isi.penguatan ? ['prasyarat', 'penjelasan', 'penguatan', 'utama'] : ['prasyarat', 'penjelasan', 'utama'];
}

function soalDasar(isi: RemedialIsi, pilihan: RecoveryChoice): SoalDukungan {
  if (isi.prasyarat) return isi.prasyarat;
  if (pilihan.kind === 'review' && pilihan.mission) {
    return { prompt: pilihan.mission.prompt, options: pilihan.mission.options, correctIndex: pilihan.mission.correctIndex ?? 0 };
  }
  const r = pilihan.reflection;
  return { prompt: r?.prompt || '', options: r?.options || [], correctIndex: r?.guideIndex ?? 0 };
}

export function RecoveryChallengePanel({
  gameId,
  missedMission,
  allMissions,
  contextLabel = 'Gerbang Pengetahuan Terkunci',
  periksaUlang,
  onRecovered,
  onCancel,
}: RecoveryChallengePanelProps) {
  const isiLokal = useMemo<RemedialIsi>(
    () => ({ prasyarat: missedMission.prasyarat, penjelasan: missedMission.penjelasan, penguatan: missedMission.penguatan }),
    [missedMission],
  );
  const awal = useMemo(() => bacaRemedial(gameId, missedMission.id) || mulaiRemedial(gameId, missedMission.id, isiLokal), [gameId, missedMission.id, isiLokal]);
  const [catatan, setCatatan] = useState(awal);
  const isi = useMemo<RemedialIsi>(() => ({ ...isiLokal, ...catatan.isi }), [isiLokal, catatan.isi]);
  const daftarTahap = useMemo(() => susunTahap(isi), [isi]);
  const [tahap, setTahap] = useState<TahapRemedial>(() => (daftarTahap.includes(awal.tahap) ? awal.tahap : awal.tahap === 'prasyarat' ? daftarTahap[0] : 'utama'));
  const [selesai, setSelesai] = useState(false);
  const [salahDukungan, setSalahDukungan] = useState<number[]>([]);
  const [dukunganBenar, setDukunganBenar] = useState(false);
  const [pesan, setPesan] = useState('');
  const [memeriksa, setMemeriksa] = useState(false);
  const [petunjuk, setPetunjuk] = useState(0);
  const [xpTerakhir, setXpTerakhir] = useState<XpAwardResult | null>(null);
  const [ulasan, setUlasan] = useState('');
  const benarRef = useRef(0);
  const mulaiRef = useRef(Date.now());
  const judulRef = useRef<HTMLHeadingElement | null>(null);

  const petunjukBertahap = useMemo(() => getProgressiveHints(missedMission), [missedMission]);
  const pilihanDasar = useMemo(() => pickRecoveryQuestion(gameId, missedMission, allMissions), [gameId, missedMission, allMissions]);
  const soal = tahap === 'penguatan' && isi.penguatan ? isi.penguatan : soalDasar(isi, pilihanDasar);
  const urutan = useMemo(
    () => {
      const jumlah = tahap === 'utama' ? missedMission.options.length : soal.options.length;
      return aturanAktif().acakUlang ? urutanAcak(jumlah) : Array.from({ length: jumlah }, (_, i) => i);
    },
    [tahap, catatan.siklus, missedMission.id, missedMission.options.length, soal.options.length],
  );
  const penjelasan = isi.penjelasan || petunjukBertahap.level2;
  const nomor = daftarTahap.indexOf(tahap) + 1;

  useEffect(() => {
    judulRef.current?.focus();
    mulaiRef.current = Date.now();
  }, [tahap, selesai]);

  function pindah(ke: TahapRemedial) {
    majuRemedial(gameId, missedMission.id, ke);
    setTahap(ke);
    setSalahDukungan([]);
    setDukunganBenar(false);
    setPesan('');
  }

  function lanjut() {
    pindah(daftarTahap[Math.min(daftarTahap.length - 1, daftarTahap.indexOf(tahap) + 1)]);
  }

  function bukaPetunjuk() {
    const berikut = Math.min(3, petunjuk + 1);
    setPetunjuk(berikut);
    recordHintUsed(gameId, missedMission.id, missedMission.category || missedMission.title, berikut);
  }

  function jawabDukungan(idx: number) {
    if (dukunganBenar || salahDukungan.includes(idx)) return;
    if (idx === soal.correctIndex) {
      sound.correct();
      setDukunganBenar(true);
      setPesan(tahap === 'penguatan' ? 'Benar! Tantangan utama terbuka kembali.' : 'Benar! Konsep dasarnya sudah kamu ingat.');
      return;
    }
    sound.wrong();
    const salah = [...salahDukungan, idx];
    setSalahDukungan(salah);
    setPesan(
      tahap === 'penguatan'
        ? `Belum tepat. Perhatikan lagi: ${penjelasan}`
        : salah.length === 1
          ? `Belum tepat. ${petunjukBertahap.level1}`
          : `Belum tepat. ${petunjukBertahap.level2}`,
    );
  }

  async function jawabUtama(idx: number) {
    if (memeriksa || selesai) return;
    let benar = idx === missedMission.correctIndex;
    let balik: AnswerFeedback | null = null;
    if (periksaUlang) {
      setMemeriksa(true);
      setPesan('');
      try {
        balik = await periksaUlang(missedMission.id, idx);
        benar = balik.correct;
      } catch {
        setPesan('Jawaban belum terkirim. Periksa koneksi internet, lalu pilih lagi.');
        setMemeriksa(false);
        return;
      }
      setMemeriksa(false);
    }
    const xp = recordQuestionAttempt({
      gameId,
      questionId: missedMission.id,
      category: missedMission.category || missedMission.title,
      correct: benar,
      isRecoveryRetry: true,
      hintLevel: petunjuk,
      timeSpentSec: Math.max(1, Math.round((Date.now() - mulaiRef.current) / 1000)),
      remedial: balik?.remedial || isiLokal,
      pilihan: idx,
    });
    if (benar) {
      sound.correct();
      benarRef.current = idx;
      setXpTerakhir(xp);
      setUlasan(pembahasanTampil(gameId, missedMission.id, balik?.explanation || missedMission.explanation, 'remedial'));
      setSelesai(true);
      return;
    }
    sound.wrong();
    const baru = bacaRemedial(gameId, missedMission.id) || mulaiRemedial(gameId, missedMission.id, balik?.remedial || isiLokal, idx);
    setCatatan(baru);
    setTahap(daftarTahap[0]);
    setSalahDukungan([]);
    setDukunganBenar(false);
    setPesan('');
    setPetunjuk(p => Math.min(3, p + 1));
  }

  const barisPilihan = (indeks: number, teks: string, no: number, keadaan: 'biasa' | 'benar' | 'salah' | 'dicoba', saatPilih: () => void) => (
    <button
      key={indeks}
      type="button"
      disabled={keadaan !== 'biasa' || memeriksa || dukunganBenar}
      onClick={saatPilih}
      className={`min-h-[46px] w-full text-left rounded-xl border-2 px-3.5 py-2.5 text-sm font-semibold transition-colors flex items-center gap-2.5 ${
        keadaan === 'benar'
          ? 'bg-emerald-50 border-emerald-600 text-emerald-950'
          : keadaan === 'salah'
            ? 'bg-amber-50 border-amber-500 text-amber-950'
            : keadaan === 'dicoba'
              ? 'bg-slate-100 border-slate-300 text-slate-600'
              : 'bg-white border-slate-200 hover:border-sky-500 text-[#0f2942]'
      }`}
    >
      <span className="font-mono text-xs font-black w-6 h-6 rounded-md bg-black/5 flex items-center justify-center shrink-0">{no}</span>
      <span className="break-words min-w-0 flex-1">{teks}</span>
      {keadaan === 'benar' && <Check className="w-4 h-4 shrink-0" aria-label="Benar" />}
      {keadaan === 'salah' && <X className="w-4 h-4 shrink-0" aria-label="Belum tepat" />}
      {keadaan === 'dicoba' && <span className="text-[11px] shrink-0">Sudah dicoba</span>}
    </button>
  );

  const tombolLanjut = (teks: string) => (
    <button
      type="button"
      onClick={lanjut}
      className="min-h-[46px] w-full rounded-xl bg-[#0369a1] hover:bg-[#075985] text-white font-black text-sm inline-flex items-center justify-center gap-1.5 border-b-4 border-[#0c4a6e]"
    >
      <span>{teks}</span>
      <ArrowRight className="w-4 h-4" />
    </button>
  );

  return (
    <div
      className="gs-scroll-panel absolute inset-0 z-40 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Perkuat pemahaman"
    >
      <div className="gs-scroll-panel w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-[24px] bg-[#fffdf7] border-[3px] border-amber-300 shadow-2xl p-4 sm:p-6 my-auto space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-amber-900 bg-amber-100 border border-amber-300 rounded-lg px-2 py-0.5">
              {selesai ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Lock className="w-3.5 h-3.5 shrink-0" />}
              {selesai ? 'Pemahaman diperkuat' : contextLabel}
            </span>
            <h3 ref={judulRef} tabIndex={-1} className="text-base sm:text-lg font-black text-[#0f2942] leading-tight outline-none">
              {selesai ? 'Benar!' : JUDUL_TAHAP[tahap]}
            </h3>
            {!selesai && (
              <p className="text-xs font-semibold text-slate-600">
                Langkah {nomor} dari {daftarTahap.length}
              </p>
            )}
          </div>
          {onCancel && !selesai && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Tutup, lanjutkan nanti"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#dc2626] hover:bg-[#b91c1c] text-white inline-flex items-center justify-center shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {!selesai && (
          <div className="flex gap-1.5" aria-hidden="true">
            {daftarTahap.map((t, i) => (
              <span key={t} className={`h-1.5 flex-1 rounded-full ${i < nomor ? 'bg-emerald-600' : 'bg-slate-200'}`} />
            ))}
          </div>
        )}

        {!selesai && (
          <div className="rounded-2xl bg-sky-50 border border-sky-200 p-3 text-xs font-semibold text-sky-950 flex items-start gap-2">
            <Brain className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <span>{PENGANTAR[tahap]}</span>
          </div>
        )}

        {!selesai && (tahap === 'prasyarat' || tahap === 'penguatan') && (
          <div className="space-y-3">
            <p className="text-sm sm:text-base font-bold text-[#0f2942] leading-snug break-words">{soal.prompt}</p>
            <div className="grid gap-2">
              {urutan.map((idx, no) =>
                barisPilihan(
                  idx,
                  soal.options[idx],
                  no + 1,
                  dukunganBenar && idx === soal.correctIndex ? 'benar' : salahDukungan.includes(idx) ? 'salah' : 'biasa',
                  () => jawabDukungan(idx),
                ),
              )}
            </div>
          </div>
        )}

        {!selesai && tahap === 'penjelasan' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 text-sm font-medium text-[#0f2942] leading-relaxed break-words space-y-2">
              <p>{penjelasan}</p>
              {catatan.siklus > 1 && <p>{petunjukBertahap.level1}</p>}
              {catatan.siklus > 2 && <p>{petunjukBertahap.level3}</p>}
            </div>
            {tombolLanjut('Saya sudah membaca')}
          </div>
        )}

        {!selesai && tahap === 'utama' && (
          <div className="space-y-3">
            <p className="text-sm sm:text-base font-bold text-[#0f2942] leading-snug break-words">{missedMission.prompt}</p>
            <BantuSoal misi={missedMission} terjawab={selesai} tanpaWaktu />
            {petunjuk > 0 && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-950 space-y-1">
                <p>{petunjukBertahap.level1}</p>
                {petunjuk > 1 && <p>{petunjukBertahap.level2}</p>}
                {petunjuk > 2 && <p>{petunjukBertahap.level3}</p>}
              </div>
            )}
            <div className="grid gap-2">
              {urutan.map((idx, no) =>
                barisPilihan(
                  idx,
                  missedMission.options[idx],
                  no + 1,
                  catatan.siklus > 2 && catatan.dicoba.includes(idx) ? 'dicoba' : 'biasa',
                  () => void jawabUtama(idx),
                ),
              )}
            </div>
            {petunjuk < 3 && aturanAktif().petunjuk !== 'mati' && (
              <button
                type="button"
                onClick={bukaPetunjuk}
                className="min-h-[44px] px-3 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-black inline-flex items-center gap-1.5"
              >
                <Lightbulb className="w-4 h-4" />
                Buka petunjuk
              </button>
            )}
          </div>
        )}

        {!selesai && (pesan || memeriksa) && (
          <div
            role="status"
            className={`rounded-xl border p-3 text-xs font-semibold flex items-start gap-2 ${
              dukunganBenar ? 'bg-emerald-50 border-emerald-300 text-emerald-950' : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {dukunganBenar ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <RotateCcw className="w-4 h-4 shrink-0 mt-0.5" />}
            <span className="break-words min-w-0">{memeriksa ? 'Memeriksa jawaban...' : pesan}</span>
          </div>
        )}

        {!selesai && dukunganBenar && tombolLanjut(tahap === 'penguatan' ? 'Coba tantangan utama' : 'Lanjut ke penjelasan')}

        {selesai && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-100 border-2 border-emerald-400 text-emerald-700 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <p className="text-sm font-semibold text-slate-700">Kamu menyelesaikan tantangan setelah memperkuat konsepnya.</p>
            {ulasan && <p className="text-sm text-left rounded-xl bg-white border border-slate-200 p-3 text-[#0f2942] break-words">{ulasan}</p>}
            {xpTerakhir && xpTerakhir.knowledgeDelta > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-sky-100 border border-sky-300 text-sky-900 px-3 py-1.5 text-xs font-black">
                <BookOpen className="w-4 h-4" />
                <span>+{xpTerakhir.knowledgeDelta} XP Pengetahuan</span>
              </div>
            )}
            <button
              type="button"
              onClick={() =>
                onRecovered({ xpAwarded: xpTerakhir || TANPA_XP, pilihan: benarRef.current })
              }
              className="min-h-[48px] w-full rounded-xl bg-[#047857] hover:bg-[#065f46] text-white font-black text-sm border-b-4 border-[#064e3b]"
            >
              Lanjutkan permainan
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
