import {
  CheckCircle2,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { GRAMMAR_TOPICS } from './dataLearning';
import { VIDEOS } from './dataVideos';
import { speakSpanish } from './storage';
import { VideoId } from './types';

type GrammarFilter = 'all' | 'video1' | 'video2';

interface GrammarViewProps {
  activeVideoId: VideoId;
  completedExerciseIds: string[];
  onCompleteGrammarExercise: (exerciseId: string) => void;
}

export default function GrammarView({
  activeVideoId,
  completedExerciseIds,
  onCompleteGrammarExercise,
}: GrammarViewProps) {
  const [filter, setFilter] = useState<GrammarFilter>(activeVideoId);
  const [selectedTopicId, setSelectedTopicId] = useState<string>(
    GRAMMAR_TOPICS.find((t) => t.videoId === activeVideoId)?.id ??
      GRAMMAR_TOPICS[0].id
  );
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    setFilter(activeVideoId);
    const firstMatch = GRAMMAR_TOPICS.find((t) => t.videoId === activeVideoId);
    if (firstMatch) {
      setSelectedTopicId(firstMatch.id);
    }
  }, [activeVideoId]);

  const visibleTopics = useMemo(() => {
    if (filter === 'all') return GRAMMAR_TOPICS;
    return GRAMMAR_TOPICS.filter((t) => t.videoId === filter);
  }, [filter]);

  const activeTopic =
    visibleTopics.find((t) => t.id === selectedTopicId) ?? visibleTopics[0];

  const totalExercises = GRAMMAR_TOPICS.reduce(
    (sum, t) => sum + t.exercises.length,
    0
  );

  const handleSelectOption = (
    exerciseId: string,
    option: string,
    correctAnswer: string
  ) => {
    setAnswers((prev) => ({ ...prev, [exerciseId]: option }));
    if (option === correctAnswer) {
      onCompleteGrammarExercise(exerciseId);
    }
  };

  const handleResetTopicAnswers = () => {
    if (!activeTopic) return;
    setAnswers((prev) => {
      const next = { ...prev };
      activeTopic.exercises.forEach((ex) => {
        delete next[ex.id];
      });
      return next;
    });
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            8 temas de las entrevistas · {completedExerciseIds.length}/
            {totalExercises} ejercicios completados
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Gramática en contexto
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Cada tema incluye explicación en armenio, ejemplos originales de
            Cristiano Ronaldo y cinco ejercicios interactivos.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0A1326] p-1 self-start md:self-auto">
          {(
            [
              { id: 'all', label: 'Todos (8)' },
              { id: 'video1', label: 'Vídeo 1' },
              { id: 'video2', label: 'Vídeo 2' },
            ] as { id: GrammarFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                const firstMatch =
                  tab.id === 'all'
                    ? GRAMMAR_TOPICS[0]
                    : GRAMMAR_TOPICS.find((t) => t.videoId === tab.id);
                if (firstMatch) setSelectedTopicId(firstMatch.id);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#D4AF37] text-[#060911]'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-column layout: Topic selector left, Lesson + 5 Exercises right */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Topic Selector List */}
        <aside className="space-y-2 lg:col-span-4">
          {visibleTopics.map((topic, index) => {
            const doneCount = topic.exercises.filter((e) =>
              completedExerciseIds.includes(e.id)
            ).length;
            const isSelected = activeTopic?.id === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                onClick={() => setSelectedTopicId(topic.id)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'pitch-card-gold text-white'
                    : 'pitch-card text-slate-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[11px] text-[#E5C158]">
                    0{index + 1}. Vídeo {VIDEOS[topic.videoId].number}
                  </p>
                  <p className="mt-0.5 truncate font-display text-lg font-bold">
                    {topic.title}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-300 shrink-0">
                  {doneCount}/{topic.exercises.length}
                </span>
              </button>
            );
          })}
        </aside>

        {/* Active Topic Detail + 5 Interactive Exercises */}
        {activeTopic && (
          <section className="space-y-6 lg:col-span-8">
            {/* Explanation Card */}
            <div className="pitch-card-gold rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#E5C158]">
                    Vídeo {VIDEOS[activeTopic.videoId].number} ·{' '}
                    {VIDEOS[activeTopic.videoId].shortTitle}
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
                    {activeTopic.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => speakSpanish(activeTopic.exampleEs, 0.9)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/15 px-3.5 py-2 text-xs font-semibold text-[#FCE38A] hover:bg-[#D4AF37]/25 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>Escuchar ejemplo</span>
                </button>
              </div>

              {/* Original Interview Example */}
              <div className="rounded-xl border border-white/10 bg-[#070D1D] p-4">
                <p className="text-[11px] font-medium text-slate-400">
                  Ejemplo original de la entrevista
                </p>
                <p className="mt-1.5 text-lg font-semibold text-white">
                  «{activeTopic.exampleEs}»
                </p>
                {activeTopic.extraExamplesEs &&
                  activeTopic.extraExamplesEs.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/10 pt-2.5 text-xs text-slate-300">
                      {activeTopic.extraExamplesEs.map((ex) => (
                        <button
                          key={ex}
                          type="button"
                          onClick={() => speakSpanish(ex, 0.9)}
                          className="inline-flex items-center gap-1 hover:text-[#FCE38A] cursor-pointer"
                        >
                          <Volume2 className="h-3 w-3 text-[#E5C158]" />
                          <span>{ex}</span>
                        </button>
                      ))}
                    </div>
                  )}
              </div>

              {/* Armenian Explanation */}
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#E5C158]">
                  Explicación en armenio
                </p>
                <p className="font-armenian text-base leading-relaxed text-white">
                  {activeTopic.explanationArmenian}
                </p>
                <p className="font-armenian text-sm leading-relaxed text-slate-300">
                  {activeTopic.structureHintArmenian}
                </p>
              </div>
            </div>

            {/* 5 Interactive Exercises */}
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-xl font-bold text-white">
                  Práctica interactiva (5 ejercicios)
                </h3>
                <button
                  type="button"
                  onClick={handleResetTopicAnswers}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-[#FCE38A] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reintentar tema</span>
                </button>
              </div>

              {activeTopic.exercises.map((ex, idx) => {
                const chosen = answers[ex.id];
                const isAnswered = Boolean(chosen);
                const isCorrect = chosen === ex.correctAnswer;
                const alreadyCompleted = completedExerciseIds.includes(ex.id);

                return (
                  <div
                    key={ex.id}
                    className="pitch-card rounded-2xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-relaxed text-white sm:text-base">
                        <span className="font-mono-num mr-2 text-[#E5C158]">
                          0{idx + 1}.
                        </span>
                        {ex.prompt}
                      </p>
                      {alreadyCompleted && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Superado</span>
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {ex.options.map((opt) => {
                        const isPicked = chosen === opt;
                        const isRightOpt = opt === ex.correctAnswer;

                        let btnStyle =
                          'border-white/10 bg-[#0A1428] text-slate-200 hover:border-[#D4AF37]/50 hover:bg-[#101F3E]';
                        if (isAnswered) {
                          if (isRightOpt) {
                            btnStyle =
                              'border-emerald-400/60 bg-emerald-500/15 text-emerald-200';
                          } else if (isPicked && !isRightOpt) {
                            btnStyle =
                              'border-rose-400/60 bg-rose-500/15 text-rose-200';
                          } else {
                            btnStyle =
                              'border-white/5 bg-[#081020] text-slate-500';
                          }
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              handleSelectOption(ex.id, opt, ex.correctAnswer)
                            }
                            className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-left text-sm font-medium transition-colors cursor-pointer ${btnStyle}`}
                          >
                            <span>{opt}</span>
                            {isAnswered && isRightOpt && (
                              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                            )}
                            {isAnswered && isPicked && !isRightOpt && (
                              <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isAnswered && (
                      <div
                        className={`rounded-xl border px-4 py-3 text-xs ${
                          isCorrect
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                        }`}
                      >
                        <p className="font-semibold">
                          {isCorrect
                            ? 'Correcto'
                            : `Respuesta correcta: ${ex.correctAnswer}`}
                        </p>
                        <p className="font-armenian mt-1 text-sm text-slate-100">
                          {ex.explanationArmenian}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
