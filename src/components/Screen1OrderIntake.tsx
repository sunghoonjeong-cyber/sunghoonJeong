import React, { useEffect, useRef, useState } from "react";
import {
  ShoppingBag,
  Store,
  MapPin,
  Clock,
  CreditCard,
  Loader2,
  Sparkles,
  Mic,
  Square,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  FileText,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type { DiagnosticErrorInfo, Language, StructuredOrder } from "../types";
import { PRESET_TRANSCRIPTS, UI_COPY } from "../data/presets";

interface ISpeechRecognitionAlternative {
  transcript: string;
}

interface ISpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: ISpeechRecognitionAlternative;
}

interface ISpeechRecognitionResultList {
  length: number;
  [index: number]: ISpeechRecognitionResult;
}

interface ISpeechRecognitionEvent {
  resultIndex: number;
  results: ISpeechRecognitionResultList;
}

interface ISpeechRecognitionErrorEvent {
  error: string;
}

interface ISpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onresult: ((event: ISpeechRecognitionEvent) => void) | null;
  onerror: ((event: ISpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => ISpeechRecognition;

interface Screen1OrderIntakeProps {
  language: Language;
  transcript: string;
  onTranscriptChange: (text: string) => void;
  order: StructuredOrder;
  isParsing: boolean;
  parseError: string | null;
  parseDebug: DiagnosticErrorInfo | null;
  parseSource: "preset" | "gemini" | "fallback";
  useMockResponse: boolean;
  onToggleMockResponse: (enabled: boolean) => void;
  onParseWithGemini: (overrideText?: string) => void;
  onApplyFallback: () => void;
  onNextStep: () => void;
}

const WAVE_HEIGHTS = [35, 65, 95, 50, 85, 100, 60, 90, 45, 75, 55, 80, 40];

export const Screen1OrderIntake: React.FC<Screen1OrderIntakeProps> = ({
  language,
  transcript,
  onTranscriptChange,
  order,
  isParsing,
  parseError,
  parseDebug,
  parseSource,
  useMockResponse,
  onToggleMockResponse,
  onParseWithGemini,
  onApplyFallback,
  onNextStep,
}) => {
  const copy = UI_COPY[language].screen1;
  const isKo = language === "ko";

  const [isListening, setIsListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [showErrorDetails, setShowErrorDetails] = useState(false);

  const recognitionRef = useRef<ISpeechRecognition | null>(null);
  const finalTranscriptRef = useRef<string>("");
  const skipAutoParseOnEndRef = useRef<boolean>(false);
  const isParsingRef = useRef<boolean>(isParsing);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    isParsingRef.current = isParsing;
  }, [isParsing]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        skipAutoParseOnEndRef.current = true;
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, []);

  const stopListening = (skipAutoParse = false) => {
    skipAutoParseOnEndRef.current = skipAutoParse;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setIsListening(false);
  };

  const toggleMicrophone = () => {
    if (isListening) {
      stopListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRecognitionClass) {
      setMicError(copy.micUnsupported);
      textareaRef.current?.focus();
      return;
    }

    setMicError(null);
    finalTranscriptRef.current = "";
    skipAutoParseOnEndRef.current = false;

    const recognition = new SpeechRecognitionClass();
    recognition.lang = "ja-JP";
    recognition.interimResults = true;
    recognition.continuous = true;

    recognition.onstart = () => {
      setIsListening(true);
      finalTranscriptRef.current = "";
      onTranscriptChange("");
    };

    recognition.onresult = (event: ISpeechRecognitionEvent) => {
      let finalized = "";
      let interim = "";

      for (let i = 0; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result[0]?.transcript ?? "";
        if (result.isFinal) {
          finalized += piece;
        } else {
          interim += piece;
        }
      }

      // Store ONLY finalized (isFinal === true) speech results for Gemini API call
      finalTranscriptRef.current = finalized.trim();

      // Show live progress in textbox while speaking
      const preview = `${finalized}${interim}`.trim();
      onTranscriptChange(preview);
    };

    recognition.onerror = (event: ISpeechRecognitionErrorEvent) => {
      setIsListening(false);
      if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed" ||
        event.error === "audio-capture"
      ) {
        skipAutoParseOnEndRef.current = true;
        setMicError(copy.micDenied);
        textareaRef.current?.focus();
      } else if (event.error === "no-speech") {
        skipAutoParseOnEndRef.current = true;
        setMicError(copy.micEmptyError);
      } else if (event.error !== "aborted") {
        skipAutoParseOnEndRef.current = true;
        setMicError(copy.micDenied);
        textareaRef.current?.focus();
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;

      if (skipAutoParseOnEndRef.current) {
        skipAutoParseOnEndRef.current = false;
        return;
      }

      // Validate finalized-only transcript before calling Gemini
      const finalOnly = finalTranscriptRef.current.trim();
      onTranscriptChange(finalOnly);

      if (!finalOnly) {
        setMicError(copy.micEmptyError);
        return;
      }

      if (!isParsingRef.current) {
        onParseWithGemini(finalOnly);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setMicError(copy.micDenied);
      textareaRef.current?.focus();
    }
  };

  const handleManualParseClick = () => {
    if (isListening) {
      stopListening(true);
    }
    const targetText = transcript.trim();
    if (!targetText) {
      setMicError(copy.micEmptyError);
      textareaRef.current?.focus();
      return;
    }
    setMicError(null);
    onParseWithGemini(targetText);
  };

  const { rawJson } = order;
  const itemsText = isKo
    ? rawJson.items.map((i) => `${i.name_ko} (${i.quantity}${i.unit})`).join(", ")
    : rawJson.items.map((i) => `${i.name_ja} (${i.quantity}${i.unit})`).join("、");

  const storesText = rawJson.stores
    .map((s) => `[${s.type}] ${s.name}`)
    .join(isKo ? " · " : "・");

  const estimatedTimeText = isKo
    ? `약 ${rawJson.estimated_minutes}분 (반경 1.5km 생활권)`
    : `約${rawJson.estimated_minutes}分（半径1.5km生活圏）`;

  const hasPharmacy = rawJson.stores.some((s) => s.type === "약국");
  const needsConfirmation = rawJson.needs_confirmation ?? [];

  const rows = [
    ...(isKo && rawJson.summary_ko
      ? [
          {
            icon: FileText,
            iconBg: "bg-emerald-50 text-[#059669]",
            label: copy.fields.summary,
            value: rawJson.summary_ko,
          },
        ]
      : []),
    {
      icon: ShoppingBag,
      iconBg: "bg-emerald-50 text-[#059669]",
      label: copy.fields.items,
      value: itemsText,
    },
    {
      icon: Store,
      iconBg: "bg-amber-50 text-[#D97706]",
      label: copy.fields.stores,
      value: storesText,
    },
    {
      icon: MapPin,
      iconBg: "bg-slate-100 text-slate-700",
      label: copy.fields.address,
      value: order.address,
    },
    {
      icon: Clock,
      iconBg: "bg-sky-50 text-sky-700",
      label: copy.fields.estimatedTime,
      value: estimatedTimeText,
    },
    {
      icon: CreditCard,
      iconBg: "bg-emerald-50 text-[#059669]",
      label: copy.fields.paymentAndNote,
      value: isKo ? order.careNoteKo : order.careNoteJa,
    },
  ];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#FAFAF8] relative">
      {/* Vertical Scroll Area */}
      <div className="flex-1 min-h-0 overflow-y-auto mobile-scroll px-3.5 pt-3 pb-20 space-y-3">
        {/* Top Card: Incoming Senior Phone Call + Real Web Speech API Mic */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] p-3.5">
          {/* Call Banner */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-2.5 w-2.5 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#059669]" />
              </span>
              <span className="text-[11.5px] font-bold text-[#059669] whitespace-nowrap">
                📞 {copy.callStatus}
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-500 truncate font-jp">
              {copy.callerLocation}
            </span>
          </div>

          {/* Caller Identity, Mic Trigger & Live Audio Waveform */}
          <div className="flex items-center justify-between gap-2 py-2.5">
            <div className="min-w-0">
              <p className="text-[13.5px] font-bold text-slate-900 truncate font-jp">
                {copy.callerName}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">{copy.voiceLabel}</p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Live Audio Waveform */}
              <div
                aria-hidden="true"
                className={`flex items-center gap-[2px] h-8 px-2 rounded-lg border transition-colors ${
                  isListening
                    ? "bg-emerald-50 border-emerald-300"
                    : "bg-slate-50 border-slate-200/70"
                }`}
              >
                {WAVE_HEIGHTS.slice(0, 9).map((height, idx) => (
                  <span
                    key={idx}
                    className={`w-[2px] rounded-full transition-all ${
                      isListening ? "bg-[#059669] animate-wave" : "bg-slate-300"
                    }`}
                    style={{
                      height: `${Math.round((height / 100) * (isListening ? 18 : 10))}px`,
                      animationDelay: `${idx * 85}ms`,
                    }}
                  />
                ))}
              </div>

              {/* Real Web Speech API Mic Button */}
              <button
                type="button"
                onClick={toggleMicrophone}
                aria-pressed={isListening}
                className={`h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shrink-0 border ${
                  isListening
                    ? "bg-rose-600 hover:bg-rose-700 text-white border-rose-600 shadow-xs"
                    : "bg-emerald-50 hover:bg-emerald-100 text-[#059669] border-emerald-200"
                }`}
              >
                {isListening ? (
                  <>
                    <Square className="w-3 h-3 fill-current" />
                    <span>{copy.micStop}</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-3.5 h-3.5" />
                    <span>{copy.micStart}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Listening Indicator */}
          {isListening && (
            <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-[#059669] flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
              <span>{copy.micListening}</span>
            </div>
          )}

          {/* Mic Error / Empty Voice / Unsupported Fallback Notice */}
          {micError && (
            <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[10.8px] font-medium text-amber-800 flex items-start gap-1.5 leading-snug">
              <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0 mt-0.5" />
              <span>{micError}</span>
            </div>
          )}

          {/* Japanese Speech Bubble (Editable Textarea) */}
          <div
            className={`relative rounded-xl p-2.5 border transition-colors ${
              isListening
                ? "bg-emerald-50/30 border-emerald-300"
                : "bg-[#F8FAFC] border-slate-200/90"
            }`}
          >
            <textarea
              ref={textareaRef}
              value={transcript}
              onChange={(e) => {
                setMicError(null);
                onTranscriptChange(e.target.value);
              }}
              rows={3}
              aria-label={copy.voiceLabel}
              className="w-full bg-transparent text-[12.5px] leading-[1.55] text-slate-800 font-jp resize-none focus:outline-none"
            />
          </div>

          {/* Quick Preset Chips */}
          <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto pb-0.5">
            {PRESET_TRANSCRIPTS.map((preset) => {
              const isSelected = transcript.trim() === preset.transcript.trim();
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    if (isListening) stopListening(true);
                    setMicError(null);
                    onTranscriptChange(preset.transcript);
                    onParseWithGemini(preset.transcript);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all whitespace-nowrap cursor-pointer border ${
                    isSelected
                      ? "bg-emerald-50 text-[#059669] border-emerald-300"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {isKo ? preset.labelKo : preset.labelJa}
                </button>
              );
            })}
          </div>

          {/* Full-Width Gemini AI Auto-Structure CTA */}
          <button
            type="button"
            disabled={isParsing}
            onClick={handleManualParseClick}
            className="mt-3 w-full h-[42px] rounded-xl bg-[#059669] hover:bg-[#047857] active:scale-[0.99] disabled:opacity-60 text-white text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-900/15 transition-all cursor-pointer"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{copy.aiLoading}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{copy.aiButton}</span>
              </>
            )}
          </button>
        </section>

        {/* Bottom Card: AI Auto-Structured Order Sheet */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] p-3.5">
          {/* Header Badge + Dev Mock Response Toggle */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200/70 text-[11px] font-bold text-[#059669] truncate">
              {copy.aiBadge}
            </span>

            {/* Dev Mock Response Toggle */}
            <label className="inline-flex items-center gap-1.5 cursor-pointer shrink-0 select-none">
              <span className="text-[10.5px] font-semibold text-slate-500">
                {copy.mockToggleLabel}
              </span>
              <input
                type="checkbox"
                checked={useMockResponse}
                onChange={(e) => onToggleMockResponse(e.target.checked)}
                className="sr-only peer"
              />
              <span className="relative w-7 h-4 rounded-full bg-slate-200 peer-checked:bg-[#059669] transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-3 after:h-3 after:rounded-full after:bg-white after:shadow-xs after:transition-transform peer-checked:after:translate-x-3" />
            </label>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-medium">
            <span>
              {parseSource === "gemini"
                ? copy.aiLiveBadge
                : parseSource === "fallback"
                ? copy.aiFallbackBadge
                : "Preset Ready"}
            </span>
          </div>

          {/* API Failure & Collapsible Diagnostics UI */}
          {parseError && (
            <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 space-y-2">
              <div className="flex items-start gap-1.5 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p>{copy.aiErrorTitle}</p>
                  <p className="text-[10.5px] font-medium text-rose-700 mt-0.5 break-words">
                    {parseError}
                  </p>
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleManualParseClick}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>{copy.aiRetry}</span>
                </button>
                <button
                  type="button"
                  onClick={onApplyFallback}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 hover:bg-rose-100/50 text-rose-800 text-[10.5px] font-semibold cursor-pointer"
                >
                  <span>{copy.aiUseFallback}</span>
                </button>
                {parseDebug && (
                  <button
                    type="button"
                    onClick={() => setShowErrorDetails((prev) => !prev)}
                    className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-semibold text-rose-700 hover:bg-rose-100/70 cursor-pointer ml-auto"
                  >
                    <span>
                      {showErrorDetails ? copy.detailsCloseLabel : copy.detailsOpenLabel}
                    </span>
                    {showErrorDetails ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>

              {/* Collapsible Diagnostic Error Panel */}
              {showErrorDetails && parseDebug && (
                <div className="mt-1.5 p-2 rounded-lg bg-white/90 border border-rose-200/80 text-[10px] font-mono text-slate-700 space-y-1 break-all">
                  <div>
                    <span className="font-bold text-slate-900">{copy.diagLabels.model}: </span>
                    <span>{parseDebug.model}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">
                      {copy.diagLabels.statusCode}:{" "}
                    </span>
                    <span>{parseDebug.statusCode}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">
                      {copy.diagLabels.requestText}:{" "}
                    </span>
                    <span>{parseDebug.requestTextPreview || "(empty)"}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">
                      {copy.diagLabels.errorMessage}:{" "}
                    </span>
                    <span>{parseDebug.errorMessage}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-900">
                      {copy.diagLabels.rawResponse}:{" "}
                    </span>
                    <span>{parseDebug.rawResponse || "(empty)"}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Ambiguous Items Warning ("확인 필요") */}
          {needsConfirmation.length > 0 && (
            <div className="mt-2.5 p-2.5 rounded-xl bg-amber-50 border border-amber-200/90">
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-[#B45309] mb-1">
                <AlertTriangle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                <span>{copy.needsConfirmTitle}</span>
              </div>
              <ul className="space-y-0.5 pl-5 list-disc text-[11px] font-medium text-amber-900">
                {needsConfirmation.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Pharmacy Safety Rule Badge */}
          {hasPharmacy && (
            <div className="mt-2.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center gap-1.5 text-[10.5px] font-semibold text-slate-700">
              <ShieldAlert className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
              <span>{copy.pharmacySafetyBadge}</span>
            </div>
          )}

          {/* Structured Key-Value Rows */}
          <div className="divide-y divide-slate-100 mt-1">
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className="py-2.5 flex items-start gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${row.iconBg}`}
                  >
                    <Icon className="w-3.5 h-3.5 stroke-[2.2]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      {row.label}
                    </div>
                    <div className="text-[12.5px] font-semibold text-slate-900 leading-snug mt-0.5 break-words">
                      {row.value}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Sticky Mobile CTA Button */}
      <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-[#FAFAF8] via-[#FAFAF8]/95 to-transparent pt-5">
        <button
          type="button"
          onClick={onNextStep}
          className="w-full h-[46px] rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-[0.99] text-white text-[13.5px] font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-slate-900/15 transition-all cursor-pointer"
        >
          <span>{copy.nextCta}</span>
        </button>
      </div>
    </div>
  );
};
