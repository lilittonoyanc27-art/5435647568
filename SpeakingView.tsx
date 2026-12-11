import {
  CheckCircle2,
  Eye,
  EyeOff,
  Keyboard,
  Mic,
  MicOff,
  Save,
  Volume2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { SPEAKING_QUESTIONS } from './dataLearning';
import { speakSpanish } from './storage';
import { SpeakingAnswerRecord } from './types';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

interface SpeakingViewProps {
  speakingAnswers: Record<string, SpeakingAnswerRecord>;
  onSaveAnswer: (
    questionId: string,
    text: string,
    mode: 'voz' | 'texto'
  ) => void;
}

export default function SpeakingView({
  speakingAnswers,
  onSaveAnswer,
}: SpeakingViewProps) {
  const [selectedId, setSelectedId] = useState<string>(SPEAKING_QUESTIONS[0].id);
  const [revealedTranslations, setRevealedTranslations] = useState<
    Record<string, boolean>
  >({});
  const [inputMode, setInputMode] = useState<'voz' | 'texto'>('voz');
  const [draftText, setDraftText] = useState<string>(
    speakingAnswers[SPEAKING_QUESTIONS[0].id]?.text ?? ''
  );
  const [isRecording, setIsRecording] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as WindowWithSpeech).SpeechRecognition ||
        (window as WindowWithSpeech).webkitSpeechRecognition
    );

  const activeQuestion =
    SPEAKING_QUESTIONS.find((q) => q.id === selectedId) ?? SPEAKING_QUESTIONS[0];

  useEffect(() => {
    setDraftText(speakingAnswers[selectedId]?.text ?? '');
    setSpeechError(null);
    setSavedNotice(false);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleQuestionTranslation = (id: string) => {
    setRevealedTranslations((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleRecording = () => {
    setSpeechError(null);
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      setSpeechError(
        'Tu navegador no admite el reconocimiento de voz en español. Utiliza el modo escrito.'
      );
      setInputMode('texto');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = 'es-ES';
      recognition.continuous = false;
      recognition.interimResults = true;

      let finalTranscript = draftText ? `${draftText.trim()} ` : '';

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalTranscript += `${piece} `;
          } else {
            interim += piece;
          }
        }
        setDraftText(`${finalTranscript}${interim}`.trim());
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        setIsRecording(false);
        if (event.error === 'not-allowed') {
          setSpeechError(
            'Permiso de micrófono denegado. Activa el micrófono o cambia al modo escrito.'
          );
        } else if (event.error === 'no-speech') {
          setSpeechError(
            'No se detectó voz. Inténtalo de nuevo hablando cerca del micrófono.'
          );
        } else {
          setSpeechError(
            'Error al reconocer la voz. Puedes continuar escribiendo tu respuesta.'
          );
        }
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      setIsRecording(true);
      recognition.start();
    } catch {
      setIsRecording(false);
      setSpeechError(
        'No fue posible iniciar el micrófono. Usa el modo escrito como alternativa.'
      );
    }
  };

  const handleSave = () => {
    const clean = draftText.trim();
    if (!clean) return;
    onSaveAnswer(activeQuestion.id, clean, inputMode);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const answeredCount = Object.keys(speakingAnswers).length;
  const isActiveTranslationOpen = Boolean(revealedTranslations[activeQuestion.id]);

  return (
    <div className="space-y-7 pb-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#E5C158]">
            Práctica oral y escrita · {answeredCount}/{SPEAKING_QUESTIONS.length}{' '}
            preguntas respondidas
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Habla como un campeón
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-300">
            Haz clic en cualquier pregunta para ver su traducción al armenio.
            Responde con tu voz en español o escribe tu respuesta.
          </p>
        </div>

        {/* Mode toggle */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-[#0A1326] p-1 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setInputMode('voz')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'voz'
                ? 'bg-[#D4AF37] text-[#060911]'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>Modo voz</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('texto')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inputMode === 'texto'
                ? 'bg-[#D4AF37] text-[#060911]'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Modo escrito</span>
          </button>
        </div>
      </div>

      {/* Two-Column Interactive Speaking Arena */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: 15 Questions List */}
        <div className="pitch-card overflow-hidden rounded-2xl lg:col-span-5">
          <div className="border-b border-white/10 bg-[#0A1326] px-4 py-3.5">
            <h2 className="font-display text-lg font-bold text-white">
              15 preguntas de entrevista
            </h2>
            <p className="text-xs text-slate-400">
              Selecciona una pregunta para responder o ver su traducción
            </p>
          </div>
          <div className="custom-scroll max-h-[580px] divide-y divide-white/5 overflow-y-auto p-2">
            {SPEAKING_QUESTIONS.map((q, index) => {
              const isSelected = q.id === activeQuestion.id;
              const isAnswered = Boolean(speakingAnswers[q.id]?.text);
              const isTransShown = Boolean(revealedTranslations[q.id]);

              return (
                <div
                  key={q.id}
                  className={`rounded-xl px-3.5 py-3 transition-colors ${
                    isSelected
                      ? 'bg-[#16274C] ring-1 ring-[#D4AF37]/45'
                      : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono-num mt-0.5 text-xs font-semibold text-[#E5C158] shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(q.id);
                          toggleQuestionTranslation(q.id);
                        }}
                        className="block w-full text-left cursor-pointer"
                      >
                        <p className="text-sm font-medium leading-snug text-white">
                          {q.spanish}
                        </p>
                      </button>

                      {isTransShown && (
                        <p className="font-armenian mt-1.5 text-xs leading-relaxed text-[#FCE38A]">
                          {q.armenian}
                        </p>
                      )}
                    </div>

                    {isAnswered && (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0"
                        aria-label="Respondida"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Active Question Response Studio */}
        <div className="space-y-5 lg:col-span-7">
          <div className="pitch-card-gold rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>
                Pregunta{' '}
                <strong className="font-mono-num text-[#E5C158]">
                  {SPEAKING_QUESTIONS.findIndex((q) => q.id === activeQuestion.id) +
                    1}
                </strong>{' '}
                / {SPEAKING_QUESTIONS.length}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakSpanish(activeQuestion.spanish, 0.92)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#D4AF37]/50 whitespace-nowrap cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5 text-[#E5C158]" />
                  <span>Escuchar pregunta</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleQuestionTranslation(activeQuestion.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-[#D4AF37]/50 whitespace-nowrap cursor-pointer"
                >
                  {isActiveTranslationOpen ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5 text-[#E5C158]" />
                      <span>Ocultar armenio</span>
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5 text-[#E5C158]" />
                      <span>Ver traducción</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Clickable Question Title */}
            <button
              type="button"
              onClick={() => toggleQuestionTranslation(activeQuestion.id)}
              className="block w-full text-left cursor-pointer group"
            >
              <h2 className="font-display text-2xl font-extrabold leading-tight text-white group-hover:text-[#FCE38A] sm:text-3xl">
                {activeQuestion.spanish}
              </h2>
            </button>

            {isActiveTranslationOpen && (
              <div className="rounded-xl border border-[#D4AF37]/25 bg-[#081022] px-4 py-3">
                <p className="text-[11px] font-medium text-[#E5C158]">
                  Traducción al armenio
                </p>
                <p className="font-armenian mt-1 text-base text-slate-100">
                  {activeQuestion.armenian}
                </p>
              </div>
            )}

            {/* Helpful Sentence Starter */}
            <div className="rounded-xl border border-white/10 bg-[#070E1E] p-4 space-y-1.5">
              <p className="text-[11px] font-medium text-slate-400">
                Modelo para empezar tu respuesta
              </p>
              <p className="text-sm font-medium text-slate-100">
                {activeQuestion.starterEs}
              </p>
              <p className="font-armenian text-xs text-slate-400">
                {activeQuestion.starterAm}
              </p>
            </div>

            {/* Voice Recognition Controls */}
            {inputMode === 'voz' && (
              <div className="space-y-3 rounded-xl border border-white/10 bg-[#0A1428] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Reconocimiento de voz (Español)
                    </p>
                    <p className="font-armenian text-xs text-slate-400">
                      {speechSupported
                        ? 'Սեղմիր կոճակը և պատասխանիր իսպաներեն՝ բարձրաձայն։'
                        : 'Քո դիտարկիչը չի աջակցում ձայնի ճանաչումը․ օգտագործիր գրավոր ռեժիմը։'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    disabled={!speechSupported}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer ${
                      isRecording
                        ? 'bg-rose-600 text-white hover:bg-rose-500'
                        : 'gold-shimmer-btn'
                    }`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="h-4 w-4" />
                        <span>Detener grabación</span>
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" />
                        <span>Grabar respuesta</span>
                      </>
                    )}
                  </button>
                </div>

                {isRecording && (
                  <p className="text-xs font-semibold text-rose-300">
                    Escuchando en español (es-ES)... Habla con claridad.
                  </p>
                )}

                {speechError && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {speechError}
                  </p>
                )}
              </div>
            )}

            {/* Answer Textarea (works both for editing recognized speech and full written mode) */}
            <div className="space-y-2">
              <label
                htmlFor="speaking-response"
                className="block text-xs font-medium text-slate-300"
              >
                Tu respuesta en español
              </label>
              <textarea
                id="speaking-response"
                rows={4}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="Escribe o graba tu respuesta en español aquí..."
                className="w-full rounded-xl border border-white/15 bg-[#081022] px-4 py-3 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#D4AF37]/60 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {draftText.trim() && (
                  <button
                    type="button"
                    onClick={() => speakSpanish(draftText, 0.92)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-[#D4AF37]/40 whitespace-nowrap cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-[#E5C158]" />
                    <span>Escuchar mi respuesta</span>
                  </button>
                )}
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Respuesta guardada</span>
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={!draftText.trim()}
                className="gold-shimmer-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>Guardar respuesta</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
