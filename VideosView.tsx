import {
  BookOpen,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Play,
  Subtitles,
} from 'lucide-react';
import {
  GRAMMAR_TOPICS,
  QUIZZES_BY_VIDEO,
  VOCABULARY_ITEMS,
} from './dataLearning';
import { VIDEOS } from './dataVideos';
import { getSubtitlesForVideo, getVideoCompletionPercent } from './storage';
import { NavSection, UserProgress, VideoId } from './types';

interface VideosViewProps {
  activeVideoId: VideoId;
  progress: UserProgress;
  onSelectVideo: (videoId: VideoId) => void;
  onOpenVideo: (videoId: VideoId, target: NavSection) => void;
}

export default function VideosView({
  activeVideoId,
  progress,
  onSelectVideo,
  onOpenVideo,
}: VideosViewProps) {
  const videoIds: VideoId[] = ['video1', 'video2'];

  return (
    <div className="space-y-8 pb-10">
      <header className="space-y-2">
        <p className="text-xs font-medium tracking-wide text-[#E5C158]">
          Selección de entrevistas · 2 vídeos disponibles
        </p>
        <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
          Vídeos de Cristiano Ronaldo
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
          Al cambiar de vídeo se cargan automáticamente sus subtítulos,
          vocabulario, gramática y cuestionario específicos.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {videoIds.map((vidId) => {
          const video = VIDEOS[vidId];
          const isSelected = activeVideoId === vidId;
          const pct = getVideoCompletionPercent(progress, vidId);
          const subs = getSubtitlesForVideo(progress, vidId);
          const watchedSubs = progress.watchedSubtitles[vidId]?.length ?? 0;
          const quizResult = progress.quizResults[vidId];
          const quizTotal = QUIZZES_BY_VIDEO[vidId].length;
          const vocabList = VOCABULARY_ITEMS.filter((v) => v.videoId === vidId);
          const vocabDone = vocabList.filter((v) =>
            progress.masteredVocabIds.includes(v.id)
          ).length;
          const grammarList = GRAMMAR_TOPICS.filter((g) => g.videoId === vidId);
          const grammarExTotal = grammarList.reduce(
            (sum, g) => sum + g.exercises.length,
            0
          );
          const grammarExDone = grammarList.reduce(
            (sum, g) =>
              sum +
              g.exercises.filter((e) =>
                progress.completedGrammarExerciseIds.includes(e.id)
              ).length,
            0
          );

          return (
            <article
              key={vidId}
              className={`flex flex-col overflow-hidden rounded-2xl transition-all duration-200 ${
                isSelected ? 'pitch-card-gold' : 'pitch-card hover:border-white/20'
              }`}
            >
              <div className="relative h-60 w-full overflow-hidden bg-[#0A1326]">
                <img
                  src={video.coverImage}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#081020] via-[#081020]/55 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#E5C158]">
                      <span>{video.level}</span>
                      <span aria-hidden="true" className="text-white/40">
                        ·
                      </span>
                      <span>Formato {video.aspect}</span>
                      {isSelected && (
                        <>
                          <span aria-hidden="true" className="text-white/40">
                            ·
                          </span>
                          <span className="font-semibold text-white">
                            Vídeo activo
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                      {video.title}
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-num text-2xl font-bold text-[#FCE38A]">
                      {pct}%
                    </p>
                    <p className="text-[11px] text-slate-300">completado</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between gap-6 p-6">
                <div className="space-y-5">
                  <p className="text-sm leading-relaxed text-slate-300">
                    {video.subtitle}
                  </p>

                  <div>
                    <p className="text-xs font-medium text-slate-400">
                      Contenidos principales
                    </p>
                    <p className="mt-1 text-sm text-slate-200">
                      {video.focusAreas.join(' · ')}
                    </p>
                  </div>

                  {/* Detailed stats */}
                  <div className="grid grid-cols-2 gap-4 border-y border-white/10 py-4 sm:grid-cols-4">
                    <div>
                      <p className="text-xs text-slate-400">Subtítulos</p>
                      <p className="mt-1 font-mono-num text-base font-semibold text-white">
                        {watchedSubs}/{subs.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Quiz</p>
                      <p className="mt-1 font-mono-num text-base font-semibold text-[#E5C158]">
                        {quizResult
                          ? `${quizResult.bestScore}/${quizTotal}`
                          : `0/${quizTotal}`}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Vocabulario</p>
                      <p className="mt-1 font-mono-num text-base font-semibold text-white">
                        {vocabDone}/{vocabList.length}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">Gramática</p>
                      <p className="mt-1 font-mono-num text-base font-semibold text-white">
                        {grammarExDone}/{grammarExTotal}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action controls */}
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenVideo(vidId, 'subtitulos')}
                      className="gold-shimmer-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                      <span>Abrir reproductor y subtítulos</span>
                    </button>
                    {!isSelected && (
                      <button
                        type="button"
                        onClick={() => onSelectVideo(vidId)}
                        className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#D4AF37]/50 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Seleccionar
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenVideo(vidId, 'quiz')}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                      >
                        <HelpCircle className="h-3.5 w-3.5" />
                        <span>Quiz</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenVideo(vidId, 'vocabulario')}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>Vocabulario</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenVideo(vidId, 'gramatica')}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                      >
                        <GraduationCap className="h-3.5 w-3.5" />
                        <span>Gramática</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenVideo(vidId, 'subtitulos')}
                        className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                      >
                        <Subtitles className="h-3.5 w-3.5" />
                        <span>Subtítulos</span>
                      </button>
                    </div>

                    <a
                      href={video.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-white whitespace-nowrap"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
