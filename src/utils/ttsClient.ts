import { GoogleGenAI } from "@google/genai";
import { base64ToBytes, parseWavHeader } from "./audioExport";

const ALLOWED_VOICES = new Set([
  "Charon",
  "Puck",
  "Fenrir",
  "Orus",
  "Umbriel",
  "Enceladus",
  "Zephyr",
  "Kore",
  "Aoede",
  "Leda",
  "Sulafat",
  "Gacrux",
]);

const LANGUAGE_GUIDANCE: Record<string, string> = {
  urdu: "Speak as a native Pakistani Urdu voiceover artist from Lahore or Karachi. Use authentic Urdu phonology with crisp retroflex consonants (ٹ، ڈ، ڑ), natural aspirated stops (پھ، تھ، کھ), accurate uvular ق and velar خ/غ articulation, soft nasalized noon-ghunna (ں), and smooth classical Urdu intonation and sentence rhythm without any Western accent.",
  punjabi: "Speak as a native Punjabi speaker from Punjab with warm, expressive Punjabi intonation and natural tonal contour. Articulate double (geminate) consonants, retroflex sounds (ਟ, ਡ, ੜ), and aspirated consonants naturally, maintaining grounded Punjabi rhythm and conversational warmth without sounding stiff or anglicized.",
  hindi: "Speak as a native standard Hindi voiceover artist with crisp Devanagari articulation, natural aspirated and retroflex consonants, authentic spoken schwa cadence, and balanced broadcast flow.",
  english: "Speak in fluent, natural South Asian or international studio English with warm vocal presence, crisp consonant clarity, and authentic conversational pacing.",
};

const EMOTION_GUIDANCE: Record<string, string> = {
  natural: "Natural, conversational, balanced, and authentic delivery.",
  happy: "Warm, cheerful, smiling, upbeat, and joyful vocal energy.",
  sad: "Soft, melancholic, reflective, gentle, and emotionally tender tone.",
  serious: "Composed, authoritative, focused, steady, and earnest delivery.",
  dramatic: "Theatrical, cinematic, intense, expressive, with compelling pauses and gravitas.",
};

function describeSpeed(speed: number): string {
  if (speed <= 0.8) return "Speak noticeably slowly and deliberately with unhurried pauses.";
  if (speed < 0.95) return "Speak at a slightly relaxed, measured pace.";
  if (speed <= 1.08) return "Speak at a natural, comfortable conversational pace.";
  if (speed <= 1.25) return "Speak at a brisk, lively pace.";
  return "Speak quickly and energetically with crisp momentum.";
}

function describePitch(pitch: number): string {
  if (pitch <= -4) return "Use a noticeably deeper, lower-pitched chest voice resonance.";
  if (pitch <= -1.5) return "Use a slightly deeper, warmer vocal register.";
  if (pitch < 1.5) return "Use a natural mid-range vocal pitch.";
  if (pitch < 4) return "Use a slightly brighter, elevated vocal pitch.";
  return "Use a higher, lighter, brighter vocal pitch.";
}

function getClientApiKey(): string {
  const viteKey = import.meta.env.VITE_GEMINI_API_KEY;
  if (typeof viteKey === "string" && viteKey.trim()) {
    return viteKey.trim();
  }
  const processKey =
    typeof process !== "undefined" ? process.env?.GEMINI_API_KEY : undefined;
  if (typeof processKey === "string" && processKey.trim()) {
    return processKey.trim();
  }
  return "";
}

function computeDurationSeconds(base64Audio: string): number {
  const bytes = base64ToBytes(base64Audio);
  const info = parseWavHeader(bytes);
  const bytesPerSecond =
    info.sampleRate * info.channels * Math.max(1, info.bitsPerSample / 8);
  if (bytesPerSecond <= 0 || info.dataLength <= 0) {
    return 0;
  }
  return Math.max(0.1, info.dataLength / bytesPerSecond);
}

export interface SynthesizeSpeechParams {
  text: string;
  language: string;
  voiceName: string;
  personaStyle: string;
  emotion: string;
  speed: number;
  pitch: number;
}

export interface SynthesizeSpeechResult {
  audioBase64: string;
  mimeType: string;
  durationSeconds: number;
}

export async function synthesizeSpeech(
  params: SynthesizeSpeechParams
): Promise<SynthesizeSpeechResult> {
  const apiKey = getClientApiKey();
  if (!apiKey) {
    throw new Error(
      "Gemini API key is missing. Set VITE_GEMINI_API_KEY (or GEMINI_API_KEY) in your environment variables."
    );
  }

  const trimmedText = params.text.trim();
  if (!trimmedText) {
    throw new Error("Please enter a script before generating audio.");
  }

  const language = params.language.toLowerCase();
  const voiceName = ALLOWED_VOICES.has(params.voiceName)
    ? params.voiceName
    : "Charon";
  const emotion = params.emotion.toLowerCase();
  const speed = Number.isFinite(params.speed)
    ? Math.min(1.5, Math.max(0.75, params.speed))
    : 1;
  const pitch = Number.isFinite(params.pitch)
    ? Math.min(6, Math.max(-6, params.pitch))
    : 0;

  const langPrompt = LANGUAGE_GUIDANCE[language] ?? LANGUAGE_GUIDANCE.english;
  const emotionPrompt = EMOTION_GUIDANCE[emotion] ?? EMOTION_GUIDANCE.natural;
  const speedPrompt = describeSpeed(speed);
  const pitchPrompt = describePitch(pitch);

  const combinedStyle = [
    langPrompt,
    params.personaStyle.slice(0, 500),
    `Emotion & tone: ${emotionPrompt}`,
    speedPrompt,
    pitchPrompt,
  ]
    .filter(Boolean)
    .join(" ");

  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
  });

  const modelsToTry = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];
  let lastError: unknown = null;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ttsAi.models.generateContent({
          model,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: trimmedText,
                  speechMetadata: {
                    style: combinedStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName,
                },
              },
            },
          },
        });

        const part = response.candidates?.[0]?.content?.parts?.find(
          (p) => p.inlineData?.data
        );
        const base64Audio = part?.inlineData?.data;

        if (!base64Audio) {
          throw new Error(
            "The speech synthesis service returned an empty audio payload."
          );
        }

        return {
          audioBase64: base64Audio,
          mimeType: part?.inlineData?.mimeType || "audio/wav",
          durationSeconds: computeDurationSeconds(base64Audio),
        };
      } catch (err: unknown) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);

        if (
          message.includes("PERMISSION_DENIED") ||
          message.includes("API_KEY_INVALID") ||
          message.includes("403")
        ) {
          throw new Error(
            "API key rejected or invalid. Please check your Gemini API key configuration."
          );
        }

        if (message.includes("404") || message.includes("NOT_FOUND")) {
          break; // Try fallback TTS model
        }

        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }
    }
  }

  if (lastError instanceof Error) {
    if (
      lastError.message.includes("RESOURCE_EXHAUSTED") ||
      lastError.message.includes("429")
    ) {
      throw new Error(
        "Rate limit reached for speech synthesis. Please wait a moment and try again."
      );
    }
    throw lastError;
  }

  throw new Error("Failed to synthesize speech.");
}
