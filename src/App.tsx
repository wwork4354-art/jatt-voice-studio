import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Eraser,
  Loader2,
  Mic,
  RotateCcw,
} from "lucide-react";
import {
  EMOTIONS,
  LANGUAGES,
  MAX_SCRIPT_CHARS,
  SAMPLE_SCRIPTS,
  VOICE_PERSONAS,
  type EmotionId,
  type LanguageId,
  type SampleScript,
  type VoicePersona,
} from "./data/studioConfig";
import { WaveformPlayer } from "./components/WaveformPlayer";
import { PersonaSelector } from "./components/PersonaSelector";
import { VoiceSelectorDropdown } from "./components/VoiceSelectorDropdown";
import { HistoryPanel } from "./components/HistoryPanel";
import {
  clearAllHistoryItems,
  deleteHistoryItem,
  loadHistoryItems,
  saveHistoryItem,
  type GeneratedAudioItem,
} from "./utils/historyDb";
import { synthesizeSpeech } from "./utils/ttsClient";
import { useVoicePreview } from "./hooks/useVoicePreview";

function containsUrduScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F]/.test(text);
}

function estimateSpeakingSeconds(text: string, speed: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  // Average conversational narration is ~135 words per minute (~2.25 words/sec)
  return Math.max(1, Math.round(words / (2.25 * speed)));
}

