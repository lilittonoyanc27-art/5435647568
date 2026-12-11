import {
  AlertTriangle,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Maximize,
  Minimize,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_SUBTITLES_BY_VIDEO,
  VIDEOS,
  normalizeSubtitleEndTimes,
} from './dataVideos';
import {
  formatTime,
  parseTimeInput,
  speakSpanish,
} from './storage';
import { SubtitleLine, VideoId } from './types';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement,
    options: {
      videoId: string;
      width?: string | number;
      height?: string | number;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YTPlayerInstance }) => void;
        onStateChange?: (event: { data: number; target: YTPlayerInstance }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
    __ytReadyCallbacks?: Array<() => void>;
  }
}

function loadYouTubeIframeAPI(): Promise<YTNamespace> {
  return new Promise((resolve, reject) => {
    if (window.YT && window.YT.Player) {
      resolve(window.YT);
      return;
    }

    if (!window.__ytReadyCallbacks) {
      window.__ytReadyCallbacks = [];
    }

    const timeoutId = window.setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      } else {
        reject(new Error('YT API timeout'));
      }
    }, 12000);

    window.__ytReadyCallbacks.push(() => {
      window.clearTimeout(timeoutId);
      if (window.YT && window.YT.Player) {
        resolve(window.YT);
      }
    });

    if (!window.onYouTubeIframeAPIReady) {
      window.onYouTubeIframeAPIReady = () => {
        const callbacks = window.__ytReadyCallbacks ?? [];
        window.__ytReadyCallbacks = [];
        callbacks.forEach((cb) => cb());
      };
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    );
    if (!existingScript) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        window.clearTimeout(timeoutId);
        reject(new Error('YT script load failed'));
      };
      document.head.appendChild(tag);
    }
  });
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5];

interface VideoPlayerViewProps {
  activeVideoId: VideoId;
  subtitles: SubtitleLine[];
  hasCustomSubtitles: boolean;
  watchedIds: string[];
  onSelectVideo: (videoId: VideoId) => void;
  onMarkSubtitleWatched: (videoId: VideoId, subtitleId: string) => void;
  onSaveSubtitles: (videoId: VideoId, lines: SubtitleLine[]) => void;
  onResetSubtitles: (videoId: VideoId) => void;
}

interface EditableSubtitleDraft {
  id: string;
  timeText: string;
  spanish: string;
  armenian: string;
  isDoubtfulASR?: boolean;
  asrNoteArmenian?: string;
}

