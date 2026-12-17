import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
  Play,
  Square,
  User,
} from "lucide-react";
import {
  LANGUAGES,
  VOICE_PERSONAS,
  type LanguageId,
  type VoicePersona,
} from "../data/studioConfig";

interface VoiceSelectorDropdownProps {
  selectedPersona: VoicePersona;
  activeLanguage: LanguageId;
  loadingPreviewId: string | null;
  playingPreviewId: string | null;
  previewError: string | null;
  onSelect: (persona: VoicePersona) => void;
  onPreview: (persona: VoicePersona) => void;
}

type DropdownFilter = "all" | "punjabi-desi" | "male" | "female";

export const VoiceSelectorDropdown: React.FC<VoiceSelectorDropdownProps> = ({
  selectedPersona,
  activeLanguage,
  loadingPreviewId,
  playingPreviewId,
  previewError,
  onSelect,
  onPreview,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<DropdownFilter>("all");
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const activeLangName =
    LANGUAGES.find((l) => l.id === activeLanguage)?.name ?? "English";

  const filteredVoices = VOICE_PERSONAS.filter((p) => {
    if (filter === "punjabi-desi") return p.category === "punjabi-desi";
    if (filter === "male") return p.gender === "male";
    if (filter === "female") return p.gender === "female";
    return true;
  });

  const punjabiDesiVoices = filteredVoices.filter(
    (p) => p.category === "punjabi-desi"
  );
  const studioBroadcastVoices = filteredVoices.filter(
    (p) => p.category === "studio-broadcast"
  );

  const isCurrentLoading = loadingPreviewId === selectedPersona.id;
  const isCurrentPlaying = playingPreviewId === selectedPersona.id;

  const renderVoiceRow = (persona: VoicePersona) => {
    const isSelected = persona.id === selectedPersona.id;
    const isLoading = loadingPreviewId === persona.id;
    const isPlaying = playingPreviewId === persona.id;

    return (
      <div
        key={persona.id}
        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
          isSelected
            ? "border-amber-500/60 bg-[#1A1F2C]"
            : "border-transparent hover:border-[#242B3D] hover:bg-[#161B26]"
        }`}
      >
        <button
          type="button"
          role="option"
          aria-selected={isSelected}
          onClick={() => {
            onSelect(persona);
            setIsOpen(false);
          }}
          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        >
          <span
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
              isSelected
                ? "bg-amber-500 text-slate-950"
                : "bg-[#1B202C] text-slate-400"
            }`}
          >
            {isSelected ? (
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            ) : (
              <User className="h-3.5 w-3.5" />
            )}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-slate-100">
                {persona.name}
              </span>
            </div>
            <div className="truncate text-[11px] text-slate-400">
              <span className="text-amber-400/90">{persona.role}</span> ·{" "}
              <span className="capitalize">{persona.gender}</span> ·{" "}
              {persona.voiceName}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onPreview(persona);
          }}
          aria-label={
            isPlaying
              ? `Stop ${persona.name} preview`
              : `Preview Voice ${persona.name}`
          }
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
            isPlaying
              ? "border-amber-500 bg-amber-500 text-slate-950"
              : "border-[#283044] bg-[#0F131B] text-slate-300 hover:border-amber-500/60 hover:text-amber-300"
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Loading</span>
            </>
          ) : isPlaying ? (
            <>
              <Square className="h-2.5 w-2.5 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="h-2.5 w-2.5 fill-current" />
              <span>Preview Voice</span>
            </>
          )}
        </button>
      </div>
    );
  };

  return (
    <div ref={wrapperRef} className="relative mt-4">
      <div className="flex items-center justify-between gap-2">
        <label
          id="voice-selector-label"
          className="text-xs font-medium text-slate-300"
        >
          Voice Selector
        </label>
        <span className="text-[11px] text-slate-400">
          Previews in {activeLangName}
        </span>
      </div>

      <div className="mt-2 flex items-stretch gap-2">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-labelledby="voice-selector-label"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors ${
            isOpen
              ? "border-amber-500/70 bg-[#151923]"
              : "border-[#1E2330] bg-[#0B0D11] hover:border-[#2E364A]"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-amber-500/35 bg-amber-500/15 text-amber-400">
              <User className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-slate-100">
                {selectedPersona.name}
              </div>
              <div className="truncate text-[11px] text-slate-400">
                {selectedPersona.category === "punjabi-desi"
                  ? "Punjabi & Desi Accents"
                  : "Studio & Broadcast"}{" "}
                · <span className="capitalize">{selectedPersona.gender}</span> ·{" "}
                {selectedPersona.voiceName}
              </div>
            </div>
          </div>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
              isOpen ? "rotate-180 text-amber-400" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => onPreview(selectedPersona)}
          aria-label={
            isCurrentPlaying
              ? `Stop ${selectedPersona.name} preview`
              : `Preview Voice: ${selectedPersona.name}`
          }
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            isCurrentPlaying
              ? "border-amber-500 bg-amber-500 text-slate-950"
              : "border-[#252C3D] bg-[#161B26] text-slate-200 hover:border-amber-500/60 hover:text-amber-300"
          }`}
        >
          {isCurrentLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Loading...</span>
            </>
          ) : isCurrentPlaying ? (
            <>
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Preview Voice</span>
            </>
          )}
        </button>
      </div>

      {previewError && (
        <div
          role="alert"
          className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
          <span>{previewError}</span>
        </div>
      )}

      {isOpen && (
        <div
          role="listbox"
          aria-labelledby="voice-selector-label"
          className="absolute left-0 right-0 z-40 mt-2 rounded-xl border border-[#283044] bg-[#121620] p-2.5 shadow-2xl"
        >
          <div className="flex flex-wrap items-center gap-1 border-b border-[#1E2330] pb-2 mb-2">
            {(
              [
                { id: "all", label: `All (${VOICE_PERSONAS.length})` },
                { id: "punjabi-desi", label: "Punjabi & Desi Accents" },
                { id: "male", label: "Male" },
                { id: "female", label: "Female" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === option.id
                    ? "bg-amber-500/20 text-amber-300"
                    : "bg-[#0B0D11] text-slate-400 hover:text-slate-200"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
            {punjabiDesiVoices.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-[11px] font-semibold text-amber-400/90">
                  Punjabi & Desi Accents
                </div>
                <div className="space-y-1">
                  {punjabiDesiVoices.map(renderVoiceRow)}
                </div>
              </div>
            )}

            {studioBroadcastVoices.length > 0 && (
              <div>
                <div className="px-2 pb-1 text-[11px] font-semibold text-slate-400">
                  Studio & Broadcast Voices
                </div>
                <div className="space-y-1">
                  {studioBroadcastVoices.map(renderVoiceRow)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
