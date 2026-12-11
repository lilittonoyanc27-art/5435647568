import {
  CheckCircle2,
  Clock,
  Flame,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FILL_BLANK_ITEMS,
  LISTEN_WRITE_ITEMS,
  QUICK_TRANSLATE_ITEMS,
  TRUE_FALSE_ITEMS,
  WORD_ORDER_ITEMS,
} from './dataLearning';
import {
  normalizeSpanishCompare,
  shuffleArray,
  speakSpanish,
} from './storage';
import {
  DifficultyLevel,
  FillBlankItem,
  GameStats,
  ListenWriteItem,
  MiniGameMode,
  QuickTranslateItem,
  TrueFalseItem,
  VideoId,
  WordOrderItem,
} from './types';

interface GamesViewProps {
  activeVideoId: VideoId;
  gameStats: GameStats;
  onRecordGameFinish: (
    mode: MiniGameMode,
    pointsEarned: number,
    bestStreakInRun: number
  ) => void;
}

const MODE_META: {
  id: MiniGameMode;
  title: string;
  descEs: string;
  descAm: string;
}[] = [
  {
    id: 'completa',
    title: 'Completa la frase',
    descEs: 'Inserta la palabra que falta en la frase de la entrevista.',
    descAm: 'Տեղադրիր հարցազրույցի բաց թողնված բառը։',
  },
  {
    id: 'ordena',
    title: 'Ordena las palabras',
    descEs: 'Construye la frase original ordenando las palabras mezcladas.',
    descAm: 'Դասավորիր խառնված բառերը՝ ստանալով ճիշտ նախադասությունը։',
  },
  {
    id: 'escucha',
    title: 'Escucha y escribe',
    descEs: 'Escucha la frase en español y escríbela con precisión.',
    descAm: 'Լսիր իսպաներեն նախադասությունը և գրիր այն։',
  },
  {
    id: 'verdadero_falso',
    title: 'Verdadero o falso',
    descEs: 'Decide si cada afirmación coincide con las entrevistas.',
    descAm: 'Որոշիր՝ պնդումը համապատասխանո՞ւմ է տեսանյութին, թե՞ ոչ։',
  },
  {
    id: 'traduccion',
    title: 'Traducción rápida',
    descEs: 'Traduce contrarreloj entre español y armenio.',
    descAm: 'Արագ թարգմանիր իսպաներենից հայերեն կամ հակառակը։',
  },
];

const DIFFICULTY_CONFIG: Record<
  DifficultyLevel,
  { label: string; seconds: number; multiplier: number; basePoints: number }
> = {
  principiante: {
    label: 'Principiante',
    seconds: 30,
    multiplier: 1,
    basePoints: 40,
  },
  profesional: {
    label: 'Profesional',
    seconds: 20,
    multiplier: 1.5,
    basePoints: 60,
  },
  campeon: {
    label: 'Campeón',
    seconds: 12,
    multiplier: 2,
    basePoints: 90,
  },
};

type GameVideoFilter = 'all' | 'video1' | 'video2';
type TranslateDirection = 'es_am' | 'am_es' | 'mixto';

interface TranslateRound {
  item: QuickTranslateItem;
  direction: 'es_am' | 'am_es';
  options: string[];
  correctAnswer: string;
}