export default function VideoPlayerView({
  activeVideoId,
  subtitles,
  hasCustomSubtitles,
  watchedIds,
  onSelectVideo,
  onMarkSubtitleWatched,
  onSaveSubtitles,
  onResetSubtitles,
}: VideoPlayerViewProps) {
  const video = VIDEOS[activeVideoId];

  const playerMountRef = useRef<HTMLDivElement | null>(null);
  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const listScrollRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const wasPlayingBeforeTranslationRef = useRef(false);
  const lastActiveIdRef = useRef<string | null>(null);

  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(video.defaultDuration);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [embedError, setEmbedError] = useState<string | null>(null);

  // Armenian translation is initially hidden
  const [openTranslationId, setOpenTranslationId] = useState<string | null>(null);
  const [showAllTranslations, setShowAllTranslations] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);

  // Inline subtitle & timecode editor
  const [isEditing, setIsEditing] = useState(false);
  const [drafts, setDrafts] = useState<EditableSubtitleDraft[]>([]);
  const [editError, setEditError] = useState<string | null>(null);

  const normalizedSubtitles = useMemo(
    () => normalizeSubtitleEndTimes(subtitles, videoDuration),
    [subtitles, videoDuration]
  );

  // Determine active subtitle based on current time
  const activeSubtitle = useMemo(() => {
    if (normalizedSubtitles.length === 0) return null;
    for (let i = 0; i < normalizedSubtitles.length; i += 1) {
      const line = normalizedSubtitles[i];
      if (currentTime >= line.startTime && currentTime < line.endTime) {
        return line;
      }
    }
    if (
      currentTime >=
      normalizedSubtitles[normalizedSubtitles.length - 1].startTime
    ) {
      return normalizedSubtitles[normalizedSubtitles.length - 1];
    }
    return normalizedSubtitles[0];
  }, [normalizedSubtitles, currentTime]);

  // Reset UI states when switching video
  useEffect(() => {
    setIsPlayerReady(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setVideoDuration(video.defaultDuration);
    setPlaybackRate(1);
    setEmbedError(null);
    setOpenTranslationId(null);
    setShowAllTranslations(false);
    setIsEditing(false);
    setEditError(null);
    wasPlayingBeforeTranslationRef.current = false;
    lastActiveIdRef.current = null;
  }, [activeVideoId, video.defaultDuration]);

  // Initialize real YouTube IFrame Player API
  useEffect(() => {
    let cancelled = false;
    let instance: YTPlayerInstance | null = null;

    const mountNode = playerMountRef.current;
    if (!mountNode) return;

    mountNode.innerHTML = '';
    const innerDiv = document.createElement('div');
    innerDiv.style.width = '100%';
    innerDiv.style.height = '100%';
    mountNode.appendChild(innerDiv);

    loadYouTubeIframeAPI()
      .then((YT) => {
        if (cancelled) return;
        instance = new YT.Player(innerDiv, {
          videoId: video.youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            fs: 1,
            enablejsapi: 1,
            cc_load_policy: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              playerRef.current = event.target;
              setIsPlayerReady(true);
              const dur = event.target.getDuration?.();
              if (dur && dur > 0) {
                setVideoDuration(dur);
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const state = event.data;
              setIsPlaying(state === 1);
              const dur = event.target.getDuration?.();
              if (dur && dur > 0) {
                setVideoDuration(dur);
              }
              if (state === 0) {
                // Ended
                setIsPlaying(false);
              }
            },
            onError: (event) => {
              if (cancelled) return;
              const code = event.data;
              if (code === 101 || code === 150) {
                setEmbedError(
                  'YouTube ha restringido la reproducción integrada de este vídeo en este navegador.'
                );
              } else {
                setEmbedError(
                  'No se ha podido cargar el vídeo integrado de YouTube en este momento.'
                );
              }
            },
          },
        });
        playerRef.current = instance;
      })
      .catch(() => {
        if (!cancelled) {
          setEmbedError(
            'No se pudo conectar con YouTube IFrame API. Puedes abrir el vídeo original directamente en YouTube.'
          );
        }
      });

    return () => {
      cancelled = true;
      try {
        instance?.destroy();
      } catch {
        // Ignore teardown errors
      }
      playerRef.current = null;
    };
  }, [video.youtubeId]);

  // Poll YouTube player every 150ms for accurate subtitle sync
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || !isPlayerReady) return;
      try {
        const time = player.getCurrentTime();
        if (typeof time === 'number' && !Number.isNaN(time)) {
          setCurrentTime(time);
        }
        const dur = player.getDuration();
        if (typeof dur === 'number' && dur > 0) {
          setVideoDuration((prev) => (Math.abs(prev - dur) > 0.5 ? dur : prev));
        }
      } catch {
        // Ignore transient API polling errors
      }
    }, 150);

    return () => window.clearInterval(intervalId);
  }, [isPlayerReady]);

  // Mark subtitle watched & auto-scroll inside subtitle list container
  useEffect(() => {
    if (!activeSubtitle) return;
    if (isPlaying && !watchedIds.includes(activeSubtitle.id)) {
      onMarkSubtitleWatched(activeVideoId, activeSubtitle.id);
    }

    if (
      autoScroll &&
      !isEditing &&
      lastActiveIdRef.current !== activeSubtitle.id
    ) {
      lastActiveIdRef.current = activeSubtitle.id;
      const container = listScrollRef.current;
      const itemEl = itemRefs.current[activeSubtitle.id];
      if (container && itemEl) {
        const targetTop =
          itemEl.offsetTop - container.clientHeight / 2 + itemEl.clientHeight / 2;
        container.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth',
        });
      }
    }
  }, [
    activeSubtitle,
    activeVideoId,
    autoScroll,
    isEditing,
    isPlaying,
    onMarkSubtitleWatched,
    watchedIds,
  ]);

  // Track fullscreen changes
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player || !isPlayerReady) return;
    const state = player.getPlayerState();
    if (state === 1) {
      player.pauseVideo();
    } else {
      player.playVideo();
    }
  }, [isPlayerReady]);

  const handleSeekTo = useCallback(
    (seconds: number, autoPlay = true) => {
      const player = playerRef.current;
      setCurrentTime(seconds);
      if (!player || !isPlayerReady) return;
      player.seekTo(seconds, true);
      if (autoPlay) {
        wasPlayingBeforeTranslationRef.current = false;
        player.playVideo();
      }
    },
    [isPlayerReady]
  );

  // Clicking any Spanish phrase: pauses immediately & opens Armenian translation; closing resumes if it was playing
  const handleTogglePhraseTranslation = useCallback(
    (line: SubtitleLine) => {
      onMarkSubtitleWatched(activeVideoId, line.id);
      const player = playerRef.current;

      if (openTranslationId === line.id) {
        // Closing translation -> resume if it was playing prior to opening
        setOpenTranslationId(null);
        if (wasPlayingBeforeTranslationRef.current && player && isPlayerReady) {
          wasPlayingBeforeTranslationRef.current = false;
          player.playVideo();
        }
      } else {
        // Opening translation -> pause immediately and remember prior playing state
        if (openTranslationId === null && player && isPlayerReady) {
          const playingNow = player.getPlayerState() === 1;
          wasPlayingBeforeTranslationRef.current = playingNow;
          player.pauseVideo();
        } else if (player && isPlayerReady) {
          player.pauseVideo();
        }
        setOpenTranslationId(line.id);
      }
    },
    [activeVideoId, isPlayerReady, onMarkSubtitleWatched, openTranslationId]
  );

  // Active phrase "Mostrar traducción" / "Ocultar traducción" buttons
  const handleShowActiveTranslation = useCallback(() => {
    if (!activeSubtitle) return;
    if (openTranslationId === activeSubtitle.id) return;
    const player = playerRef.current;
    if (openTranslationId === null && player && isPlayerReady) {
      wasPlayingBeforeTranslationRef.current = player.getPlayerState() === 1;
      player.pauseVideo();
    } else if (player && isPlayerReady) {
      player.pauseVideo();
    }
    setOpenTranslationId(activeSubtitle.id);
    onMarkSubtitleWatched(activeVideoId, activeSubtitle.id);
  }, [
    activeSubtitle,
    activeVideoId,
    isPlayerReady,
    onMarkSubtitleWatched,
    openTranslationId,
  ]);

  const handleHideActiveTranslation = useCallback(() => {
    setOpenTranslationId(null);
    setShowAllTranslations(false);
    const player = playerRef.current;
    if (wasPlayingBeforeTranslationRef.current && player && isPlayerReady) {
      wasPlayingBeforeTranslationRef.current = false;
      player.playVideo();
    }
  }, [isPlayerReady]);

  const handleRepeatPhrase = useCallback(
    (line?: SubtitleLine | null) => {
      const target = line ?? activeSubtitle;
      if (!target) return;
      setOpenTranslationId(null);
      wasPlayingBeforeTranslationRef.current = false;
      handleSeekTo(target.startTime, true);
    },
    [activeSubtitle, handleSeekTo]
  );

  const handleChangeSpeed = useCallback(
    (rate: number) => {
      setPlaybackRate(rate);
      const player = playerRef.current;
      if (player && isPlayerReady) {
        try {
          player.setPlaybackRate(rate);
        } catch {
          // Some videos restrict certain rates silently
        }
      }
    },
    [isPlayerReady]
  );

  const handleToggleFullscreen = useCallback(async () => {
    const shell = playerShellRef.current;
    if (!shell) return;
    try {
      if (!document.fullscreenElement) {
        await shell.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback if fullscreen blocked by browser policy
    }
  }, []);

  // Subtitle Editor Handlers
  const handleStartEditing = () => {
    const player = playerRef.current;
    if (player && isPlayerReady && player.getPlayerState() === 1) {
      player.pauseVideo();
    }
    setDrafts(
      normalizedSubtitles.map((line) => ({
        id: line.id,
        timeText: formatTime(line.startTime),
        spanish: line.spanish,
        armenian: line.armenian,
        isDoubtfulASR: line.isDoubtfulASR,
        asrNoteArmenian: line.asrNoteArmenian,
      }))
    );
    setEditError(null);
    setIsEditing(true);
  };

  const handleDraftChange = (
    id: string,
    field: 'timeText' | 'spanish' | 'armenian',
    value: string
  ) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, [field]: value } : d))
    );
  };

  const handleAddDraftLine = () => {
    const lastSec =
      drafts.length > 0
        ? (parseTimeInput(drafts[drafts.length - 1].timeText) ?? 0) + 3
        : 0;
    setDrafts((prev) => [
      ...prev,
      {
        id: `${activeVideoId}-custom-${Date.now()}`,
        timeText: formatTime(lastSec),
        spanish: '',
        armenian: '',
      },
    ]);
  };

  const handleDeleteDraftLine = (id: string) => {
    if (drafts.length <= 1) return;
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSaveEditor = () => {
    const parsedLines: SubtitleLine[] = [];
    for (let i = 0; i < drafts.length; i += 1) {
      const d = drafts[i];
      const sec = parseTimeInput(d.timeText);
      if (sec === null) {
        setEditError(
          `Formato de tiempo inválido en la línea ${i + 1}. Usa mm:ss (por ejemplo, 00:15).`
        );
        return;
      }
      if (!d.spanish.trim()) {
        setEditError(`La frase en español de la línea ${i + 1} no puede estar vacía.`);
        return;
      }
      parsedLines.push({
        id: d.id,
        startTime: sec,
        endTime: sec + 3,
        spanish: d.spanish.trim(),
        armenian: d.armenian.trim(),
        isDoubtfulASR: d.isDoubtfulASR,
        asrNoteArmenian: d.asrNoteArmenian,
      });
    }

    const finalLines = normalizeSubtitleEndTimes(parsedLines, videoDuration);
    onSaveSubtitles(activeVideoId, finalLines);
    setIsEditing(false);
    setEditError(null);
  };

  const handleResetEditor = () => {
    onResetSubtitles(activeVideoId);
    setDrafts(
      DEFAULT_SUBTITLES_BY_VIDEO[activeVideoId].map((line) => ({
        id: line.id,
        timeText: formatTime(line.startTime),
        spanish: line.spanish,
        armenian: line.armenian,
        isDoubtfulASR: line.isDoubtfulASR,
        asrNoteArmenian: line.asrNoteArmenian,
      }))
    );
    setEditError(null);
  };

  const isVertical = video.aspect === '9:16';
  const activeTranslationVisible =
    Boolean(activeSubtitle) &&
    (showAllTranslations || openTranslationId === activeSubtitle?.id);

  return (
    <div className="space-y-6 pb-10">
      {/* Header + Video Switcher */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            Reproductor interactivo · {video.level} · Formato {video.aspect}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {video.title}
          </h1>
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
                Vídeo {v.number}: {v.shortTitle}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Responsive Stage: Vertical 9:16 left + Subtitles right on desktop for Video 2; 16:9 left + Subtitles right for Video 1 */}
      <div
        className={
          isVertical
            ? 'flex flex-col gap-6 lg:flex-row lg:items-start'
            : 'grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start'
        }
      >
        {/* LEFT COLUMN: Video Player + Controls + Active Phrase Box */}
        <div
          className={
            isVertical
              ? 'w-full space-y-4 lg:w-[360px] xl:w-[390px] lg:shrink-0'
              : 'space-y-4 xl:col-span-7'
          }
        >
          {/* Fullscreen-capable Player Shell */}
          <div
            ref={playerShellRef}
            className={`overflow-hidden rounded-2xl border border-white/10 bg-[#050811] ${
              isFullscreen ? 'flex flex-col justify-center p-4' : ''
            }`}
          >
            {/* Video Frame */}
            <div
              className={`relative w-full overflow-hidden bg-black ${
                isVertical
                  ? 'mx-auto aspect-[9/16] max-h-[640px] max-w-[360px] lg:max-w-none'
                  : 'aspect-video'
              }`}
            >
              <div ref={playerMountRef} className="h-full w-full" />

              {/* Embed restriction fallback overlay */}
              {embedError && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#070D1C]/95 p-6 text-center">
                  <AlertTriangle className="h-10 w-10 text-[#E5C158]" />
                  <h3 className="mt-3 font-display text-xl font-bold text-white">
                    Vídeo bloqueado para inserción
                  </h3>
                  <p className="mt-2 max-w-sm text-sm text-slate-300">
                    {embedError}
                  </p>
                  <p className="font-armenian mt-1.5 max-w-sm text-xs text-slate-400">
                    YouTube-ը սահմանափակել է տեսանյութի ներդրված դիտումը։ Կարող եք
                    բացել բնօրինակ տեսանյութը YouTube-ում։
                  </p>
                  <a
                    href={video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="gold-shimmer-btn mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
                  >
                    <span>Abrir vídeo original en YouTube</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>

            {/* Real YouTube API Control Bar */}
            <div className="space-y-3 border-t border-white/10 bg-[#0A1326] px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    disabled={!isPlayerReady || Boolean(embedError)}
                    className="gold-shimmer-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-current" />
                        <span>Pausar</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Reproducir</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRepeatPhrase(activeSubtitle)}
                    disabled={!activeSubtitle || Boolean(embedError)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition-colors hover:border-[#D4AF37]/50 hover:bg-white/10 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#E5C158]" />
                    <span>Repetir</span>
                  </button>

                  <span className="font-mono-num text-xs text-slate-300 px-1.5">
                    {formatTime(currentTime)} / {formatTime(videoDuration)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={video.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Abrir vídeo en YouTube"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-300 transition-colors hover:text-white whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">YouTube</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    title={
                      isFullscreen
                        ? 'Salir de pantalla completa'
                        : 'Pantalla completa'
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-xs text-slate-200 transition-colors hover:border-[#D4AF37]/50 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize className="h-3.5 w-3.5" />
                    )}
                    <span className="hidden sm:inline">
                      {isFullscreen ? 'Salir' : 'Pantalla completa'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Speed Controls + Translation Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="mr-1 text-[11px] font-medium text-slate-400">
                    Velocidad:
                  </span>
                  {SPEED_OPTIONS.map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleChangeSpeed(rate)}
                      className={`font-mono-num rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        playbackRate === rate
                          ? 'bg-[#D4AF37] text-[#060911]'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleShowActiveTranslation}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTranslationVisible
                        ? 'border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#FCE38A]'
                        : 'border border-white/10 bg-white/5 text-slate-200 hover:border-[#D4AF37]/40'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Mostrar traducción</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleHideActiveTranslation}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Ocultar traducción</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Spanish Phrase Directly Underneath Video (Clickable!) */}
          {activeSubtitle && (
            <div className="pitch-card-gold rounded-2xl p-5">
              <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSeekTo(activeSubtitle.startTime, true)}
                    className="font-mono-num font-semibold text-[#E5C158] hover:underline cursor-pointer"
                  >
                    {formatTime(activeSubtitle.startTime)}
                  </button>
                  <span aria-hidden="true">·</span>
                  <span>Frase activa (haz clic para pausar y traducir)</span>
                </div>
                <button
                  type="button"
                  onClick={() => speakSpanish(activeSubtitle.spanish, playbackRate)}
                  title="Escuchar pronunciación"
                  className="inline-flex items-center gap-1 text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Audio</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => handleTogglePhraseTranslation(activeSubtitle)}
                className="mt-3 block w-full text-left cursor-pointer group"
              >
                <p className="text-lg font-semibold leading-snug text-white transition-colors group-hover:text-[#FCE38A] sm:text-xl">
                  {activeSubtitle.spanish}
                </p>
              </button>

              {activeSubtitle.isDoubtfulASR && (
                <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <div className="space-y-0.5">
                    <p className="font-semibold text-amber-200">
                      Posible error de reconocimiento automático (ASR)
                    </p>
                    {activeSubtitle.asrNoteArmenian && (
                      <p className="font-armenian text-amber-100/90">
                        {activeSubtitle.asrNoteArmenian}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {activeTranslationVisible && (
                <div className="mt-3.5 border-t border-[#D4AF37]/25 pt-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-medium text-[#E5C158]">
                        Traducción al armenio
                      </p>
                      <p className="font-armenian mt-1 text-base leading-relaxed text-slate-100">
                        {activeSubtitle.armenian}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleHideActiveTranslation}
                      className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:text-white cursor-pointer"
                      title="Ocultar traducción y continuar"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Synchronized Interactive Subtitle List & Editor */}
        <div
          className={`pitch-card flex flex-col overflow-hidden rounded-2xl ${
            isVertical ? 'flex-1' : 'xl:col-span-5'
          }`}
        >
          {/* Subtitle Panel Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0A1326] px-5 py-4">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Subtítulos interactivos
              </h2>
              <p className="text-xs text-slate-400">
                Haz clic en una frase para pausar y ver la traducción · Clic en
                el tiempo para saltar
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isEditing ? (
                <>
                  <button
                    type="button"
                    onClick={() => setAutoScroll((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      autoScroll
                        ? 'border-[#D4AF37]/40 bg-[#D4AF37]/15 text-[#FCE38A]'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    Auto-scroll: {autoScroll ? 'Sí' : 'No'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAllTranslations((v) => !v)}
                    className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-[#D4AF37]/40 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showAllTranslations ? 'Ocultar todas' : 'Mostrar todas'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStartEditing}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:border-[#D4AF37]/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#E5C158]" />
                    <span>Editar subtítulos</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSaveEditor}
                    className="gold-shimmer-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Guardar cambios</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setEditError(null);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Cancelar</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Interactive Transcript OR Inline Editor */}
          {!isEditing ? (
            <div
              ref={listScrollRef}
              className={`custom-scroll divide-y divide-white/5 overflow-y-auto p-3 ${
                isVertical ? 'max-h-[680px]' : 'max-h-[600px]'
              }`}
            >
              {hasCustomSubtitles && (
                <div className="mb-2 flex items-center justify-between rounded-lg border border-[#D4AF37]/25 bg-[#D4AF37]/10 px-3 py-2 text-xs text-[#FCE38A]">
                  <span>Usando subtítulos editados por ti.</span>
                  <button
                    type="button"
                    onClick={() => onResetSubtitles(activeVideoId)}
                    className="font-semibold underline hover:text-white cursor-pointer"
                  >
                    Restaurar originales
                  </button>
                </div>
              )}

              {normalizedSubtitles.map((line) => {
                const isActive = activeSubtitle?.id === line.id;
                const isTranslationOpen =
                  showAllTranslations || openTranslationId === line.id;
                const isWatched = watchedIds.includes(line.id);

                return (
                  <div
                    key={line.id}
                    ref={(el) => {
                      itemRefs.current[line.id] = el;
                    }}
                    className={`rounded-xl px-3.5 py-3.5 transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#17294F] ring-1 ring-[#D4AF37]/50'
                        : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {/* Timecode button: jumps directly to timestamp */}
                      <button
                        type="button"
                        onClick={() => handleSeekTo(line.startTime, true)}
                        title="Ir a este momento del vídeo"
                        className={`font-mono-num mt-0.5 rounded-md px-2 py-1 text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[#D4AF37] text-[#060911]'
                            : 'bg-white/5 text-[#E5C158] hover:bg-[#D4AF37]/20'
                        }`}
                      >
                        {formatTime(line.startTime)}
                      </button>

                      {/* Clickable Spanish sentence */}
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => handleTogglePhraseTranslation(line)}
                          className="block w-full text-left cursor-pointer"
                        >
                          <p
                            className={`text-sm leading-relaxed sm:text-[15px] ${
                              isActive
                                ? 'font-semibold text-white'
                                : 'text-slate-200 hover:text-white'
                            }`}
                          >
                            {line.spanish}
                          </p>
                        </button>

                        {/* ASR Warning Indicator */}
                        {line.isDoubtfulASR && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-300/90">
                            <AlertTriangle className="h-3 w-3 shrink-0" />
                            <span>Texto ASR revisable</span>
                          </div>
                        )}

                        {/* Revealed Armenian Translation */}
                        {isTranslationOpen && (
                          <div className="mt-2.5 space-y-1.5 rounded-lg border border-[#D4AF37]/25 bg-[#081020]/90 px-3 py-2.5">
                            <p className="font-armenian text-sm leading-relaxed text-[#FCE38A]">
                              {line.armenian}
                            </p>
                            {line.isDoubtfulASR && line.asrNoteArmenian && (
                              <p className="font-armenian text-xs text-amber-200/85">
                                {line.asrNoteArmenian}
                              </p>
                            )}
                            <div className="flex items-center justify-end pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleTogglePhraseTranslation(line)}
                                className="text-[11px] font-semibold text-slate-300 hover:text-white cursor-pointer"
                              >
                                Ocultar traducción
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Quick Row Actions */}
                      <div className="flex flex-col items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleRepeatPhrase(line)}
                          title="Repetir esta frase"
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-[#FCE38A] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        {isWatched && (
                          <span
                            title="Frase revisada"
                            className="text-emerald-400"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col">
              {editError && (
                <div className="border-b border-red-500/30 bg-red-500/15 px-5 py-2.5 text-xs text-red-200">
                  {editError}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#070E1E] px-5 py-2.5 text-xs text-slate-300">
                <span>
                  Edita los textos o códigos de tiempo (formato mm:ss).
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddDraftLine}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-white hover:border-[#D4AF37]/40 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#E5C158]" />
                    <span>Añadir línea</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetEditor}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Restaurar</span>
                  </button>
                </div>
              </div>

              <div className="custom-scroll max-h-[540px] space-y-3 overflow-y-auto p-4">
                {drafts.map((d, index) => (
                  <div
                    key={d.id}
                    className="space-y-2.5 rounded-xl border border-white/10 bg-[#081022] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-xs text-slate-400">
                          #{index + 1}
                        </span>
                        <input
                          type="text"
                          value={d.timeText}
                          onChange={(e) =>
                            handleDraftChange(d.id, 'timeText', e.target.value)
                          }
                          aria-label={`Tiempo línea ${index + 1}`}
                          className="font-mono-num w-20 rounded-md border border-white/15 bg-[#0D1A35] px-2 py-1 text-xs text-[#FCE38A]"
                          placeholder="00:00"
                        />
                        {d.isDoubtfulASR && (
                          <span className="text-[11px] text-amber-300">
                            ASR revisable
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDraftLine(d.id)}
                        disabled={drafts.length <= 1}
                        title="Eliminar línea"
                        className="rounded-md p-1 text-slate-400 hover:bg-red-500/15 hover:text-red-300 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">
                        Español
                      </label>
                      <textarea
                        rows={2}
                        value={d.spanish}
                        onChange={(e) =>
                          handleDraftChange(d.id, 'spanish', e.target.value)
                        }
                        className="w-full rounded-lg border border-white/10 bg-[#0D1A35] px-3 py-2 text-xs text-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] text-slate-400">
                        Armenio
                      </label>
                      <textarea
                        rows={2}
                        value={d.armenian}
                        onChange={(e) =>
                          handleDraftChange(d.id, 'armenian', e.target.value)
                        }
                        className="font-armenian w-full rounded-lg border border-white/10 bg-[#0D1A35] px-3 py-2 text-xs text-slate-100"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
