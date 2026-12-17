import React, { useMemo, useState } from "react";
import { AlertCircle, Check, Loader2, Play, Search, Square, User } from "lucide-react";
import {
  LANGUAGES,
  VOICE_PERSONAS,
  type LanguageId,
  type PersonaCategory,
  type VoicePersona,
} from "../data/studioConfig";

interface PersonaSelectorProps {
  selectedPersonaId: string;
  activeLanguage: LanguageId;
  loadingPreviewId: string | null;
  playingPreviewId: string | null;
  previewError: string | null;
  onSelect: (persona: VoicePersona) => void;
  onPreview: (persona: VoicePersona) => void;
}

const LANGUAGE_NAME_MAP: Record<LanguageId, string> = {
  urdu: "Urdu",
  punjabi: "Punjabi",
  hindi: "Hindi",
  english: "English",
};

export const PersonaSelector: React.FC<PersonaSelectorProps> = ({
  selectedPersonaId,
  activeLanguage,
  loadingPreviewId,
  playingPreviewId,
  previewError,
  onSelect,
  onPreview,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<"all" | PersonaCategory>("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "male" | "female">("all");
  const [languageFilter, setLanguageFilter] = useState<"all" | LanguageId>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const punjabiDesiCount = VOICE_PERSONAS.filter(
    (p) => p.category === "punjabi-desi"
  ).length;
  const studioCount = VOICE_PERSONAS.filter(
    (p) => p.category === "studio-broadcast"
  ).length;
  const maleCount = VOICE_PERSONAS.filter((p) => p.gender === "male").length;
  const femaleCount = VOICE_PERSONAS.filter((p) => p.gender === "female").length;

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VOICE_PERSONAS.filter((p) => {
      if (categoryFilter !== "all" && p.category !== categoryFilter) return false;
      if (genderFilter !== "all" && p.gender !== genderFilter) return false;
      if (languageFilter !== "all" && !p.languages.includes(languageFilter)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.voiceName.toLowerCase().includes(q) ||
        p.bestFor.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, genderFilter, languageFilter, searchQuery]);

  const punjabiDesiFiltered = useMemo(
    () => filtered.filter((p) => p.category === "punjabi-desi"),
    [filtered]
  );
  const studioFiltered = useMemo(
    () => filtered.filter((p) => p.category === "studio-broadcast"),
    [filtered]
  );

  const activeLangName =
    LANGUAGES.find((l) => l.id === activeLanguage)?.name ?? "English";

  const renderCard = (persona: VoicePersona) => {
    const isSelected = persona.id === selectedPersonaId;
    const isLoading = loadingPreviewId === persona.id;
    const isPlaying = playingPreviewId === persona.id;
    const specialtyList = persona.languages
      .map((l) => LANGUAGE_NAME_MAP[l])
      .join(", ");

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
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="font-medium text-amber-400/90">{persona.role}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{persona.gender}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{specialtyList}</span>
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
            {persona.voiceName} · {persona.bestFor}
          </span>

          <button
            type="button"
            onClick={() => onPreview(persona)}
            aria-label={
              isPlaying
                ? `Stop ${persona.name} preview`
                : `Preview Voice: ${persona.name} in ${activeLangName}`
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
                <span>Preview Voice</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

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
            Browse Punjabi & Desi accents and studio voices — click Preview Voice to test in {activeLangName}.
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

      {/* Category Filter Tabs: Punjabi & Desi Accents vs Studio & Broadcast */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        <div
          role="group"
          aria-label="Filter voices by category"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1E2330] bg-[#0B0D11] p-1"
        >
          {(
            [
              { id: "all", label: `All Categories (${VOICE_PERSONAS.length})` },
              {
                id: "punjabi-desi",
                label: `Punjabi & Desi Accents (${punjabiDesiCount})`,
              },
              {
                id: "studio-broadcast",
                label: `Studio & Broadcast (${studioCount})`,
              },
            ] as const
          ).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat.id
                  ? "bg-amber-500 text-slate-950 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Language Specialty Filter & Search Toolbar */}
      <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter voices by language specialty"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1E2330] bg-[#0B0D11] p-1"
        >
          <button
            type="button"
            onClick={() => setLanguageFilter("all")}
            className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              languageFilter === "all"
                ? "bg-[#1C212E] text-slate-100"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            All Languages
          </button>
          {LANGUAGES.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setLanguageFilter(lang.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                languageFilter === lang.id
                  ? "bg-amber-500/20 text-amber-300"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {lang.name}
            </button>
          ))}
        </div>

        <div className="relative sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search voice or dialect..."
            aria-label="Search voice personas"
            className="w-full rounded-lg border border-[#1E2330] bg-[#0B0D11] py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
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

      {filtered.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-[#232938] bg-[#0E1117] px-4 py-8 text-center text-xs text-slate-400">
          No voice personas match your current filters.{" "}
          <button
            type="button"
            onClick={() => {
              setCategoryFilter("all");
              setGenderFilter("all");
              setLanguageFilter("all");
              setSearchQuery("");
            }}
            className="ml-1 font-medium text-amber-400 hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {punjabiDesiFiltered.length > 0 && (
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-[#1E2330] pb-2">
                <h3 className="font-display text-sm font-semibold text-amber-400">
                  Punjabi & Desi Accents
                </h3>
                <span className="font-mono-tabular text-xs text-slate-500">
                  {punjabiDesiFiltered.length} voices
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {punjabiDesiFiltered.map(renderCard)}
              </div>
            </div>
          )}

          {studioFiltered.length > 0 && (
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-[#1E2330] pb-2">
                <h3 className="font-display text-sm font-semibold text-slate-200">
                  Studio & Broadcast Voices
                </h3>
                <span className="font-mono-tabular text-xs text-slate-500">
                  {studioFiltered.length} voices
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {studioFiltered.map(renderCard)}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
