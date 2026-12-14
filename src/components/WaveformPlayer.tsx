import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  base64ToBytes,
  downloadMp3File,
  downloadWavFile,
  extractWaveformPeaks,
  formatDuration,
  sanitizeFilename,
} from "../utils/audioExport";
import type { GeneratedAudioItem } from "../utils/historyDb";
import { LANGUAGES, EMOTIONS } from "../data/studioConfig";

interface WaveformPlayerProps {
  track: GeneratedAudioItem | null;
  autoPlaySignal: number;
  isGenerating: boolean;
  onPlayStateChange?: (playing: boolean) => void;
}

export const WaveformPlayer: React.FC<WaveformPlayerProps> = ({
  track,
  autoPlaySignal,
  isGenerating,
  onPlayStateChange,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [hoverProgress, setHoverProgress] = useState<number | null>(null);
  const [exportingMp3, setExportingMp3] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const peaks = useMemo(() => {
    if (!track?.audioBase64) return [];
    return extractWaveformPeaks(track.audioBase64, 88);
  }, [track?.audioBase64]);

  const audioUrl = useMemo(() => {
    if (!track?.audioBase64) return null;
    const bytes = base64ToBytes(track.audioBase64);
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    const blob = new Blob([buffer], { type: "audio/wav" });
    return URL.createObjectURL(blob);
  }, [track?.audioBase64]);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(0);
    setIsPlaying(false);
    setDuration(track?.durationSeconds ?? 0);

    if (audioUrl && autoPlaySignal > 0) {
      audio.currentTime = 0;
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  }, [audioUrl, autoPlaySignal, track?.durationSeconds]);

  useEffect(() => {
    onPlayStateChange?.(isPlaying);
  }, [isPlaying, onPlayStateChange]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Draw crisp high-DPI waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.floor(rect.width);
      if (width <= 0) return;
      const height = 72;
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.round(width * dpr);
      const targetH = Math.round(height * dpr);

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const bars = peaks.length > 0 ? peaks : Array.from({ length: 88 }, (_, i) => 0.14 + Math.sin(i * 0.4) * 0.06);
      const count = bars.length;
      const gap = 3;
      const barWidth = Math.max(2, (width - gap * (count - 1)) / count);
      const totalDuration = duration || track?.durationSeconds || 1;
      const progress = track ? Math.min(1, Math.max(0, currentTime / totalDuration)) : 0;

      for (let i = 0; i < count; i++) {
        const barRatio = (i + 0.5) / count;
        const amplitude = bars[i];
        const barHeight = Math.max(4, amplitude * (height - 12));
        const x = i * (barWidth + gap);
        const y = (height - barHeight) / 2;

        if (!track) {
          ctx.fillStyle = "#1E2430";
        } else if (barRatio <= progress) {
          ctx.fillStyle = "#F59E0B";
        } else if (hoverProgress !== null && barRatio <= hoverProgress) {
          ctx.fillStyle = "#6B7280";
        } else {
          ctx.fillStyle = "#2A3140";
        }

        const radius = Math.min(barWidth / 2, 2);
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, radius);
        ctx.fill();
      }
    };

    const scheduleDraw = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(draw);
    };

    draw();
    const observer = new ResizeObserver(scheduleDraw);
    observer.observe(container);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [peaks, currentTime, duration, hoverProgress, track]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const skipBy = (delta: number) => {
    const audio = audioRef.current;
    if (!audio || !track) return;
    const maxTime = audio.duration || duration || track.durationSeconds;
    audio.currentTime = Math.min(maxTime, Math.max(0, audio.currentTime + delta));
    setCurrentTime(audio.currentTime);
  };

  const seekFromClientX = (clientX: number) => {
    const container = containerRef.current;
    const audio = audioRef.current;
    if (!container || !audio || !track) return;
    const rect = container.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const maxTime = audio.duration || duration || track.durationSeconds;
    audio.currentTime = ratio * maxTime;
    setCurrentTime(audio.currentTime);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!track) return;
    setIsScrubbing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container || !track) return;
    const rect = container.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    setHoverProgress(ratio);
    if (isScrubbing) {
      seekFromClientX(e.clientX);
    }
  };

  const handlePointerUp = () => {
    setIsScrubbing(false);
  };

  const handleDownloadWav = () => {
    if (!track) return;
    const base = `${sanitizeFilename(track.text)}-${track.personaName.toLowerCase()}`;
    downloadWavFile(track.audioBase64, base);
  };

  const handleDownloadMp3 = () => {
    if (!track || exportingMp3) return;
    setExportingMp3(true);
    const base = `${sanitizeFilename(track.text)}-${track.personaName.toLowerCase()}`;
    setTimeout(() => {
      try {
        downloadMp3File(track.audioBase64, base);
      } finally {
        setExportingMp3(false);
      }
    }, 16);
  };

  const languageLabel = track
    ? LANGUAGES.find((l) => l.id === track.language)?.name ?? track.language
    : "";
  const emotionLabel = track
    ? EMOTIONS.find((e) => e.id === track.emotion)?.label ?? track.emotion
    : "";
  const totalSeconds = duration || track?.durationSeconds || 0;

  return (
    <section
      aria-label="Audio Player"
      className="rounded-xl border border-[#1E2330] bg-[#12151C] p-5"
    >
      <audio
        ref={audioRef}
        src={audioUrl ?? undefined}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration) && e.currentTarget.duration > 0) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Top row: Track Metadata & Download Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {isGenerating ? (
            <div className="flex items-center gap-2.5 text-sm font-medium text-amber-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Synthesizing studio voiceover...</span>
            </div>
          ) : track ? (
            <>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-medium text-slate-200">
                  {track.personaName} · {track.personaRole}
                </span>
                <span aria-hidden="true">·</span>
                <span>{languageLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{emotionLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{track.speed.toFixed(2)}x</span>
              </div>
              <p
                dir="auto"
                className="mt-1 truncate text-sm text-slate-300"
              >
                {track.text}
              </p>
            </>
          ) : (
            <div className="text-sm text-slate-400">
              No voiceover loaded yet — write a script and generate audio to preview and export.
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={!track || isGenerating}
            onClick={handleDownloadWav}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#282F40] bg-[#181C26] px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-[#1F2532] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>WAV</span>
          </button>
          <button
            type="button"
            disabled={!track || isGenerating || exportingMp3}
            onClick={handleDownloadMp3}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {exportingMp3 ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Download className="h-3.5 w-3.5" />
            )}
            <span>Download MP3</span>
          </button>
        </div>
      </div>

      {/* Waveform Scrubber */}
      <div className="mt-4 flex items-center gap-4">
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => skipBy(-5)}
            disabled={!track || isGenerating}
            aria-label="Rewind 5 seconds"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#1C212E] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={togglePlay}
            disabled={!track || isGenerating}
            aria-label={isPlaying ? "Pause audio" : "Play audio"}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500 text-slate-950 transition-transform hover:bg-amber-400 active:scale-95 disabled:cursor-not-allowed disabled:bg-[#232938] disabled:text-slate-500"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 translate-x-0.5 fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={() => skipBy(5)}
            disabled={!track || isGenerating}
            aria-label="Forward 5 seconds"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#1C212E] hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>

        <div
          ref={containerRef}
          role="slider"
          aria-label="Audio timeline"
          aria-valuemin={0}
          aria-valuemax={Math.round(totalSeconds)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={track ? 0 : -1}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            setHoverProgress(null);
            setIsScrubbing(false);
          }}
          className={`relative h-[72px] min-w-0 flex-1 select-none ${
            track ? "cursor-pointer" : "cursor-default"
          }`}
        >
          <canvas ref={canvasRef} className="block h-[72px] w-full" />
        </div>

        <div className="hidden items-center gap-3 sm:flex shrink-0">
          <div className="font-mono-tabular text-xs text-slate-300">
            <span>{formatDuration(currentTime)}</span>
            <span className="mx-1 text-slate-600">/</span>
            <span className="text-slate-400">{formatDuration(totalSeconds)}</span>
          </div>

          <div className="flex items-center gap-1.5 pl-1 border-l border-[#1E2330]">
            <button
              type="button"
              onClick={() => setIsMuted((m) => !m)}
              aria-label={isMuted ? "Unmute" : "Mute"}
              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-[#1C212E] hover:text-slate-200"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              aria-label="Playback volume"
              className="studio-slider w-16"
            />
          </div>
        </div>
      </div>

      {/* Mobile timestamp readout */}
      <div className="mt-2 flex items-center justify-between text-xs font-mono-tabular text-slate-400 sm:hidden">
        <span>{formatDuration(currentTime)}</span>
        <span>{formatDuration(totalSeconds)}</span>
      </div>
    </section>
  );
};
