import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageId, VoicePersona } from "../data/studioConfig";
import { base64ToBytes } from "../utils/audioExport";
import { synthesizeSpeech } from "../utils/ttsClient";

export function useVoicePreview() {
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

  const stopPreview = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setPlayingPreviewId(null);
    setLoadingPreviewId(null);
  }, []);

  const togglePreview = useCallback(
    async (persona: VoicePersona, language: LanguageId) => {
      setPreviewError(null);

      if (playingPreviewId === persona.id || loadingPreviewId === persona.id) {
        stopPreview();
        return;
      }

      stopPreview();
      const currentReqId = requestIdRef.current;
      const cacheKey = `${persona.id}:${language}`;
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
        const data = await synthesizeSpeech({
          text: persona.previewLine[language],
          language,
          voiceName: persona.voiceName,
          personaStyle: persona.styleDirective,
          emotion: "natural",
          speed: 1.0,
          pitch: 0,
        });

        if (requestIdRef.current !== currentReqId) {
          return;
        }

        const bytes = base64ToBytes(data.audioBase64);
        const buffer = bytes.buffer.slice(
          bytes.byteOffset,
          bytes.byteOffset + bytes.byteLength
        ) as ArrayBuffer;
        const blobUrl = URL.createObjectURL(
          new Blob([buffer], { type: "audio/wav" })
        );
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
            err instanceof Error
              ? err.message
              : "Failed to play voice preview.";
          setPreviewError(message);
          setPlayingPreviewId(null);
        }
      } finally {
        if (requestIdRef.current === currentReqId) {
          setLoadingPreviewId(null);
        }
      }
    },
    [loadingPreviewId, playingPreviewId, stopPreview]
  );

  return {
    loadingPreviewId,
    playingPreviewId,
    previewError,
    togglePreview,
    stopPreview,
    clearPreviewError: () => setPreviewError(null),
  };
}
