import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, Check, Loader2, Play, Square, User } from "lucide-react";
import {
  LANGUAGES,
  VOICE_PERSONAS,
  type LanguageId,
  type VoicePersona,
} from "../data/studioConfig";
import { base64ToBytes } from "../utils/audioExport";

interface PersonaSelectorProps {
  selectedPersonaId: string;
  activeLanguage: LanguageId;
  onSelect: (persona: VoicePersona) => void;
}

export const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  selectedPersonaId,
  activeLanguage,
  onSelect,
}) => {
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [loadingPreviewId, setLoadingPreviewId] = useState<string | null>(null);
  const [playingPreviewId, setPlayingPreviewId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const requestIdRef = useRef<number>(0);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    const handleEnded = () => setPlayingPreviewId(null);
    const handleError = () => setPlayingPreviewId(null);
    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("error", handleError);

    return () => {
      audio.pause();
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("error", handleError);
      for (const url of cacheRef.current.values()) {
        URL.revokeObjectURL(url);
      }
      cacheRef.current.clear();
    };
  }, []);

  const stopPreview = () => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingPreviewId(null);
    setLoadingPreviewId(null);
  };

  const handlePreview = async (persona: VoicePersona) => {
    setPreviewError(null);

    if (playingPreviewId === persona.id || loadingPreviewId === persona.id) {
      stopPreview();
      return;
    }

    stopPreview();
    const currentReqId = requestIdRef.current;
    const cacheKey = `${persona.id}:${activeLanguage}`;
    const cachedUrl = cacheRef.current.get(cacheKey);

    if (cachedUrl && audioRef.current) {
      audioRef.current.src = cachedUrl;
      audioRef.current.currentTime = 0;
      try {
        await audioRef.current.play();
        if (requestIdRef.current === currentReqId) {
          setPlayingPreviewId(persona.id);
        }
      } catch {
        setPlayingPreviewId(null);
      }
      return;
    }

    setLoadingPreviewId(persona.id);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: persona.previewLine[activeLanguage],
          language: activeLanguage,
          voiceName: persona.voiceName,
          personaStyle: persona.styleDirective,
          emotion: "natural",
          speed: 1.0,
          pitch: 0,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Unable to load voice preview.");
      }

      if (requestIdRef.current !== currentReqId) {
        return;
      }

      const bytes = base64ToBytes(data.audioBase64);
      const buffer = bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength
      ) as ArrayBuffer;
      const blobUrl = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
      cacheRef.current.set(cacheKey, blobUrl);

      if (audioRef.current) {
        audioRef.current.src = blobUrl;
        audioRef.current.currentTime = 0;
        await audioRef.current.play();
        if (requestIdRef.current === currentReqId) {
          setPlayingPreviewId(persona.id);
        }
      }
    } catch (err: unknown) {
      if (requestIdRef.current === currentReqId) {
        const message =
          err instanceof Error ? err.message : "Failed to play voice preview.";
        setPreviewError(message);
        setPlayingPreviewId(null);
      }
    } finally {
      if (requestIdRef.current === currentReqId) {
        setLoadingPreviewId(null);
      }
    }
  };

  const maleCount = VOICE_PERSONAS.filter((p) => p.gender === "male").length;
  const femaleCount = VOICE_PERSONAS.filter((p) => p.gender === "female").length;

  const filtered = VOICE_PERSONAS.filter((p) =>
    genderFilter === "all" ? true : p.gender === genderFilter
  );

  const activeLangName =
    LANGUAGES.find((l) => l.id === activeLanguage)?.name ?? "English";

  return (
    <section
      id="voice-personas"
      aria-label="Voice Personas"
      className="rounded-xl border border-[#1E2330] bg-[#12151C] p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight text-slate-100">
            Voice Personas
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            {VOICE_PERSONAS.length} studio voices — preview any persona in {activeLangName} before generating.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter voices by gender"
          className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D11] p-1 border border-[#1E2330] self-start sm:self-auto"
        >
          {(
            [
              { id: "all", label: `All (${VOICE_PERSONAS.length})` },
              { id: "male", label: `Male (${maleCount})` },
              { id: "female", label: `Female (${femaleCount})` },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setGenderFilter(option.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                genderFilter === option.id
                  ? "bg-[#1C212E] text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {previewError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span>{previewError}</span>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map((persona) => {
          const isSelected = persona.id === selectedPersonaId;
          const isLoading = loadingPreviewId === persona.id;
          const isPlaying = playingPreviewId === persona.id;

          return (
            <div
              key={persona.id}
              className={`flex flex-col justify-between rounded-lg border p-3.5 transition-colors ${
                isSelected
                  ? "border-amber-500/70 bg-[#181C26]"
                  : "border-[#1E2330] bg-[#0E1117] hover:border-[#2E364A] hover:bg-[#141822]"
              }`}
            >
              <button
                type="button"
                onClick={() => onSelect(persona)}
                aria-pressed={isSelected}
                className="group flex w-full flex-col items-start text-left focus-visible:outline-none"
              >
                <div className="flex w-full items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                        isSelected
                          ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                          : "border-[#232938] bg-[#151922] text-slate-400 group-hover:text-slate-200"
                      }`}
                    >
                      <User className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold text-slate-100 truncate">
                          {persona.name}
                        </span>
                        <span className="text-xs text-slate-500" aria-hidden="true">
                          —
                        </span>
                        <span className="text-xs font-medium text-amber-400/90 truncate">
                          {persona.role}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                        <span className="capitalize">{persona.gender}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{persona.bestFor}</span>
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-slate-950">
                      <Check className="h-3 w-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-slate-400">
                  {persona.description}
                </p>
              </button>

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#1A1F2B] pt-2.5">
                <span className="font-mono-tabular text-[11px] text-slate-500">
                  Voice: {persona.voiceName}
                </span>

                <button
                  type="button"
                  onClick={() => handlePreview(persona)}
                  aria-label={
                    isPlaying
                      ? `Stop ${persona.name} preview`
                      : `Preview ${persona.name} voice in ${activeLangName}`
                  }
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isPlaying
                      ? "border-amber-500 bg-amber-500 text-slate-950"
                      : "border-[#252B3B] bg-[#151924] text-slate-200 hover:border-amber-500/60 hover:text-amber-300"
                  }`}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" />
                      <span>Loading...</span>
                    </>
                  ) : isPlaying ? (
                    <>
                      <Square className="h-2.5 w-2.5 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 fill-current" />
                      <span>Preview</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