export default function App() {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [language, setLanguage] = useState<LanguageId>("urdu");
  const [script, setScript] = useState<string>(SAMPLE_SCRIPTS[0].text);
  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(
    SAMPLE_SCRIPTS[0].recommendedPersonaId
  );
  const [emotion, setEmotion] = useState<EmotionId>(
    SAMPLE_SCRIPTS[0].recommendedEmotion
  );
  const [speed, setSpeed] = useState<number>(1.0);
  const [pitch, setPitch] = useState<number>(0);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);

  const [history, setHistory] = useState<GeneratedAudioItem[]>([]);
  const [activeTrack, setActiveTrack] = useState<GeneratedAudioItem | null>(null);
  const [autoPlaySignal, setAutoPlaySignal] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const {
    loadingPreviewId,
    playingPreviewId,
    previewError,
    togglePreview,
    stopPreview,
  } = useVoicePreview();

  useEffect(() => {
    loadHistoryItems().then((items) => {
      setHistory(items);
      if (items.length > 0) {
        setActiveTrack((prev) => prev ?? items[0]);
      }
    });
  }, []);

  const currentLanguage = useMemo(
    () => LANGUAGES.find((l) => l.id === language) ?? LANGUAGES[0],
    [language]
  );

  const selectedPersona = useMemo(
    () =>
      VOICE_PERSONAS.find((p) => p.id === selectedPersonaId) ?? VOICE_PERSONAS[0],
    [selectedPersonaId]
  );

  const currentEmotion = useMemo(
    () => EMOTIONS.find((e) => e.id === emotion) ?? EMOTIONS[0],
    [emotion]
  );

  const isRtl =
    language === "urdu" || (script.trim().length > 0 && containsUrduScript(script));

  const charCount = script.length;
  const wordCount = useMemo(
    () => script.trim().split(/\s+/).filter(Boolean).length,
    [script]
  );
  const estimatedSeconds = useMemo(
    () => estimateSpeakingSeconds(script, speed),
    [script, speed]
  );

  const handleLoadSample = useCallback((sample: SampleScript) => {
    setLanguage(sample.language);
    setScript(sample.text);
    setSelectedPersonaId(sample.recommendedPersonaId);
    setEmotion(sample.recommendedEmotion);
    setErrorMsg(null);
  }, []);

  const handleNewScript = () => {
    setScript("");
    setErrorMsg(null);
    textareaRef.current?.focus();
  };

  const handleCopyScript = async () => {
    if (!script.trim()) return;
    try {
      await navigator.clipboard.writeText(script);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1600);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleGenerate = async () => {
    const trimmed = script.trim();
    if (!trimmed) {
      setErrorMsg("Enter a script or load a sample before generating audio.");
      textareaRef.current?.focus();
      return;
    }
    if (trimmed.length > MAX_SCRIPT_CHARS) {
      setErrorMsg(`Please keep scripts under ${MAX_SCRIPT_CHARS.toLocaleString()} characters.`);
      return;
    }

    stopPreview();
    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const data = await synthesizeSpeech({
        text: trimmed,
        language,
        voiceName: selectedPersona.voiceName,
        personaStyle: selectedPersona.styleDirective,
        emotion,
        speed,
        pitch,
      });

      const newItem: GeneratedAudioItem = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        text: trimmed,
        language,
        personaId: selectedPersona.id,
        personaName: selectedPersona.name,
        personaRole: selectedPersona.role,
        emotion,
        speed,
        pitch,
        durationSeconds: Number(data.durationSeconds) || estimatedSeconds || 4,
        createdAt: Date.now(),
        audioBase64: data.audioBase64,
      };

      await saveHistoryItem(newItem);
      setHistory((prev) => [newItem, ...prev.filter((i) => i.id !== newItem.id)].slice(0, 30));
      setActiveTrack(newItem);
      setAutoPlaySignal((n) => n + 1);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while generating speech.";
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSelectAndPlayHistory = (item: GeneratedAudioItem) => {
    setActiveTrack(item);
    setAutoPlaySignal((n) => n + 1);
  };

  const handleDeleteHistory = async (id: string) => {
    await deleteHistoryItem(id);
    setHistory((prev) => prev.filter((item) => item.id !== id));
    if (activeTrack?.id === id) {
      setActiveTrack(null);
      setIsPlaying(false);
    }
  };

  const handleClearHistory = async () => {
    await clearAllHistoryItems();
    setHistory([]);
    setActiveTrack(null);
    setIsPlaying(false);
  };

  const handleSelectPersona = (persona: VoicePersona) => {
    setSelectedPersonaId(persona.id);
  };

  return (
    <div className="min-h-screen bg-[#0B0D11] text-[#F3F4F6]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-[#1A1F2B] bg-[#0B0D11]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <a
            href="#script-editor"
            className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
          >
            Awaz Studio
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            <a
              href="#script-editor"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Script Editor
            </a>
            <a
              href="#voice-personas"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Voice Personas
            </a>
            <a
              href="#recent-audios"
              className="hover:text-slate-100 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Recent Audios
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleNewScript}
              className="rounded-lg border border-[#262C3B] bg-[#141821] px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              New Script
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1360px] px-5 py-6 sm:px-8 lg:py-8">
        {/* Studio Intro Strip */}
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-100 sm:text-[28px] text-balance">
              Multilingual AI Voiceover Studio
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Generate natural human voiceovers in Urdu, Punjabi, Hindi, and English with expressive studio personas.
            </p>
          </div>
        </div>

        {/* Main 2-column Studio Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Primary Column */}
          <div className="space-y-6 lg:col-span-7 xl:col-span-8">
            {/* Script Editor Panel */}
            <section
              id="script-editor"
              aria-label="Script Composer"
              className="rounded-xl border border-[#1E2330] bg-[#12151C] p-5"
            >
              {/* Language Selector & Sample Scripts Toolbar */}
              <div className="flex flex-col gap-3 border-b border-[#1E2330] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label="Voiceover Language"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#1E2330] bg-[#0B0D11] p-1"
                >
                  {LANGUAGES.map((lang) => {
                    const active = lang.id === language;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setLanguage(lang.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? "bg-amber-500 text-slate-950 font-semibold"
                            : "text-slate-400 hover:text-slate-100"
                        }`}
                      >
                        {lang.name}
                        <span
                          className={`ml-1.5 text-[11px] ${
                            active ? "text-slate-900/80" : "text-slate-500"
                          }`}
                        >
                          {lang.nativeName}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    disabled={!script.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#242A38] bg-[#161A24] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    {copiedScript ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-slate-400" />
                    )}
                    <span>{copiedScript ? "Copied" : "Copy"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNewScript}
                    disabled={!script}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#242A38] bg-[#161A24] px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    <Eraser className="h-3.5 w-3.5 text-slate-400" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Quick Sample Script Presets */}
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500 mr-1">
                  Samples:
                </span>
                {SAMPLE_SCRIPTS.map((sample) => {
                  const isCurrentSample = script.trim() === sample.text.trim();
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleLoadSample(sample)}
                      className={`rounded-md border px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                        isCurrentSample
                          ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                          : "border-[#222836] bg-[#0E1117] text-slate-300 hover:border-[#343C50] hover:text-white"
                      }`}
                    >
                      {sample.title}
                    </button>
                  );
                })}
              </div>

              {/* Large Script Textarea */}
              <div className="mt-4">
                <label htmlFor="voiceover-script" className="sr-only">
                  Voiceover Script
                </label>
                <textarea
                  ref={textareaRef}
                  id="voiceover-script"
                  dir={isRtl ? "rtl" : "ltr"}
                  value={script}
                  maxLength={MAX_SCRIPT_CHARS}
                  onChange={(e) => {
                    setScript(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={currentLanguage.placeholder}
                  rows={7}
                  className={`w-full resize-y rounded-lg border border-[#1E2330] bg-[#0B0D11] p-4 text-slate-100 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none min-h-[210px] ${
                    isRtl ? "font-urdu text-lg text-right" : "text-[15px] leading-relaxed"
                  }`}
                />
              </div>

              {/* Error Alert */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Bottom Bar: Character Counter & Primary Generate CTA */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400 font-mono-tabular">
                  <span
                    className={
                      charCount >= MAX_SCRIPT_CHARS
                        ? "text-amber-400 font-medium"
                        : "text-slate-300"
                    }
                  >
                    {charCount.toLocaleString()} / {MAX_SCRIPT_CHARS.toLocaleString()} chars
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{wordCount} words</span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>~{estimatedSeconds}s est.</span>
                </div>

                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating || !script.trim()}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Generating Audio...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" />
                      <span>Generate Voiceover</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            {/* Interactive Waveform Audio Player */}
            <WaveformPlayer
              track={activeTrack}
              autoPlaySignal={autoPlaySignal}
              isGenerating={isGenerating}
              onPlayStateChange={setIsPlaying}
            />

            {/* Male & Female Voice Personas */}
            <PersonaSelector
              selectedPersonaId={selectedPersonaId}
              activeLanguage={language}
              loadingPreviewId={loadingPreviewId}
              playingPreviewId={playingPreviewId}
              previewError={previewError}
              onSelect={handleSelectPersona}
              onPreview={(persona) => togglePreview(persona, language)}
            />
          </div>

          {/* Right Controls & History Column */}
          <aside className="space-y-6 lg:col-span-5 xl:col-span-4">
            {/* Emotion, Speed & Pitch Controls */}
            <section
              aria-label="Tone and Delivery Controls"
              className="rounded-xl border border-[#1E2330] bg-[#12151C] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-semibold tracking-tight text-slate-100">
                  Tone & Delivery
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEmotion("natural");
                    setSpeed(1.0);
                    setPitch(0);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-200 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>

              {/* Active Voice Summary */}
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                <span className="font-medium text-amber-400">
                  {selectedPersona.name} ({selectedPersona.role})
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentLanguage.name}</span>
                <span aria-hidden="true">·</span>
                <span>{currentEmotion.label}</span>
              </div>

              {/* Voice Selector Dropdown right above Emotion & Style */}
              <VoiceSelectorDropdown
                selectedPersona={selectedPersona}
                activeLanguage={language}
                loadingPreviewId={loadingPreviewId}
                playingPreviewId={playingPreviewId}
                previewError={previewError}
                onSelect={handleSelectPersona}
                onPreview={(persona) => togglePreview(persona, language)}
              />

              {/* Emotion Selector */}
              <div className="mt-5 border-t border-[#1E2330] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    Emotion & Style
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {currentEmotion.hint}
                  </span>
                </div>
                <div
                  role="group"
                  aria-label="Emotion tone"
                  className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-3"
                >
                  {EMOTIONS.map((item) => {
                    const active = item.id === emotion;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setEmotion(item.id)}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? "border-amber-500/70 bg-amber-500/15 text-amber-300"
                            : "border-[#1E2330] bg-[#0B0D11] text-slate-400 hover:border-[#2E364A] hover:text-slate-200"
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Speed & Pitch Sliders */}
              <div className="mt-5 space-y-4 border-t border-[#1E2330] pt-4">
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="speed-slider" className="font-medium text-slate-300">
                      Speaking Speed
                    </label>
                    <span className="font-mono-tabular font-medium text-amber-400">
                      {speed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    id="speed-slider"
                    type="range"
                    min={0.75}
                    max={1.5}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="studio-slider mt-2 w-full"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-500 font-mono-tabular">
                    <span>0.75x Slower</span>
                    <span>1.00x</span>
                    <span>1.50x Faster</span>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="pitch-slider" className="font-medium text-slate-300">
                      Vocal Pitch
                    </label>
                    <span className="font-mono-tabular font-medium text-amber-400">
                      {pitch > 0 ? `+${pitch}` : pitch} st
                    </span>
                  </div>
                  <input
                    id="pitch-slider"
                    type="range"
                    min={-6}
                    max={6}
                    step={1}
                    value={pitch}
                    onChange={(e) => setPitch(Number(e.target.value))}
                    className="studio-slider mt-2 w-full"
                  />
                  <div className="mt-1 flex justify-between text-[11px] text-slate-500 font-mono-tabular">
                    <span>-6 Deeper</span>
                    <span>0 Natural</span>
                    <span>+6 Brighter</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Recent Generated Audios History Panel */}
            <HistoryPanel
              items={history}
              activeTrackId={activeTrack?.id ?? null}
              isPlaying={isPlaying}
              onSelectAndPlay={handleSelectAndPlayHistory}
              onDeleteItem={handleDeleteHistory}
              onClearAll={handleClearHistory}
              onLoadSample={() => {
                handleLoadSample(SAMPLE_SCRIPTS[0]);
                textareaRef.current?.focus();
              }}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
