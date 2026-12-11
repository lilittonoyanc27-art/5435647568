import {
  ArrowRight,
  BookOpen,
  Gamepad2,
  GraduationCap,
  Mic,
  Play,
  Trophy,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ACHIEVEMENTS,
  GRAMMAR_TOPICS,
  QUIZZES_BY_VIDEO,
  SPEAKING_QUESTIONS,
  VOCABULARY_ITEMS,
} from './dataLearning';
import { HERO_STADIUM_IMAGE, VIDEOS } from './dataVideos';
import {
  getOverallCompletionPercent,
  getSubtitlesForVideo,
  getVideoCompletionPercent,
} from './storage';
import { NavSection, UserProgress, VideoId } from './types';

interface HomeViewProps {
  progress: UserProgress;
  onOpenVideo: (videoId: VideoId, target?: NavSection) => void;
  onNavigate: (section: NavSection) => void;
}

export default function HomeView({
  progress,
  onOpenVideo,
  onNavigate,
}: HomeViewProps) {
  const overallPct = getOverallCompletionPercent(progress);
  const totalGrammarExercises = GRAMMAR_TOPICS.reduce(
    (sum, t) => sum + t.exercises.length,
    0
  );
  const videoList: VideoId[] = ['video1', 'video2'];

  const currentRank =
    [...ACHIEVEMENTS]
      .reverse()
      .find((a) => progress.unlockedAchievements.includes(a.id))?.title ??
    'Sin debutar';

  return (
    <div className="space-y-10 pb-10">
      {/* Stadium Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0A1326]">
        <div className="absolute inset-0">
          <img
            src={HERO_STADIUM_IMAGE}
            alt="Estadio de fútbol iluminado de noche"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060911] via-[#060911]/85 to-[#0B1733]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060911] via-transparent to-transparent" />
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:flex-row lg:items-end lg:py-14">
          <div className="max-w-2xl space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-[#E5C158]">
              <span>Academia Interactiva de Español</span>
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <span className="font-armenian text-slate-300">
                Իսպաներեն հայերեն բացատրություններով
              </span>
            </div>

            <h1 className="font-display text-balance text-4xl font-extrabold leading-[1.02] tracking-tight text-white sm:text-5xl lg:text-6xl">
              APRENDE ESPAÑOL CON{' '}
              <span className="gold-gradient-text">CRISTIANO RONALDO</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-200 sm:text-lg">
              Escucha, comprende y habla como un campeón.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onOpenVideo('video1', 'subtitulos')}
                className="gold-shimmer-btn inline-flex items-center gap-2.5 rounded-xl px-6 py-3 text-sm font-bold tracking-wide transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>Empezar con Vídeo 1</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('minijuegos')}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-[#D4AF37]/50 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Gamepad2 className="h-4 w-4 text-[#E5C158]" />
                <span>Ir a Minijuegos</span>
              </button>
            </div>
          </div>

          {/* Matchday Mastery Summary */}
          <div className="w-full max-w-xs shrink-0 rounded-xl border border-[#D4AF37]/30 bg-[#070D1C]/85 p-5 backdrop-blur-md">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Progreso global</span>
              <span className="font-mono-num text-[#E5C158]">{overallPct}%</span>
            </div>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C89E28] to-[#F5D573] transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-xs">
              <div>
                <p className="text-slate-400">Rango actual</p>
                <p className="mt-0.5 font-display text-lg font-bold text-white">
                  {currentRank}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Puntos totales</p>
                <p className="mt-0.5 font-mono-num text-lg font-semibold text-[#E5C158]">
                  {progress.gameStats.totalPoints}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Featured Video Cards */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Entrevistas interactivas
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Selecciona un vídeo para practicar con subtítulos sincronizados,
              traducciones al armenio y cuestionarios.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('videos')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#E5C158] transition-colors hover:text-[#FCE38A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Ver detalles de vídeos</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {videoList.map((vidId, idx) => {
            const video = VIDEOS[vidId];
            const pct = getVideoCompletionPercent(progress, vidId);
            const subsCount = getSubtitlesForVideo(progress, vidId).length;
            const watchedCount = progress.watchedSubtitles[vidId]?.length ?? 0;
            const quizRes = progress.quizResults[vidId];
            const quizTotal = QUIZZES_BY_VIDEO[vidId].length;
            const videoVocab = VOCABULARY_ITEMS.filter((v) => v.videoId === vidId);
            const masteredVocab = videoVocab.filter((v) =>
              progress.masteredVocabIds.includes(v.id)
            ).length;

            return (
              <motion.article
                key={vidId}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.08 }}
                className="pitch-card group flex flex-col overflow-hidden rounded-2xl transition-colors duration-200 hover:border-[#D4AF37]/45"
              >
                <div className="relative h-56 w-full overflow-hidden bg-[#0A1428]">
                  <img
                    src={video.coverImage}
                    alt={video.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081020] via-[#081020]/50 to-transparent" />
                  <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium text-[#E5C158]">
                        {video.level} · Formato {video.aspect}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-white">
                        {video.title}
                      </h3>
                    </div>
                    <span className="font-mono-num text-2xl font-semibold text-[#FCE38A] shrink-0">
                      {pct}%
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-5 p-6">
                  <div className="space-y-4">
                    <p className="text-sm leading-relaxed text-slate-300">
                      {video.subtitle}
                    </p>

                    {/* Completion Bar */}
                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                        <span>Progreso del vídeo</span>
                        <span className="font-mono-num text-slate-200">
                          {pct}% completado
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#C89E28] to-[#F3CE63] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    {/* Task Results Row */}
                    <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-xs">
                      <div>
                        <p className="text-slate-400">Subtítulos</p>
                        <p className="mt-1 font-mono-num text-sm font-semibold text-white">
                          {watchedCount}/{subsCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Resultado Quiz</p>
                        <p className="mt-1 font-mono-num text-sm font-semibold text-[#E5C158]">
                          {quizRes
                            ? `${quizRes.bestScore}/${quizTotal}`
                            : `0/${quizTotal}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-400">Vocabulario</p>
                        <p className="mt-1 font-mono-num text-sm font-semibold text-white">
                          {masteredVocab}/{videoVocab.length}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenVideo(vidId, 'subtitulos')}
                      className="gold-shimmer-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Ver y practicar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenVideo(vidId, 'quiz')}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#D4AF37]/50 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Hacer Quiz</span>
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* Training Modules Grid */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-white">
          Centro de entrenamiento
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('vocabulario')}
            className="pitch-card group flex flex-col justify-between gap-4 rounded-xl p-5 text-left transition-colors hover:border-[#D4AF37]/45 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <BookOpen className="h-5 w-5 text-[#E5C158]" />
              <span className="font-mono-num text-xs text-slate-400">
                {progress.masteredVocabIds.length}/{VOCABULARY_ITEMS.length}
              </span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white group-hover:text-[#FCE38A]">
                Vocabulario
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                22 expresiones reales con audio en español y traducción al armenio.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('gramatica')}
            className="pitch-card group flex flex-col justify-between gap-4 rounded-xl p-5 text-left transition-colors hover:border-[#D4AF37]/45 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <GraduationCap className="h-5 w-5 text-[#E5C158]" />
              <span className="font-mono-num text-xs text-slate-400">
                {progress.completedGrammarExerciseIds.length}/
                {totalGrammarExercises}
              </span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white group-hover:text-[#FCE38A]">
                Gramática en contexto
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                8 temas clave de las entrevistas con 40 ejercicios interactivos.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('practica')}
            className="pitch-card group flex flex-col justify-between gap-4 rounded-xl p-5 text-left transition-colors hover:border-[#D4AF37]/45 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <Mic className="h-5 w-5 text-[#E5C158]" />
              <span className="font-mono-num text-xs text-slate-400">
                {Object.keys(progress.speakingAnswers).length}/
                {SPEAKING_QUESTIONS.length}
              </span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white group-hover:text-[#FCE38A]">
                Habla como un campeón
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                15 preguntas con reconocimiento de voz en español y modo escrito.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('progreso')}
            className="pitch-card group flex flex-col justify-between gap-4 rounded-xl p-5 text-left transition-colors hover:border-[#D4AF37]/45 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <Trophy className="h-5 w-5 text-[#E5C158]" />
              <span className="font-mono-num text-xs text-slate-400">
                {progress.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-white group-hover:text-[#FCE38A]">
                Logros y progreso
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Desbloquea de Debutante hasta Leyenda con tu rendimiento diario.
              </p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
