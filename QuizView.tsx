import {
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { QUIZZES_BY_VIDEO } from './dataLearning';
import { VIDEOS } from './dataVideos';
import { shuffleArray } from './storage';
import { QuizQuestion, QuizResultRecord, VideoId } from './types';

interface QuizViewProps {
  activeVideoId: VideoId;
  quizResults: Partial<Record<VideoId, QuizResultRecord>>;
  onSelectVideo: (videoId: VideoId) => void;
  onFinishQuiz: (videoId: VideoId, score: number, total: number) => void;
}

interface ShuffledQuizQuestion extends QuizQuestion {
  shuffledOptions: string[];
}

function buildShuffledQuiz(videoId: VideoId): ShuffledQuizQuestion[] {
  return QUIZZES_BY_VIDEO[videoId].map((q) => ({
    ...q,
    shuffledOptions: shuffleArray(q.options),
  }));
}

export default function QuizView({
  activeVideoId,
  quizResults,
  onSelectVideo,
  onFinishQuiz,
}: QuizViewProps) {
  const [questions, setQuestions] = useState<ShuffledQuizQuestion[]>(() =>
    buildShuffledQuiz(activeVideoId)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isFinished, setIsFinished] = useState(false);

  // Reload and reshuffle ONLY the active video's quiz when switching videos
  useEffect(() => {
    setQuestions(buildShuffledQuiz(activeVideoId));
    setCurrentIdx(0);
    setSelectedOption(null);
    setUserAnswers({});
    setIsFinished(false);
  }, [activeVideoId]);

  const currentQuestion = questions[currentIdx];
  const savedRecord = quizResults[activeVideoId];

  const finalScore = useMemo(() => {
    return questions.reduce(
      (acc, q) => (userAnswers[q.id] === q.correctAnswer ? acc + 1 : acc),
      0
    );
  }, [questions, userAnswers]);

  const handleChooseOption = (option: string) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(option);
    setUserAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: option,
    }));
  };

  const handleNext = () => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((idx) => idx + 1);
      setSelectedOption(null);
    } else {
      const score = questions.reduce(
        (acc, q) => (userAnswers[q.id] === q.correctAnswer ? acc + 1 : acc),
        0
      );
      setIsFinished(true);
      onFinishQuiz(activeVideoId, score, questions.length);
    }
  };

  const handleRestart = () => {
    setQuestions(buildShuffledQuiz(activeVideoId));
    setCurrentIdx(0);
    setSelectedOption(null);
    setUserAnswers({});
    setIsFinished(false);
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Header & Video Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            Evaluación de comprensión · Vídeo {VIDEOS[activeVideoId].number}
            {savedRecord
              ? ` · Mejor marca: ${savedRecord.bestScore}/${savedRecord.totalQuestions}`
              : ''}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            ¿Cuánto has entendido?
          </h1>
          <p className="mt-1 text-sm text-slate-300">
            Responde las 7 preguntas sobre{' '}
            <span className="font-semibold text-white">
              {VIDEOS[activeVideoId].shortTitle}
            </span>
            . Las opciones se mezclan en cada intento.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0A1326] p-1 self-start md:self-auto">
          {(['video1', 'video2'] as VideoId[]).map((vidId) => {
            const v = VIDEOS[vidId];
            const active = activeVideoId === vidId;
            return (
              <button
                key={vidId}
                type="button"
                onClick={() => onSelectVideo(vidId)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#060911]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                Quiz Vídeo {v.number}: {v.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {!isFinished && currentQuestion ? (
        <div className="mx-auto max-w-3xl space-y-5">
          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Pregunta{' '}
                <strong className="font-mono-num text-white">
                  {currentIdx + 1}
                </strong>{' '}
                de{' '}
                <strong className="font-mono-num text-white">
                  {questions.length}
                </strong>
              </span>
              <span className="font-mono-num text-[#E5C158]">
                {Math.round(((currentIdx + (selectedOption ? 1 : 0)) / questions.length) * 100)}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C89E28] to-[#F3CE63] transition-all duration-300"
                style={{
                  width: `${((currentIdx + (selectedOption ? 1 : 0)) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="pitch-card-gold rounded-2xl p-6 sm:p-8 space-y-6">
            <h2 className="font-display text-2xl font-bold leading-snug text-white sm:text-3xl">
              {currentQuestion.question}
            </h2>

            <div className="grid grid-cols-1 gap-3">
              {currentQuestion.shuffledOptions.map((option, optIdx) => {
                const letter = String.fromCharCode(65 + optIdx);
                const isAnswered = selectedOption !== null;
                const isSelected = selectedOption === option;
                const isCorrect = option === currentQuestion.correctAnswer;

                let stateClass =
                  'border-white/10 bg-[#0A1428] text-slate-100 hover:border-[#D4AF37]/60 hover:bg-[#112142]';
                if (isAnswered) {
                  if (isCorrect) {
                    stateClass =
                      'border-emerald-400/70 bg-emerald-500/15 text-emerald-100';
                  } else if (isSelected && !isCorrect) {
                    stateClass =
                      'border-rose-400/70 bg-rose-500/15 text-rose-100';
                  } else {
                    stateClass = 'border-white/5 bg-[#081020] text-slate-500';
                  }
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleChooseOption(option)}
                    className={`flex items-center justify-between gap-4 rounded-xl border px-5 py-4 text-left text-sm font-medium transition-colors sm:text-base ${
                      isAnswered ? 'cursor-default' : 'cursor-pointer'
                    } ${stateClass}`}
                  >
                    <div className="flex items-center gap-3.5">
                      <span className="font-mono-num flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-xs font-semibold shrink-0">
                        {letter}
                      </span>
                      <span>{option}</span>
                    </div>

                    {isAnswered && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    )}
                    {isAnswered && isSelected && !isCorrect && (
                      <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Post-answer Feedback & Armenian Explanation */}
            {selectedOption !== null && (
              <div className="space-y-4 border-t border-white/10 pt-5">
                <div
                  className={`rounded-xl border p-4 ${
                    selectedOption === currentQuestion.correctAnswer
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-rose-500/35 bg-rose-500/10'
                  }`}
                >
                  <p
                    className={`text-sm font-bold ${
                      selectedOption === currentQuestion.correctAnswer
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }`}
                  >
                    {selectedOption === currentQuestion.correctAnswer
                      ? '¡Respuesta correcta!'
                      : `Incorrecto · Respuesta correcta: ${currentQuestion.correctAnswer}`}
                  </p>
                  <p className="font-armenian mt-2 text-sm leading-relaxed text-slate-100">
                    {currentQuestion.explanationArmenian}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleNext}
                    className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      {currentIdx + 1 < questions.length
                        ? 'Siguiente pregunta'
                        : 'Ver resultado final'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Final Results Screen */
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="pitch-card-gold rounded-2xl p-8 text-center">
            <Trophy className="mx-auto h-12 w-12 text-[#E5C158]" />
            <p className="mt-3 text-xs font-medium text-[#E5C158]">
              Resultado del Vídeo {VIDEOS[activeVideoId].number}
            </p>
            <h2 className="mt-1 font-display text-4xl font-extrabold text-white">
              <span className="font-mono-num">{finalScore}</span> /{' '}
              <span className="font-mono-num">{questions.length}</span>{' '}
              correctas
            </h2>
            <p className="font-armenian mt-3 text-sm leading-relaxed text-slate-200">
              {finalScore >= 6
                ? 'Հիանալի արդյունք։ Դու շատ լավ ես հասկանում Կրիշտիանու Ռոնալդուի իսպաներեն խոսքը։'
                : finalScore >= 4
                  ? 'Լավ աշխատանք։ Դիտիր ենթագրերը ևս մեկ անգամ՝ 100% արդյունքի հասնելու համար։'
                  : 'Փորձիր նորից դիտել տեսանյութը ինտերակտիվ ենթագրերով և կրկին անցնել վիկտորինան։'}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleRestart}
                className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Repetir cuestionario</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectVideo(activeVideoId === 'video1' ? 'video2' : 'video1')
                }
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:border-[#D4AF37]/50 whitespace-nowrap cursor-pointer"
              >
                <span>
                  Ir al Quiz Vídeo {activeVideoId === 'video1' ? '2' : '1'}
                </span>
              </button>
            </div>
          </div>

          {/* Review Breakdown */}
          <div className="space-y-3">
            <h3 className="font-display text-xl font-bold text-white">
              Resumen de respuestas
            </h3>
            {questions.map((q, idx) => {
              const userAns = userAnswers[q.id];
              const ok = userAns === q.correctAnswer;
              return (
                <div key={q.id} className="pitch-card rounded-xl p-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {idx + 1}. {q.question}
                    </p>
                    {ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-300">
                    Tu respuesta:{' '}
                    <span className={ok ? 'text-emerald-300' : 'text-rose-300'}>
                      {userAns}
                    </span>
                    {!ok && (
                      <>
                        {' · '}Correcta:{' '}
                        <span className="text-emerald-300">
                          {q.correctAnswer}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="font-armenian text-xs text-slate-400">
                    {q.explanationArmenian}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
