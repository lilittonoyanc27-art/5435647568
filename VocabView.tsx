import {
  Bookmark,
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { VOCABULARY_ITEMS } from './dataLearning';
import { VIDEOS } from './dataVideos';
import { speakSpanish } from './storage';
import { VideoId } from './types';

type VocabFilter = 'all' | 'video1' | 'video2' | 'saved';

interface VocabViewProps {
  activeVideoId: VideoId;
  savedVocabIds: string[];
  masteredVocabIds: string[];
  onToggleSaveVocab: (id: string) => void;
  onToggleMasteredVocab: (id: string) => void;
}

export default function VocabView({
  activeVideoId,
  savedVocabIds,
  masteredVocabIds,
  onToggleSaveVocab,
  onToggleMasteredVocab,
}: VocabViewProps) {
  const [filter, setFilter] = useState<VocabFilter>(activeVideoId);

  useEffect(() => {
    setFilter(activeVideoId);
  }, [activeVideoId]);
  const [search, setSearch] = useState('');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [revealAll, setRevealAll] = useState(false);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VOCABULARY_ITEMS.filter((item) => {
      if (filter === 'video1' && item.videoId !== 'video1') return false;
      if (filter === 'video2' && item.videoId !== 'video2') return false;
      if (filter === 'saved' && !savedVocabIds.includes(item.id)) return false;
      if (!q) return true;
      return (
        item.spanish.toLowerCase().includes(q) ||
        item.armenian.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [filter, savedVocabIds, search]);

  const toggleRevealCard = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRevealAll = () => {
    const next = !revealAll;
    setRevealAll(next);
    if (!next) {
      setRevealedIds({});
    }
  };

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            Diccionario interactivo · {masteredVocabIds.length}/
            {VOCABULARY_ITEMS.length} expresiones dominadas ·{' '}
            {savedVocabIds.length} guardadas
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Vocabulario
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Haz clic en cada tarjeta para descubrir su traducción al armenio,
            escucha la pronunciación en español y guarda expresiones para
            repasar.
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleRevealAll}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#D4AF37]/50 md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          {revealAll ? (
            <>
              <EyeOff className="h-4 w-4 text-[#E5C158]" />
              <span>Ocultar traducciones</span>
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 text-[#E5C158]" />
              <span>Mostrar todas las traducciones</span>
            </>
          )}
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-[#0A1326] p-1">
          {(
            [
              { id: 'all', label: `Todas (${VOCABULARY_ITEMS.length})` },
              { id: 'video1', label: 'Vídeo 1' },
              { id: 'video2', label: 'Vídeo 2' },
              { id: 'saved', label: `Guardadas (${savedVocabIds.length})` },
            ] as { id: VocabFilter; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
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

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar expresión..."
            className="w-full rounded-xl border border-white/10 bg-[#0A1326] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-[#D4AF37]/60 focus:outline-none"
          />
        </div>
      </div>

      {/* Vocabulary Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="pitch-card rounded-2xl p-10 text-center">
          <p className="font-display text-xl font-bold text-white">
            No hay expresiones en esta selección
          </p>
          <p className="mt-1 text-sm text-slate-400">
            {filter === 'saved'
              ? 'Guarda tarjetas con el botón de marcador para crear tu lista personal de repaso.'
              : 'Prueba con otro término de búsqueda o cambia el filtro.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const isRevealed = revealAll || Boolean(revealedIds[item.id]);
            const isSaved = savedVocabIds.includes(item.id);
            const isMastered = masteredVocabIds.includes(item.id);
            const videoNum = VIDEOS[item.videoId].number;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-2xl p-5 transition-colors duration-150 ${
                  isMastered
                    ? 'pitch-card-gold'
                    : 'pitch-card hover:border-[#D4AF37]/40'
                }`}
              >
                <div>
                  {/* Quiet unboxed metadata line */}
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      Vídeo {videoNum} · {item.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => speakSpanish(item.spanish, 0.92)}
                        title="Escuchar en español"
                        className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-[#FCE38A] cursor-pointer"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleSaveVocab(item.id)}
                        title={
                          isSaved
                            ? 'Quitar de guardadas'
                            : 'Guardar para repasar'
                        }
                        className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                          isSaved
                            ? 'bg-[#D4AF37]/20 text-[#FCE38A]'
                            : 'text-slate-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Clickable Spanish Expression */}
                  <button
                    type="button"
                    onClick={() => toggleRevealCard(item.id)}
                    className="mt-3 block w-full text-left cursor-pointer group"
                  >
                    <h2 className="font-display text-2xl font-bold text-white transition-colors group-hover:text-[#FCE38A]">
                      {item.spanish}
                    </h2>
                    {!isRevealed ? (
                      <p className="mt-2 text-xs font-medium text-slate-400">
                        Haz clic para ver la traducción al armenio
                      </p>
                    ) : (
                      <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
                        <p className="font-armenian text-base font-semibold leading-snug text-[#FCE38A]">
                          {item.armenian}
                        </p>
                        <div className="rounded-lg bg-[#070E1E] px-3 py-2.5 text-xs">
                          <p className="italic text-slate-200">
                            «{item.exampleEs}»
                          </p>
                          <p className="font-armenian mt-1 text-slate-400">
                            {item.exampleAm}
                          </p>
                        </div>
                      </div>
                    )}
                  </button>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5 text-xs">
                  <button
                    type="button"
                    onClick={() => speakSpanish(item.exampleEs, 0.88)}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-300 transition-colors hover:text-[#FCE38A] whitespace-nowrap cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>Escuchar ejemplo</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleMasteredVocab(item.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isMastered
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{isMastered ? 'Dominada' : 'Marcar dominada'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
