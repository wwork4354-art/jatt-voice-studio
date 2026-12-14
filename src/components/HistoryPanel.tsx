import React, { useMemo, useState } from "react";
import { Download, Pause, Play, Search, Trash2, Volume2 } from "lucide-react";
import { EMOTIONS, LANGUAGES } from "../data/studioConfig";
import {
  downloadMp3File,
  downloadWavFile,
  formatDuration,
  sanitizeFilename,
} from "../utils/audioExport";
import type { GeneratedAudioItem } from "../utils/historyDb";

interface HistoryPanelProps {
  items: GeneratedAudioItem[];
  activeTrackId: string | null;
  isPlaying: boolean;
  onSelectAndPlay: (item: GeneratedAudioItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  onLoadSample: () => void;
}

function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  items,
  activeTrackId,
  isPlaying,
  onSelectAndPlay,
  onDeleteItem,
  onClearAll,
  onLoadSample,
}) => {
  const [query, setQuery] = useState("");
  const [exportingId, setExportingId] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.text.toLowerCase().includes(q) ||
        item.personaName.toLowerCase().includes(q) ||
        item.language.toLowerCase().includes(q) ||
        item.emotion.toLowerCase().includes(q)
    );
  }, [items, query]);

  const handleMp3Download = (item: GeneratedAudioItem) => {
    if (exportingId) return;
    setExportingId(item.id);
    const base = `${sanitizeFilename(item.text)}-${item.personaName.toLowerCase()}`;
    setTimeout(() => {
      try {
        downloadMp3File(item.audioBase64, base);
      } finally {
        setExportingId(null);
      }
    }, 16);
  };

  const handleWavDownload = (item: GeneratedAudioItem) => {
    const base = `${sanitizeFilename(item.text)}-${item.personaName.toLowerCase()}`;
    downloadWavFile(item.audioBase64, base);
  };

  return (
    <section
      id="recent-audios"
      aria-label="Recent Audio History"
      className="rounded-xl border border-[#1E2330] bg-[#12151C] p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-base font-semibold tracking-tight text-slate-100">
            Recent Audios
          </h2>
          {items.length > 0 && (
            <span className="font-mono-tabular text-xs text-slate-400">
              ({items.length})
            </span>
          )}
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-slate-400 transition-colors hover:text-rose-400 whitespace-nowrap shrink-0"
          >
            Clear All
          </button>
        )}
      </div>

      {items.length > 0 && (
        <div className="relative mt-3">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by script, voice, or language..."
            aria-label="Filter recent audios"
            className="w-full rounded-lg border border-[#1E2330] bg-[#0B0D11] py-2 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none"
          />
        </div>
      )}

      {items.length === 0 ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-lg border border-dashed border-[#232938] bg-[#0E1117] px-4 py-10 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#171C26] text-slate-400">
            <Volume2 className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-medium text-slate-200">
            No generated voiceovers yet
          </p>
          <p className="mt-1 max-w-[26ch] text-xs leading-relaxed text-slate-400">
            Your generated Urdu, Punjabi, Hindi, and English recordings are saved here for instant replay and download.
          </p>
          <button
            type="button"
            onClick={onLoadSample}
            className="mt-4 rounded-lg border border-[#282F40] bg-[#181C26] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-amber-500/60 hover:text-amber-300 whitespace-nowrap shrink-0"
          >
            Load Sample Script
          </button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="mt-4 py-8 text-center text-xs text-slate-400">
          No recordings match "{query}".
        </div>
      ) : (
        <ul className="mt-3 divide-y divide-[#1E2330] max-h-[540px] overflow-y-auto pr-1">
          {filteredItems.map((item) => {
            const isCurrent = item.id === activeTrackId;
            const isItemPlaying = isCurrent && isPlaying;
            const langName =
              LANGUAGES.find((l) => l.id === item.language)?.name ?? item.language;
            const emotionName =
              EMOTIONS.find((e) => e.id === item.emotion)?.label ?? item.emotion;

            return (
              <li
                key={item.id}
                className={`py-3.5 first:pt-2 last:pb-1 transition-colors ${
                  isCurrent ? "bg-amber-500/[0.03]" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectAndPlay(item)}
                    aria-label={isItemPlaying ? "Pause recording" : "Play recording"}
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isCurrent
                        ? "border-amber-500 bg-amber-500 text-slate-950"
                        : "border-[#282F40] bg-[#181C26] text-slate-200 hover:border-amber-500/70 hover:text-amber-400"
                    }`}
                  >
                    {isItemPlaying ? (
                      <Pause className="h-3.5 w-3.5 fill-current" />
                    ) : (
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-current" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      dir="auto"
                      className="line-clamp-2 text-xs leading-relaxed text-slate-200"
                    >
                      {item.text}
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-400">
                      <span className="font-medium text-slate-300">
                        {item.personaName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{langName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{emotionName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {formatDuration(item.durationSeconds)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(item.createdAt)}</span>
                    </div>

                    <div className="mt-2.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleWavDownload(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#242B3B] bg-[#161A24] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3 w-3 text-slate-400" />
                        <span>WAV</span>
                      </button>
                      <button
                        type="button"
                        disabled={exportingId === item.id}
                        onClick={() => handleMp3Download(item)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#242B3B] bg-[#161A24] px-2.5 py-1 text-[11px] font-medium text-amber-400 transition-colors hover:border-amber-500/60 hover:bg-amber-500/10 disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Download className="h-3 w-3" />
                        <span>{exportingId === item.id ? "Encoding..." : "MP3"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label="Delete recording"
                        className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-[#1C212E] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