export default function GamesView({
  activeVideoId,
  gameStats,
  onRecordGameFinish,
}: GamesViewProps) {
  const [mode, setMode] = useState<MiniGameMode>('completa');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('profesional');
  const [videoFilter, setVideoFilter] = useState<GameVideoFilter>(activeVideoId);
  const [translateDir, setTranslateDir] = useState<TranslateDirection>('mixto');

  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');

  useEffect(() => {
    setVideoFilter(activeVideoId);
    setPhase('lobby');
  }, [activeVideoId]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestRunStreak, setBestRunStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(DIFFICULTY_CONFIG.profesional.seconds);
  const [roundFeedback, setRoundFeedback] = useState<{
    correct: boolean;
    messageEs: string;
    detailAm: string;
  } | null>(null);

  // Round decks for each mode
  const [fillDeck, setFillDeck] = useState<
    (FillBlankItem & { shuffledOptions: string[] })[]
  >([]);
  const [orderDeck, setOrderDeck] = useState<
    (WordOrderItem & { scrambled: { id: string; word: string }[] })[]
  >([]);
  const [listenDeck, setListenDeck] = useState<ListenWriteItem[]>([]);
  const [tfDeck, setTfDeck] = useState<TrueFalseItem[]>([]);
  const [translateDeck, setTranslateDeck] = useState<TranslateRound[]>([]);

  // Per-round inputs
  const [pickedWordIds, setPickedWordIds] = useState<string[]>([]);
  const [typedAnswer, setTypedAnswer] = useState('');

  const diffCfg = DIFFICULTY_CONFIG[difficulty];

  const totalRounds = useMemo(() => {
    if (mode === 'completa') return fillDeck.length;
    if (mode === 'ordena') return orderDeck.length;
    if (mode === 'escucha') return listenDeck.length;
    if (mode === 'verdadero_falso') return tfDeck.length;
    return translateDeck.length;
  }, [
    mode,
    fillDeck.length,
    orderDeck.length,
    listenDeck.length,
    tfDeck.length,
    translateDeck.length,
  ]);

  const startMatch = useCallback(() => {
    const filterByVid = <T extends { videoId: VideoId }>(arr: T[]) =>
      videoFilter === 'all' ? arr : arr.filter((x) => x.videoId === videoFilter);

    const ROUND_LIMIT = 6;

    if (mode === 'completa') {
      const pool = shuffleArray(filterByVid(FILL_BLANK_ITEMS)).slice(
        0,
        ROUND_LIMIT
      );
      setFillDeck(
        pool.map((item) => ({
          ...item,
          shuffledOptions: shuffleArray(item.options),
        }))
      );
    } else if (mode === 'ordena') {
      const pool = shuffleArray(filterByVid(WORD_ORDER_ITEMS)).slice(
        0,
        ROUND_LIMIT
      );
      setOrderDeck(
        pool.map((item) => {
          let scrambled = shuffleArray(
            item.words.map((w, idx) => ({ id: `${item.id}-${idx}`, word: w }))
          );
          if (scrambled.map((x) => x.word).join(' ') === item.words.join(' ')) {
            scrambled = [...scrambled].reverse();
          }
          return { ...item, scrambled };
        })
      );
    } else if (mode === 'escucha') {
      const pool = shuffleArray(filterByVid(LISTEN_WRITE_ITEMS)).slice(
        0,
        ROUND_LIMIT
      );
      setListenDeck(pool);
      if (pool[0]) {
        window.setTimeout(() => speakSpanish(pool[0].phrase, 0.9), 200);
      }
    } else if (mode === 'verdadero_falso') {
      const pool = shuffleArray(filterByVid(TRUE_FALSE_ITEMS)).slice(
        0,
        ROUND_LIMIT
      );
      setTfDeck(pool);
    } else {
      const allPool = QUICK_TRANSLATE_ITEMS;
      const sourcePool = shuffleArray(filterByVid(allPool)).slice(0, ROUND_LIMIT);
      const rounds: TranslateRound[] = sourcePool.map((item, idx) => {
        const dir: 'es_am' | 'am_es' =
          translateDir === 'mixto'
            ? idx % 2 === 0
              ? 'es_am'
              : 'am_es'
            : translateDir;
        const distractors = shuffleArray(
          allPool.filter((other) => other.id !== item.id)
        )
          .slice(0, 3)
          .map((d) => (dir === 'es_am' ? d.armenian : d.spanish));
        const correct = dir === 'es_am' ? item.armenian : item.spanish;
        return {
          item,
          direction: dir,
          options: shuffleArray([correct, ...distractors]),
          correctAnswer: correct,
        };
      });
      setTranslateDeck(rounds);
    }

    setRoundIndex(0);
    setScore(0);
    setStreak(0);
    setBestRunStreak(0);
    setCorrectCount(0);
    setPickedWordIds([]);
    setTypedAnswer('');
    setRoundFeedback(null);
    setTimeLeft(diffCfg.seconds);
    setPhase('playing');
  }, [diffCfg.seconds, mode, translateDir, videoFilter]);

  const handleRoundResult = useCallback(
    (isCorrect: boolean, messageEs: string, detailAm: string) => {
      if (roundFeedback) return;
      if (isCorrect) {
        const nextStreak = streak + 1;
        const speedBonus = Math.round(timeLeft * 2);
        const streakBonus = nextStreak >= 3 ? 25 : 0;
        const gained = Math.round(
          (diffCfg.basePoints + speedBonus + streakBonus) * diffCfg.multiplier
        );
        setScore((s) => s + gained);
        setStreak(nextStreak);
        setBestRunStreak((b) => Math.max(b, nextStreak));
        setCorrectCount((c) => c + 1);
      } else {
        setStreak(0);
      }
      setRoundFeedback({ correct: isCorrect, messageEs, detailAm });
    },
    [diffCfg.basePoints, diffCfg.multiplier, roundFeedback, streak, timeLeft]
  );

  // Countdown timer during active round
  useEffect(() => {
    if (phase !== 'playing' || roundFeedback !== null) return;
    if (timeLeft <= 0) {
      handleRoundResult(
        false,
        'Tiempo agotado',
        'Ժամանակը սպառվեց։ Անցիր հաջորդ հարցին։'
      );
      return;
    }
    const timer = window.setTimeout(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [phase, roundFeedback, timeLeft, handleRoundResult]);

  const handleNextRound = () => {
    const nextIdx = roundIndex + 1;
    if (nextIdx >= totalRounds) {
      setPhase('summary');
      onRecordGameFinish(mode, score, bestRunStreak);
      return;
    }
    setRoundIndex(nextIdx);
    setRoundFeedback(null);
    setPickedWordIds([]);
    setTypedAnswer('');
    setTimeLeft(diffCfg.seconds);
    if (mode === 'escucha' && listenDeck[nextIdx]) {
      window.setTimeout(() => speakSpanish(listenDeck[nextIdx].phrase, 0.9), 200);
    }
  };

  // Mode-specific handlers
  const handleFillChoice = (word: string) => {
    const current = fillDeck[roundIndex];
    if (!current || roundFeedback) return;
    const ok = word === current.missingWord;
    handleRoundResult(
      ok,
      ok ? '¡Exacto!' : `Palabra correcta: ${current.missingWord}`,
      `Հուշում՝ ${current.armenianHint}`
    );
  };

  const handleCheckWordOrder = () => {
    const current = orderDeck[roundIndex];
    if (!current || roundFeedback) return;
    const built = pickedWordIds
      .map((id) => current.scrambled.find((w) => w.id === id)?.word ?? '')
      .join(' ');
    const ok =
      normalizeSpanishCompare(built) ===
      normalizeSpanishCompare(current.sentence);
    handleRoundResult(
      ok,
      ok ? '¡Orden perfecto!' : `Frase correcta: ${current.sentence}`,
      current.armenianHint
    );
  };

  const handleCheckListenWrite = () => {
    const current = listenDeck[roundIndex];
    if (!current || roundFeedback || !typedAnswer.trim()) return;
    const ok =
      normalizeSpanishCompare(typedAnswer) ===
      normalizeSpanishCompare(current.phrase);
    handleRoundResult(
      ok,
      ok ? '¡Excelente oído!' : `Frase exacta: ${current.phrase}`,
      current.armenianHint
    );
  };

  const handleTrueFalse = (choice: boolean) => {
    const current = tfDeck[roundIndex];
    if (!current || roundFeedback) return;
    const ok = choice === current.isTrue;
    handleRoundResult(
      ok,
      ok
        ? '¡Correcto!'
        : `La afirmación es ${current.isTrue ? 'Verdadera' : 'Falsa'}.`,
      current.explanationArmenian
    );
  };

  const handleTranslateChoice = (choice: string) => {
    const current = translateDeck[roundIndex];
    if (!current || roundFeedback) return;
    const ok = choice === current.correctAnswer;
    handleRoundResult(
      ok,
      ok ? '¡Traducción perfecta!' : `Respuesta correcta: ${current.correctAnswer}`,
      `${current.item.spanish} — ${current.item.armenian}`
    );
  };

  const activeModeMeta = MODE_META.find((m) => m.id === mode) ?? MODE_META[0];

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            5 modos de juego · Puntos acumulados:{' '}
            <span className="font-mono-num">{gameStats.totalPoints}</span> ·
            Mejor racha:{' '}
            <span className="font-mono-num">{gameStats.bestStreak}</span>
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Minijuegos
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Entrena tu velocidad, oído y memoria con rondas contrarreloj, rachas
            y niveles de dificultad.
          </p>
        </div>

        {phase !== 'lobby' && (
          <button
            type="button"
            onClick={() => setPhase('lobby')}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:border-[#D4AF37]/50 md:self-auto whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Cambiar modo</span>
          </button>
        )}
      </div>

      {/* LOBBY: Choose Mode, Difficulty, Video Source */}
      {phase === 'lobby' && (
        <div className="space-y-6">
          {/* 5 Mode Selector Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {MODE_META.map((m) => {
              const selected = mode === m.id;
              const bestForMode = gameStats.bestScoreByMode[m.id] ?? 0;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`flex flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'pitch-card-gold'
                      : 'pitch-card hover:border-white/25'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-[#E5C158]">
                      <span>Modo</span>
                      {bestForMode > 0 && (
                        <span className="font-mono-num">
                          Récord {bestForMode}
                        </span>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-display text-xl font-bold text-white">
                      {m.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {m.descEs}
                    </p>
                  </div>
                  <p className="font-armenian border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                    {m.descAm}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Match Configuration Bar */}
          <div className="pitch-card-gold rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {/* Difficulty */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-300">
                  Nivel de dificultad
                </p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#070E1E] p-1">
                  {(
                    ['principiante', 'profesional', 'campeon'] as DifficultyLevel[]
                  ).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setDifficulty(lvl)}
                      className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        difficulty === lvl
                          ? 'bg-[#D4AF37] text-[#060911]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {DIFFICULTY_CONFIG[lvl].label}
                    </button>
                  ))}
                </div>
                <p className="font-mono-num text-[11px] text-slate-400">
                  {diffCfg.seconds}s / pregunta · Multiplicador x
                  {diffCfg.multiplier}
                </p>
              </div>

              {/* Video Filter */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-300">
                  Contenido del partido
                </p>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#070E1E] p-1">
                  {(
                    [
                      { id: 'all', label: 'Ambos' },
                      { id: 'video1', label: 'Vídeo 1' },
                      { id: 'video2', label: 'Vídeo 2' },
                    ] as { id: GameVideoFilter; label: string }[]
                  ).map((vf) => (
                    <button
                      key={vf.id}
                      type="button"
                      onClick={() => setVideoFilter(vf.id)}
                      className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        videoFilter === vf.id
                          ? 'bg-[#D4AF37] text-[#060911]'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {vf.label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-400">
                  Vídeo activo actual: Vídeo {activeVideoId === 'video1' ? '1' : '2'}
                </p>
              </div>

              {/* Translation direction (only for Traducción rápida) or Launch */}
              <div className="space-y-2">
                {mode === 'traduccion' ? (
                  <>
                    <p className="text-xs font-medium text-slate-300">
                      Dirección de traducción
                    </p>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-[#070E1E] p-1">
                      {(
                        [
                          { id: 'es_am', label: 'ES → AM' },
                          { id: 'am_es', label: 'AM → ES' },
                          { id: 'mixto', label: 'Mixto' },
                        ] as { id: TranslateDirection; label: string }[]
                      ).map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => setTranslateDir(dir.id)}
                          className={`rounded-lg px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            translateDir === dir.id
                              ? 'bg-[#D4AF37] text-[#060911]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-300">
                      Modo seleccionado
                    </p>
                    <p className="font-display text-xl font-bold text-[#FCE38A]">
                      {activeModeMeta.title}
                    </p>
                    <p className="font-armenian text-xs text-slate-400">
                      {activeModeMeta.descAm}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={startMatch}
                className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Empezar partida</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE GAMEPLAY ARENA */}
      {phase === 'playing' && (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* HUD Bar: Round, Timer, Points, Streak */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="pitch-card rounded-xl px-4 py-3">
              <p className="text-[11px] text-slate-400">Ronda</p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-white">
                {roundIndex + 1} / {totalRounds}
              </p>
            </div>
            <div className="pitch-card rounded-xl px-4 py-3">
              <p className="flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3.5 w-3.5 text-[#E5C158]" />
                <span>Tiempo</span>
              </p>
              <p
                className={`font-mono-num mt-0.5 text-lg font-bold ${
                  timeLeft <= 5 ? 'text-rose-400' : 'text-white'
                }`}
              >
                {timeLeft}s
              </p>
            </div>
            <div className="pitch-card rounded-xl px-4 py-3">
              <p className="text-[11px] text-slate-400">Puntos</p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-[#FCE38A]">
                {score}
              </p>
            </div>
            <div className="pitch-card rounded-xl px-4 py-3">
              <p className="flex items-center gap-1 text-[11px] text-slate-400">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                <span>Racha</span>
              </p>
              <p className="font-mono-num mt-0.5 text-lg font-bold text-white">
                {streak}x
              </p>
            </div>
          </div>

          {/* Game Card Body */}
          <div className="pitch-card-gold rounded-2xl p-6 sm:p-8 space-y-6">
            {/* MODE 1: Completa la frase */}
            {mode === 'completa' && fillDeck[roundIndex] && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Completa la frase
                    {difficulty !== 'campeon'
                      ? ` · Pista: ${fillDeck[roundIndex].armenianHint}`
                      : ''}
                  </p>
                  <h2 className="mt-3 text-xl font-bold leading-relaxed text-white sm:text-2xl">
                    {fillDeck[roundIndex].sentenceBefore}{' '}
                    <span className="inline-block min-w-24 border-b-2 border-[#D4AF37] px-2 text-center text-[#FCE38A]">
                      {roundFeedback ? fillDeck[roundIndex].missingWord : '_____'}
                    </span>{' '}
                    {fillDeck[roundIndex].sentenceAfter}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {fillDeck[roundIndex].shuffledOptions.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(roundFeedback)}
                      onClick={() => handleFillChoice(opt)}
                      className="rounded-xl border border-white/15 bg-[#0A1428] px-5 py-3.5 text-left text-sm font-semibold text-white transition-colors hover:border-[#D4AF37]/60 hover:bg-[#122244] disabled:opacity-60 cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* MODE 2: Ordena las palabras */}
            {mode === 'ordena' && orderDeck[roundIndex] && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Ordena las palabras
                  </p>
                  <p className="font-armenian mt-2 text-sm text-slate-300">
                    {orderDeck[roundIndex].armenianHint}
                  </p>
                </div>

                {/* Assembled sentence zone */}
                <div className="min-h-16 rounded-xl border border-dashed border-[#D4AF37]/40 bg-[#070E1E] p-3.5">
                  {pickedWordIds.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Haz clic en las palabras de abajo en el orden correcto...
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {pickedWordIds.map((wid) => {
                        const obj = orderDeck[roundIndex].scrambled.find(
                          (x) => x.id === wid
                        );
                        if (!obj) return null;
                        return (
                          <button
                            key={wid}
                            type="button"
                            disabled={Boolean(roundFeedback)}
                            onClick={() =>
                              setPickedWordIds((prev) =>
                                prev.filter((id) => id !== wid)
                              )
                            }
                            className="rounded-lg bg-[#D4AF37] px-3 py-1.5 text-sm font-bold text-[#060911] cursor-pointer"
                          >
                            {obj.word}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Word pool */}
                <div className="flex flex-wrap gap-2">
                  {orderDeck[roundIndex].scrambled.map((tile) => {
                    const used = pickedWordIds.includes(tile.id);
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        disabled={used || Boolean(roundFeedback)}
                        onClick={() =>
                          setPickedWordIds((prev) => [...prev, tile.id])
                        }
                        className={`rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                          used
                            ? 'border-white/5 bg-white/5 text-slate-600'
                            : 'border-white/15 bg-[#0D1A35] text-white hover:border-[#D4AF37]/60'
                        }`}
                      >
                        {tile.word}
                      </button>
                    );
                  })}
                </div>

                {!roundFeedback && (
                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setPickedWordIds([])}
                      className="text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                    >
                      Limpiar selección
                    </button>
                    <button
                      type="button"
                      disabled={
                        pickedWordIds.length !==
                        orderDeck[roundIndex].scrambled.length
                      }
                      onClick={handleCheckWordOrder}
                      className="gold-shimmer-btn rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Comprobar frase
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* MODE 3: Escucha y escribe */}
            {mode === 'escucha' && listenDeck[roundIndex] && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Escucha y escribe
                  </p>
                  <p className="mt-1 text-sm text-slate-300">
                    Escucha la frase en español y escríbela exactamente como la
                    oyes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      speakSpanish(listenDeck[roundIndex].phrase, 0.92)
                    }
                    className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4" />
                    <span>Escuchar frase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      speakSpanish(listenDeck[roundIndex].phrase, 0.68)
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-[#D4AF37]/50 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#E5C158]" />
                    <span>Escuchar lento (0.7x)</span>
                  </button>
                </div>

                {difficulty === 'principiante' && (
                  <p className="font-armenian text-xs text-slate-400">
                    Թարգմանության հուշում՝ {listenDeck[roundIndex].armenianHint}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCheckListenWrite();
                  }}
                  className="space-y-3"
                >
                  <input
                    type="text"
                    value={typedAnswer}
                    disabled={Boolean(roundFeedback)}
                    onChange={(e) => setTypedAnswer(e.target.value)}
                    placeholder="Escribe aquí lo que escuchas..."
                    className="w-full rounded-xl border border-white/15 bg-[#081022] px-4 py-3 text-base text-white placeholder:text-slate-500 focus:border-[#D4AF37]/60 focus:outline-none"
                  />
                  {!roundFeedback && (
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!typedAnswer.trim()}
                        className="gold-shimmer-btn rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Comprobar
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* MODE 4: Verdadero o falso */}
            {mode === 'verdadero_falso' && tfDeck[roundIndex] && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Verdadero o falso · Vídeo{' '}
                    {tfDeck[roundIndex].videoId === 'video1' ? '1' : '2'}
                  </p>
                  <h2 className="mt-3 font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
                    «{tfDeck[roundIndex].statementEs}»
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="button"
                    disabled={Boolean(roundFeedback)}
                    onClick={() => handleTrueFalse(true)}
                    className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-6 py-4 text-base font-bold text-emerald-200 transition-colors hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    Verdadero
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(roundFeedback)}
                    onClick={() => handleTrueFalse(false)}
                    className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-6 py-4 text-base font-bold text-rose-200 transition-colors hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                  >
                    Falso
                  </button>
                </div>
              </div>
            )}

            {/* MODE 5: Traducción rápida */}
            {mode === 'traduccion' && translateDeck[roundIndex] && (
              <div className="space-y-6">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Traducción rápida ·{' '}
                    {translateDeck[roundIndex].direction === 'es_am'
                      ? 'Español → Armenio'
                      : 'Armenio → Español'}
                  </p>
                  <h2
                    className={`mt-3 text-2xl font-bold text-white sm:text-3xl ${
                      translateDeck[roundIndex].direction === 'am_es'
                        ? 'font-armenian'
                        : 'font-display'
                    }`}
                  >
                    {translateDeck[roundIndex].direction === 'es_am'
                      ? translateDeck[roundIndex].item.spanish
                      : translateDeck[roundIndex].item.armenian}
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {translateDeck[roundIndex].options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(roundFeedback)}
                      onClick={() => handleTranslateChoice(opt)}
                      className={`rounded-xl border border-white/15 bg-[#0A1428] px-4 py-3.5 text-left text-sm font-medium text-white transition-colors hover:border-[#D4AF37]/60 hover:bg-[#122244] disabled:opacity-60 cursor-pointer ${
                        translateDeck[roundIndex].direction === 'es_am'
                          ? 'font-armenian'
                          : ''
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Post-round Feedback */}
            {roundFeedback && (
              <div className="space-y-4 border-t border-white/10 pt-5">
                <div
                  className={`flex items-start gap-3 rounded-xl border p-4 ${
                    roundFeedback.correct
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-rose-500/35 bg-rose-500/10'
                  }`}
                >
                  {roundFeedback.correct ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <p
                      className={`text-sm font-bold ${
                        roundFeedback.correct
                          ? 'text-emerald-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {roundFeedback.messageEs}
                    </p>
                    <p className="font-armenian mt-1 text-sm text-slate-100">
                      {roundFeedback.detailAm}
                    </p>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="gold-shimmer-btn rounded-xl px-6 py-2.5 text-sm font-bold cursor-pointer"
                  >
                    {roundIndex + 1 < totalRounds
                      ? 'Siguiente ronda'
                      : 'Finalizar partida'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUMMARY SCREEN */}
      {phase === 'summary' && (
        <div className="mx-auto max-w-2xl pitch-card-gold rounded-2xl p-8 text-center space-y-6">
          <Trophy className="mx-auto h-12 w-12 text-[#E5C158]" />
          <div>
            <p className="text-xs font-medium text-[#E5C158]">
              Partida finalizada · {activeModeMeta.title} · {diffCfg.label}
            </p>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-white">
              <span className="font-mono-num text-[#FCE38A]">+{score}</span>{' '}
              puntos
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3 border-y border-white/10 py-4">
            <div>
              <p className="text-xs text-slate-400">Aciertos</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-white">
                {correctCount}/{totalRounds}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Mejor racha</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-[#E5C158]">
                {bestRunStreak}x
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Total acumulado</p>
              <p className="font-mono-num mt-1 text-xl font-bold text-white">
                {gameStats.totalPoints}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={startMatch}
              className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Jugar otra vez</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('lobby')}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white hover:border-[#D4AF37]/50 cursor-pointer"
            >
              Elegir otro modo
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
