import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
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

// Dedicated TTS client using v1beta for speechMetadata and speechConfig support.
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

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

function computeWavDurationSeconds(wavBuffer: Buffer): number {
  if (wavBuffer.length <= 44) return 0;
  // Standard Gemini unary TTS WAV: 24kHz, 16-bit, mono (48,000 bytes/sec).
  // Read actual byte rate from RIFF header bytes 28..31 when valid.
  const riff = wavBuffer.subarray(0, 4).toString("ascii");
  if (riff === "RIFF") {
    const byteRate = wavBuffer.readUInt32LE(28);
    if (byteRate > 0) {
      return Math.max(0.1, (wavBuffer.length - 44) / byteRate);
    }
  }
  return Math.max(0.1, (wavBuffer.length - 44) / 48000);
}

interface TtsPayload {
  text: string;
  language: string;
  voiceName: string;
  personaStyle: string;
  emotion: string;
  speed: number;
  pitch: number;
}

async function synthesizeWithRetry(payload: TtsPayload) {
  const langPrompt = LANGUAGE_GUIDANCE[payload.language] ?? LANGUAGE_GUIDANCE.english;
  const emotionPrompt = EMOTION_GUIDANCE[payload.emotion] ?? EMOTION_GUIDANCE.natural;
  const speedPrompt = describeSpeed(payload.speed);
  const pitchPrompt = describePitch(payload.pitch);

  const combinedStyle = [
    langPrompt,
    payload.personaStyle,
    `Emotion & tone: ${emotionPrompt}`,
    speedPrompt,
    pitchPrompt,
  ]
    .filter(Boolean)
    .join(" ");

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
                  text: payload.text,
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
                  voiceName: payload.voiceName,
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
          throw new Error("The speech synthesis service returned an empty audio payload.");
        }

        const wavBuffer = Buffer.from(base64Audio, "base64");
        const durationSeconds = computeWavDurationSeconds(wavBuffer);

        return {
          audioBase64: base64Audio,
          mimeType: part?.inlineData?.mimeType || "audio/wav",
          durationSeconds,
        };
      } catch (err: unknown) {
        lastError = err;
        const message = err instanceof Error ? err.message : String(err);
        const isNotFound = message.includes("404") || message.includes("NOT_FOUND");
        const isAuth =
          message.includes("403") ||
          message.includes("PERMISSION_DENIED") ||
          message.includes("API_KEY_INVALID");

        if (isAuth) {
          throw err;
        }
        if (isNotFound) {
          break; // Try next fallback model
        }
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }
    }
  }

  throw lastError ?? new Error("Failed to synthesize speech.");
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.post("/api/tts", async (req, res) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({
          error: "Gemini API key is not configured. Please check your Settings > Secrets panel.",
        });
      }

      const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
      if (!rawText) {
        return res.status(400).json({ error: "Please enter a script before generating audio." });
      }
      if (rawText.length > 3000) {
        return res.status(400).json({ error: "Script exceeds the 3,000-character studio limit." });
      }

      const language =
        typeof req.body?.language === "string" ? req.body.language.toLowerCase() : "urdu";
      const requestedVoice =
        typeof req.body?.voiceName === "string" ? req.body.voiceName : "Charon";
      const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : "Charon";
      const personaStyle =
        typeof req.body?.personaStyle === "string"
          ? req.body.personaStyle.slice(0, 300)
          : "Warm, articulate studio voiceover artist.";
      const emotion =
        typeof req.body?.emotion === "string" ? req.body.emotion.toLowerCase() : "natural";
      const speedNum = Number(req.body?.speed);
      const speed = Number.isFinite(speedNum) ? Math.min(1.5, Math.max(0.75, speedNum)) : 1;
      const pitchNum = Number(req.body?.pitch);
      const pitch = Number.isFinite(pitchNum) ? Math.min(6, Math.max(-6, pitchNum)) : 0;

      const result = await synthesizeWithRetry({
        text: rawText,
        language,
        voiceName,
        personaStyle,
        emotion,
        speed,
        pitch,
      });

      return res.json(result);
    } catch (err: unknown) {
      console.error("TTS synthesis error:", err);
      const message = err instanceof Error ? err.message : "Speech synthesis failed.";

      if (
        message.includes("PERMISSION_DENIED") ||
        message.includes("API_KEY_INVALID") ||
        message.includes("403")
      ) {
        return res.status(403).json({
          error: "API key rejected or missing. Please verify your Gemini API key in Settings > Secrets.",
        });
      }
      if (message.includes("RESOURCE_EXHAUSTED") || message.includes("429")) {
        return res.status(429).json({
          error: "Rate limit reached for speech synthesis. Please wait a moment and try again.",
        });
      }
      return res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Awaz Studio listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
