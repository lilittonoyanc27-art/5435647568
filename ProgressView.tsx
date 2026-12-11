import {
  Award,
  Bookmark,
  CheckCircle2,
  Lock,
  RotateCcw,
  Trophy,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import {
  ACHIEVEMENTS,
  GRAMMAR_TOPICS,
  QUIZZES_BY_VIDEO,
  SPEAKING_QUESTIONS,
  VOCABULARY_ITEMS,
} from './dataLearning';
import { VIDEOS } from './dataVideos';
import {
  getOverallCompletionPercent,
  getSubtitlesForVideo,
  getVideoCompletionPercent,
  speakSpanish,
} from './storage';
import { NavSection, UserProgress, VideoId } from './types';

interface ProgressViewProps {
  progress: UserProgress;
  onNavigate: (section: NavSection) => void;
  onResetAllProgress: () => void;
}

export default function ProgressView({
  progress,
  onNavigate,
  onResetAllProgress,
}: ProgressViewProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const overallPct = getOverallCompletionPercent(progress);
  const totalGrammar = GRAMMAR_TOPICS.reduce(
    (sum, t) => sum + t.exercises.length,
    0
  );
  const savedVocab = VOCABULARY_ITEMS.filter((v) =>
    progress.savedVocabIds.includes(v.id)
  );

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            Estadísticas personales · Guardado automáticamente en tu navegador
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Mi progreso
          </h1>
        </div>

        {/* Safe two-step reset control (no window.confirm) */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-400/50 hover:text-rose-200 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reiniciar progreso</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs">
              <span className="text-rose-200">¿Seguro?</span>
              <button
                type="button"
                onClick={() => {
                  onResetAllProgress();
                  setConfirmReset(false);
                }}
                className="rounded-md bg-rose-600 px-2.5 py-1 font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-md bg-white/10 px-2.5 py-1 text-slate-200 hover:bg-white/20 cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="pitch-card-gold rounded-2xl p-5">
          <p className="text-xs text-slate-400">Dominio global</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-[#FCE38A]">
            {overallPct}%
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#D4AF37]"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        <div className="pitch-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Puntos en Minijuegos</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
            {progress.gameStats.totalPoints}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Mejor racha:{' '}
            <span className="font-mono-num text-[#E5C158]">
              {progress.gameStats.bestStreak}x
            </span>
          </p>
        </div>

        <div className="pitch-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Gramática y Vocabulario</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
            {progress.completedGrammarExerciseIds.length}/{totalGrammar}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Vocabulario dominado:{' '}
            <span className="font-mono-num text-white">
              {progress.masteredVocabIds.length}/{VOCABULARY_ITEMS.length}
            </span>
          </p>
        </div>

        <div className="pitch-card rounded-2xl p-5">
          <p className="text-xs text-slate-400">Práctica oral</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
            {Object.keys(progress.speakingAnswers).length}/
            {SPEAKING_QUESTIONS.length}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Logros:{' '}
            <span className="font-mono-num text-[#E5C158]">
              {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </p>
        </div>
      </div>

      {/* Per-Video Breakdown */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-white">
          Progreso por vídeo
        </h2>
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {(['video1', 'video2'] as VideoId[]).map((vidId) => {
            const video = VIDEOS[vidId];
            const pct = getVideoCompletionPercent(progress, vidId);
            const subs = getSubtitlesForVideo(progress, vidId);
            const watched = progress.watchedSubtitles[vidId]?.length ?? 0;
            const quizRes = progress.quizResults[vidId];
            const quizTotal = QUIZZES_BY_VIDEO[vidId].length;
            return (
              <div key={vidId} className="pitch-card rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#E5C158]">{video.level}</p>
                    <h3 className="mt-0.5 font-display text-xl font-bold text-white">
                      {video.title}
                    </h3>
                  </div>
                  <span className="font-mono-num text-2xl font-bold text-[#FCE38A]">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#C89E28] to-[#F3CE63]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                  <span>
                    Subtítulos:{' '}
                    <strong className="font-mono-num text-white">
                      {watched}/{subs.length}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span>
                    Mejor Quiz:{' '}
                    <strong className="font-mono-num text-[#E5C158]">
                      {quizRes
                        ? `${quizRes.bestScore}/${quizTotal}`
                        : `0/${quizTotal}`}
                    </strong>
                  </span>
                  <span aria-hidden="true" className="text-white/25">
                    ·
                  </span>
                  <span>
                    Intentos Quiz:{' '}
                    <strong className="font-mono-num text-white">
                      {quizRes?.attempts ?? 0}
                    </strong>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Football Achievements */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Logros futbolísticos
            </h2>
            <p className="text-xs text-slate-400">
              Desbloquea cada categoría completando vídeos, cuestionarios,
              práctica oral y minijuegos.
            </p>
          </div>
          <span className="font-mono-num text-sm font-semibold text-[#E5C158]">
            {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = progress.unlockedAchievements.includes(ach.id);
            return (
              <article
                key={ach.id}
                className={`rounded-2xl p-5 transition-colors ${
                  unlocked
                    ? 'pitch-card-gold'
                    : 'pitch-card opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        unlocked
                          ? 'bg-[#D4AF37]/20 text-[#FCE38A]'
                          : 'bg-white/5 text-slate-500'
                      }`}
                    >
                      {unlocked ? (
                        <Trophy className="h-5 w-5" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">
                        {ach.title}
                      </h3>
                      <p
                        className={`text-[11px] font-semibold ${
                          unlocked ? 'text-emerald-300' : 'text-slate-400'
                        }`}
                      >
                        {unlocked ? 'Desbloqueado' : 'Bloqueado'} ·{' '}
                        {ach.requirementLabelEs}
                      </p>
                    </div>
                  </div>
                  {unlocked && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-200">
                  {ach.descriptionEs}
                </p>
                <p className="font-armenian mt-1.5 text-xs leading-relaxed text-slate-400">
                  {ach.descriptionAm}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Saved Vocabulary Quick Review */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bookmark className="h-5 w-5 text-[#E5C158]" />
            <h2 className="font-display text-2xl font-bold text-white">
              Expresiones guardadas para repasar ({savedVocab.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('vocabulario')}
            className="text-xs font-semibold text-[#E5C158] hover:text-[#FCE38A] cursor-pointer"
          >
            Abrir vocabulario
          </button>
        </div>

        {savedVocab.length === 0 ? (
          <div className="pitch-card rounded-2xl p-6 text-sm text-slate-400">
            Todavía no has guardado palabras. Ve a Vocabulario y marca tus
            expresiones favoritas para repasarlas aquí.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedVocab.map((item) => (
              <div
                key={item.id}
                className="pitch-card flex items-start justify-between gap-3 rounded-xl p-4"
              >
                <div>
                  <p className="font-semibold text-white">{item.spanish}</p>
                  <p className="font-armenian mt-1 text-xs text-[#FCE38A]">
                    {item.armenian}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speakSpanish(item.spanish, 0.9)}
                  title="Escuchar"
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quiet Footer Note */}
      <div className="flex items-center gap-2 border-t border-white/10 pt-5 text-xs text-slate-500">
        <Award className="h-4 w-4 text-[#D4AF37]/70" />
        <span>
          Aprende español con Cristiano Ronaldo · Progreso almacenado localmente
          en este dispositivo.
        </span>
      </div>
    </div>
  );
}
