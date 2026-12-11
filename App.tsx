import {
  BarChart3,
  BookOpen,
  Film,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Home,
  Menu,
  Mic,
  Subtitles,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useState } from 'react';
import GamesView from './GamesView';
import GrammarView from './GrammarView';
import HomeView from './HomeView';
import ProgressView from './ProgressView';
import QuizView from './QuizView';
import SpeakingView from './SpeakingView';
import VideoPlayerView from './VideoPlayerView';
import VideosView from './VideosView';
import VocabView from './VocabView';
import { ACHIEVEMENTS } from './dataLearning';
import { VIDEOS } from './dataVideos';
import {
  clearProgress,
  evaluateAchievements,
  getOverallCompletionPercent,
  getSubtitlesForVideo,
  loadProgress,
  saveProgress,
} from './storage';
import {
  AchievementId,
  MiniGameMode,
  NavSection,
  SubtitleLine,
  UserProgress,
  VideoId,
} from './types';

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'videos', label: 'Vídeos', icon: Film },
  { id: 'subtitulos', label: 'Subtítulos', icon: Subtitles },
  { id: 'vocabulario', label: 'Vocabulario', icon: BookOpen },
  { id: 'gramatica', label: 'Gramática', icon: GraduationCap },
  { id: 'quiz', label: 'Quiz', icon: HelpCircle },
  { id: 'practica', label: 'Práctica oral', icon: Mic },
  { id: 'minijuegos', label: 'Minijuegos', icon: Gamepad2 },
  { id: 'progreso', label: 'Mi progreso', icon: BarChart3 },
];

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('inicio');
  const [activeVideoId, setActiveVideoId] = useState<VideoId>('video1');
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unlockedToastId, setUnlockedToastId] = useState<AchievementId | null>(
    null
  );

  // Persist progress whenever it changes
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Helper that updates progress and evaluates Football Achievements
  const commitProgress = useCallback(
    (updater: (prev: UserProgress) => UserProgress) => {
      setProgress((prev) => {
        const updated = updater(prev);
        const { achievements, newlyUnlocked } = evaluateAchievements(updated);
        if (newlyUnlocked.length > 0) {
          setUnlockedToastId(newlyUnlocked[0]);
          window.setTimeout(() => {
            setUnlockedToastId((current) =>
              current === newlyUnlocked[0] ? null : current
            );
          }, 4500);
        }
        return {
          ...updated,
          unlockedAchievements: achievements,
        };
      });
    },
    []
  );

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenVideo = (videoId: VideoId, target: NavSection = 'subtitulos') => {
    setActiveVideoId(videoId);
    handleNavigate(target);
  };

  const handleMarkSubtitleWatched = useCallback(
    (videoId: VideoId, subtitleId: string) => {
      commitProgress((prev) => {
        const list = prev.watchedSubtitles[videoId] ?? [];
        if (list.includes(subtitleId)) return prev;
        return {
          ...prev,
          watchedSubtitles: {
            ...prev.watchedSubtitles,
            [videoId]: [...list, subtitleId],
          },
        };
      });
    },
    [commitProgress]
  );

  const handleSaveSubtitles = useCallback(
    (videoId: VideoId, lines: SubtitleLine[]) => {
      commitProgress((prev) => ({
        ...prev,
        customSubtitles: {
          ...prev.customSubtitles,
          [videoId]: lines,
        },
      }));
    },
    [commitProgress]
  );

  const handleResetSubtitles = useCallback(
    (videoId: VideoId) => {
      commitProgress((prev) => {
        const nextCustom = { ...prev.customSubtitles };
        delete nextCustom[videoId];
        return {
          ...prev,
          customSubtitles: nextCustom,
        };
      });
    },
    [commitProgress]
  );

  const handleToggleSaveVocab = useCallback(
    (id: string) => {
      commitProgress((prev) => {
        const exists = prev.savedVocabIds.includes(id);
        return {
          ...prev,
          savedVocabIds: exists
            ? prev.savedVocabIds.filter((x) => x !== id)
            : [...prev.savedVocabIds, id],
        };
      });
    },
    [commitProgress]
  );

  const handleToggleMasteredVocab = useCallback(
    (id: string) => {
      commitProgress((prev) => {
        const exists = prev.masteredVocabIds.includes(id);
        return {
          ...prev,
          masteredVocabIds: exists
            ? prev.masteredVocabIds.filter((x) => x !== id)
            : [...prev.masteredVocabIds, id],
        };
      });
    },
    [commitProgress]
  );

  const handleCompleteGrammarExercise = useCallback(
    (exerciseId: string) => {
      commitProgress((prev) => {
        if (prev.completedGrammarExerciseIds.includes(exerciseId)) return prev;
        return {
          ...prev,
          completedGrammarExerciseIds: [
            ...prev.completedGrammarExerciseIds,
            exerciseId,
          ],
        };
      });
    },
    [commitProgress]
  );

  const handleFinishQuiz = useCallback(
    (videoId: VideoId, score: number, total: number) => {
      commitProgress((prev) => {
        const existing = prev.quizResults[videoId];
        return {
          ...prev,
          quizResults: {
            ...prev.quizResults,
            [videoId]: {
              bestScore: Math.max(existing?.bestScore ?? 0, score),
              totalQuestions: total,
              attempts: (existing?.attempts ?? 0) + 1,
              lastPlayedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const handleSaveSpeakingAnswer = useCallback(
    (questionId: string, text: string, mode: 'voz' | 'texto') => {
      commitProgress((prev) => ({
        ...prev,
        speakingAnswers: {
          ...prev.speakingAnswers,
          [questionId]: {
            text,
            mode,
            updatedAt: new Date().toISOString(),
          },
        },
      }));
    },
    [commitProgress]
  );

  const handleRecordGameFinish = useCallback(
    (mode: MiniGameMode, pointsEarned: number, bestStreakInRun: number) => {
      commitProgress((prev) => {
        const modesPlayed = prev.gameStats.modesPlayed.includes(mode)
          ? prev.gameStats.modesPlayed
          : [...prev.gameStats.modesPlayed, mode];
        return {
          ...prev,
          gameStats: {
            totalPoints: prev.gameStats.totalPoints + pointsEarned,
            bestStreak: Math.max(prev.gameStats.bestStreak, bestStreakInRun),
            gamesPlayed: prev.gameStats.gamesPlayed + 1,
            modesPlayed,
            bestScoreByMode: {
              ...prev.gameStats.bestScoreByMode,
              [mode]: Math.max(
                prev.gameStats.bestScoreByMode[mode] ?? 0,
                pointsEarned
              ),
            },
          },
        };
      });
    },
    [commitProgress]
  );

  const handleResetAllProgress = useCallback(() => {
    setProgress(clearProgress());
  }, []);

  const overallPct = getOverallCompletionPercent(progress);
  const toastAchievement = unlockedToastId
    ? ACHIEVEMENTS.find((a) => a.id === unlockedToastId)
    : null;

  return (
    <div className="min-h-screen bg-[#060911] text-[#F8FAFC]">
      {/* Mobile & Tablet Compact Header (<= 56px height) */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-white/10 bg-[#060911]/95 px-4 backdrop-blur-md lg:hidden">
        <button
          type="button"
          onClick={() => handleNavigate('inicio')}
          className="font-display text-xl font-extrabold tracking-wide text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          CR7 <span className="text-[#E5C158]">ESPAÑOL</span>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono-num text-xs font-semibold text-[#E5C158]">
            {overallPct}%
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menú de navegación"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-72 flex-col justify-between border-r border-white/10 bg-[#080F20] p-5"
            >
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="font-display text-2xl font-extrabold text-white">
                    CR7 <span className="text-[#E5C158]">ESPAÑOL</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[#D4AF37] text-[#060911]'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#0B152C] p-3.5 text-xs">
                <p className="text-slate-400">Vídeo activo</p>
                <p className="mt-0.5 truncate font-semibold text-white">
                  Vídeo {VIDEOS[activeVideoId].number}:{' '}
                  {VIDEOS[activeVideoId].shortTitle}
                </p>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop App Shell: Sidebar + Main Content */}
      <div className="mx-auto flex min-h-screen max-w-[1560px]">
        <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-white/10 bg-[#070D1C]/90 px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
          <div className="space-y-7 overflow-y-auto custom-scroll pr-1">
            {/* Brand Wordmark */}
            <button
              type="button"
              onClick={() => handleNavigate('inicio')}
              className="block px-2 text-left cursor-pointer"
            >
              <span className="font-display text-2xl font-extrabold tracking-wide text-white whitespace-nowrap">
                CR7 <span className="gold-gradient-text">ESPAÑOL</span>
              </span>
            </button>

            {/* Primary 9-Section Navigation */}
            <nav aria-label="Navegación principal" className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37] text-[#060911]'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Active Video Switcher & Mastery Footer inside Sidebar */}
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-medium text-slate-400">
                Vídeo activo
              </p>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#0A1326] p-1">
                {(['video1', 'video2'] as VideoId[]).map((vidId) => (
                  <button
                    key={vidId}
                    type="button"
                    onClick={() => setActiveVideoId(vidId)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      activeVideoId === vidId
                        ? 'bg-[#172B54] text-[#FCE38A]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Vídeo {VIDEOS[vidId].number}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleNavigate('progreso')}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#0A1326] px-3.5 py-2.5 text-xs transition-colors hover:border-[#D4AF37]/40 cursor-pointer"
            >
              <span className="text-slate-300">Progreso</span>
              <span className="font-mono-num font-bold text-[#E5C158]">
                {overallPct}%
              </span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSection}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeSection === 'inicio' && (
                <HomeView
                  progress={progress}
                  onOpenVideo={handleOpenVideo}
                  onNavigate={handleNavigate}
                />
              )}

              {activeSection === 'videos' && (
                <VideosView
                  activeVideoId={activeVideoId}
                  progress={progress}
                  onSelectVideo={setActiveVideoId}
                  onOpenVideo={handleOpenVideo}
                />
              )}

              {activeSection === 'subtitulos' && (
                <VideoPlayerView
                  activeVideoId={activeVideoId}
                  subtitles={getSubtitlesForVideo(progress, activeVideoId)}
                  hasCustomSubtitles={Boolean(
                    progress.customSubtitles[activeVideoId]?.length
                  )}
                  watchedIds={progress.watchedSubtitles[activeVideoId] ?? []}
                  onSelectVideo={setActiveVideoId}
                  onMarkSubtitleWatched={handleMarkSubtitleWatched}
                  onSaveSubtitles={handleSaveSubtitles}
                  onResetSubtitles={handleResetSubtitles}
                />
              )}

              {activeSection === 'vocabulario' && (
                <VocabView
                  activeVideoId={activeVideoId}
                  savedVocabIds={progress.savedVocabIds}
                  masteredVocabIds={progress.masteredVocabIds}
                  onToggleSaveVocab={handleToggleSaveVocab}
                  onToggleMasteredVocab={handleToggleMasteredVocab}
                />
              )}

              {activeSection === 'gramatica' && (
                <GrammarView
                  activeVideoId={activeVideoId}
                  completedExerciseIds={progress.completedGrammarExerciseIds}
                  onCompleteGrammarExercise={handleCompleteGrammarExercise}
                />
              )}

              {activeSection === 'quiz' && (
                <QuizView
                  activeVideoId={activeVideoId}
                  quizResults={progress.quizResults}
                  onSelectVideo={setActiveVideoId}
                  onFinishQuiz={handleFinishQuiz}
                />
              )}

              {activeSection === 'practica' && (
                <SpeakingView
                  speakingAnswers={progress.speakingAnswers}
                  onSaveAnswer={handleSaveSpeakingAnswer}
                />
              )}

              {activeSection === 'minijuegos' && (
                <GamesView
                  activeVideoId={activeVideoId}
                  gameStats={progress.gameStats}
                  onRecordGameFinish={handleRecordGameFinish}
                />
              )}

              {activeSection === 'progreso' && (
                <ProgressView
                  progress={progress}
                  onNavigate={handleNavigate}
                  onResetAllProgress={handleResetAllProgress}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Achievement Unlocked Notification Toast */}
      <AnimatePresence>
        {toastAchievement && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3.5 rounded-2xl border border-[#D4AF37]/60 bg-[#0A152C]/95 px-5 py-4 shadow-2xl backdrop-blur-md"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/20 text-[#FCE38A] shrink-0">
              <Trophy className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#E5C158]">
                ¡Logro desbloqueado!
              </p>
              <p className="font-display text-xl font-bold text-white">
                {toastAchievement.title}
              </p>
              <p className="font-armenian text-xs text-slate-300">
                {toastAchievement.descriptionAm}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
