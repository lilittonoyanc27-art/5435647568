import {
  GRAMMAR_TOPICS,
  QUIZZES_BY_VIDEO,
  SPEAKING_QUESTIONS,
  VOCABULARY_ITEMS,
} from './dataLearning';
import { DEFAULT_SUBTITLES_BY_VIDEO } from './dataVideos';
import { AchievementId, SubtitleLine, UserProgress, VideoId } from './types';

const STORAGE_KEY = 'cr7_espanol_academy_v1';

export const INITIAL_PROGRESS: UserProgress = {
  watchedSubtitles: {
    video1: [],
    video2: [],
  },
  customSubtitles: {},
  savedVocabIds: [],
  masteredVocabIds: [],
  quizResults: {},
  completedGrammarExerciseIds: [],
  speakingAnswers: {},
  gameStats: {
    totalPoints: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    modesPlayed: [],
    bestScoreByMode: {},
  },
  unlockedAchievements: [],
};

export function loadProgress(): UserProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      ...INITIAL_PROGRESS,
      ...parsed,
      watchedSubtitles: {
        video1: parsed.watchedSubtitles?.video1 ?? [],
        video2: parsed.watchedSubtitles?.video2 ?? [],
      },
      customSubtitles: parsed.customSubtitles ?? {},
      savedVocabIds: parsed.savedVocabIds ?? [],
      masteredVocabIds: parsed.masteredVocabIds ?? [],
      quizResults: parsed.quizResults ?? {},
      completedGrammarExerciseIds: parsed.completedGrammarExerciseIds ?? [],
      speakingAnswers: parsed.speakingAnswers ?? {},
      gameStats: {
        ...INITIAL_PROGRESS.gameStats,
        ...(parsed.gameStats ?? {}),
      },
      unlockedAchievements: parsed.unlockedAchievements ?? [],
    };
  } catch {
    return INITIAL_PROGRESS;
  }
}

export function saveProgress(progress: UserProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearProgress(): UserProgress {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return INITIAL_PROGRESS;
}

export function getSubtitlesForVideo(
  progress: UserProgress,
  videoId: VideoId
): SubtitleLine[] {
  const custom = progress.customSubtitles[videoId];
  if (custom && custom.length > 0) {
    return custom;
  }
  return DEFAULT_SUBTITLES_BY_VIDEO[videoId];
}

export function getVideoCompletionPercent(
  progress: UserProgress,
  videoId: VideoId
): number {
  const subs = getSubtitlesForVideo(progress, videoId);
  const watchedCount = progress.watchedSubtitles[videoId]?.length ?? 0;
  const subRatio = subs.length > 0 ? Math.min(1, watchedCount / subs.length) : 0;

  const quizTotal = QUIZZES_BY_VIDEO[videoId].length;
  const quizBest = progress.quizResults[videoId]?.bestScore ?? 0;
  const quizRatio = quizTotal > 0 ? Math.min(1, quizBest / quizTotal) : 0;

  const videoVocab = VOCABULARY_ITEMS.filter((v) => v.videoId === videoId);
  const masteredVocab = videoVocab.filter((v) =>
    progress.masteredVocabIds.includes(v.id)
  ).length;
  const vocabRatio =
    videoVocab.length > 0 ? Math.min(1, masteredVocab / videoVocab.length) : 0;

  const videoGrammarExIds = GRAMMAR_TOPICS.filter((g) => g.videoId === videoId).flatMap(
    (g) => g.exercises.map((e) => e.id)
  );
  const doneGrammar = videoGrammarExIds.filter((id) =>
    progress.completedGrammarExerciseIds.includes(id)
  ).length;
  const grammarRatio =
    videoGrammarExIds.length > 0
      ? Math.min(1, doneGrammar / videoGrammarExIds.length)
      : 0;

  const weighted =
    subRatio * 30 + quizRatio * 30 + vocabRatio * 20 + grammarRatio * 20;
  return Math.round(weighted);
}

export function getOverallCompletionPercent(progress: UserProgress): number {
  const v1 = getVideoCompletionPercent(progress, 'video1');
  const v2 = getVideoCompletionPercent(progress, 'video2');
  const speakingCount = Object.keys(progress.speakingAnswers).length;
  const speakingPct = Math.min(
    100,
    Math.round((speakingCount / SPEAKING_QUESTIONS.length) * 100)
  );
  return Math.round(v1 * 0.4 + v2 * 0.4 + speakingPct * 0.2);
}

export function evaluateAchievements(progress: UserProgress): {
  achievements: AchievementId[];
  newlyUnlocked: AchievementId[];
} {
  const unlocked = new Set<AchievementId>(progress.unlockedAchievements);

  const anyActivity =
    progress.watchedSubtitles.video1.length > 0 ||
    progress.watchedSubtitles.video2.length > 0 ||
    progress.masteredVocabIds.length > 0 ||
    progress.completedGrammarExerciseIds.length > 0 ||
    Object.keys(progress.quizResults).length > 0 ||
    Object.keys(progress.speakingAnswers).length > 0 ||
    progress.gameStats.gamesPlayed > 0;

  if (anyActivity) {
    unlocked.add('debutante');
  }

  const q1 = progress.quizResults.video1?.bestScore ?? 0;
  const q2 = progress.quizResults.video2?.bestScore ?? 0;
  if (q1 >= 5 || q2 >= 5) {
    unlocked.add('titular');
  }

  if (
    progress.masteredVocabIds.length >= 10 ||
    progress.completedGrammarExerciseIds.length >= 10
  ) {
    unlocked.add('capitan');
  }

  if (progress.gameStats.bestStreak >= 5 && progress.gameStats.totalPoints >= 300) {
    unlocked.add('goleador');
  }

  if (q1 >= 6 && q2 >= 6 && Object.keys(progress.speakingAnswers).length >= 5) {
    unlocked.add('balon_de_oro');
  }

  const overall = getOverallCompletionPercent(progress);
  if (overall >= 80 && progress.gameStats.totalPoints >= 800) {
    unlocked.add('leyenda');
  }

  const nextList = Array.from(unlocked);
  const newlyUnlocked = nextList.filter(
    (id) => !progress.unlockedAchievements.includes(id)
  );
  return { achievements: nextList, newlyUnlocked };
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function parseTimeInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.max(0, Number(trimmed));
  }
  const match = trimmed.match(/^(\d{1,2}):(\d{1,2})(?:\.(\d+))?$/);
  if (!match) return null;
  const mins = Number(match[1]);
  const secs = Number(match[2]);
  if (secs >= 60) return null;
  return mins * 60 + secs;
}

export function speakSpanish(text: string, rate = 0.95): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-ES';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const spanishVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('es-es')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (spanishVoice) {
      utterance.voice = spanishVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful no-op if speech synthesis is unavailable
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function normalizeSpanishCompare(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
