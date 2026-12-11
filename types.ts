export type VideoId = 'video1' | 'video2';

export type NavSection =
  | 'inicio'
  | 'videos'
  | 'subtitulos'
  | 'vocabulario'
  | 'gramatica'
  | 'quiz'
  | 'practica'
  | 'minijuegos'
  | 'progreso';

export interface SubtitleLine {
  id: string;
  startTime: number;
  endTime: number;
  spanish: string;
  armenian: string;
  isDoubtfulASR?: boolean;
  asrNoteArmenian?: string;
}

export interface VideoMeta {
  id: VideoId;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  youtubeId: string;
  youtubeUrl: string;
  aspect: '16:9' | '9:16';
  defaultDuration: number;
  coverImage: string;
  level: string;
  focusAreas: string[];
}

export interface VocabItem {
  id: string;
  videoId: VideoId;
  spanish: string;
  armenian: string;
  exampleEs: string;
  exampleAm: string;
  category: string;
}

export interface QuizQuestion {
  id: string;
  videoId: VideoId;
  question: string;
  options: string[];
  correctAnswer: string;
  explanationArmenian: string;
}

export interface GrammarExercise {
  id: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanationArmenian: string;
}

export interface GrammarTopic {
  id: string;
  videoId: VideoId;
  title: string;
  exampleEs: string;
  extraExamplesEs?: string[];
  explanationArmenian: string;
  structureHintArmenian: string;
  exercises: GrammarExercise[];
}

export interface SpeakingQuestion {
  id: string;
  videoId: VideoId;
  spanish: string;
  armenian: string;
  starterEs: string;
  starterAm: string;
}

export type MiniGameMode =
  | 'completa'
  | 'ordena'
  | 'escucha'
  | 'verdadero_falso'
  | 'traduccion';

export type DifficultyLevel = 'principiante' | 'profesional' | 'campeon';

export interface FillBlankItem {
  id: string;
  videoId: VideoId;
  sentenceBefore: string;
  sentenceAfter: string;
  missingWord: string;
  options: string[];
  armenianHint: string;
}

export interface WordOrderItem {
  id: string;
  videoId: VideoId;
  sentence: string;
  words: string[];
  armenianHint: string;
}

export interface ListenWriteItem {
  id: string;
  videoId: VideoId;
  phrase: string;
  armenianHint: string;
}

export interface TrueFalseItem {
  id: string;
  videoId: VideoId;
  statementEs: string;
  isTrue: boolean;
  explanationArmenian: string;
}

export interface QuickTranslateItem {
  id: string;
  videoId: VideoId;
  spanish: string;
  armenian: string;
}

export type AchievementId =
  | 'debutante'
  | 'titular'
  | 'capitan'
  | 'goleador'
  | 'balon_de_oro'
  | 'leyenda';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  descriptionEs: string;
  descriptionAm: string;
  requirementLabelEs: string;
}

export interface QuizResultRecord {
  bestScore: number;
  totalQuestions: number;
  attempts: number;
  lastPlayedAt: string;
}

export interface SpeakingAnswerRecord {
  text: string;
  mode: 'voz' | 'texto';
  updatedAt: string;
}

export interface GameStats {
  totalPoints: number;
  bestStreak: number;
  gamesPlayed: number;
  modesPlayed: MiniGameMode[];
  bestScoreByMode: Partial<Record<MiniGameMode, number>>;
}

export interface UserProgress {
  watchedSubtitles: Record<VideoId, string[]>;
  customSubtitles: Partial<Record<VideoId, SubtitleLine[]>>;
  savedVocabIds: string[];
  masteredVocabIds: string[];
  quizResults: Partial<Record<VideoId, QuizResultRecord>>;
  completedGrammarExerciseIds: string[];
  speakingAnswers: Record<string, SpeakingAnswerRecord>;
  gameStats: GameStats;
  unlockedAchievements: AchievementId[];
}
