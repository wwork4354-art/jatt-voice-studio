import { Mp3Encoder } from "@breezystack/lamejs";

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

interface WavInfo {
  channels: number;
  sampleRate: number;
  bitsPerSample: number;
  dataOffset: number;
  dataLength: number;
}

export function parseWavHeader(bytes: Uint8Array): WavInfo {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let channels = 1;
  let sampleRate = 24000;
  let bitsPerSample = 16;
  let dataOffset = 44;
  let dataLength = Math.max(0, bytes.byteLength - 44);

  if (bytes.byteLength < 44) {
    return { channels, sampleRate, bitsPerSample, dataOffset: 0, dataLength: bytes.byteLength };
  }

  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  if (riff !== "RIFF") {
    return { channels, sampleRate, bitsPerSample, dataOffset: 0, dataLength: bytes.byteLength };
  }

  let offset = 12;
  while (offset + 8 <= bytes.byteLength) {
    const chunkId = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    );
    const chunkSize = view.getUint32(offset + 4, true);

    if (chunkId === "fmt " && offset + 24 <= bytes.byteLength) {
      channels = view.getUint16(offset + 10, true) || 1;
      sampleRate = view.getUint32(offset + 12, true) || 24000;
      bitsPerSample = view.getUint16(offset + 22, true) || 16;
    } else if (chunkId === "data") {
      dataOffset = offset + 8;
      dataLength = Math.min(chunkSize, bytes.byteLength - dataOffset);
      break;
    }

    offset += 8 + chunkSize + (chunkSize % 2);
  }

  return { channels, sampleRate, bitsPerSample, dataOffset, dataLength };
}

export function extractWaveformPeaks(audioBase64: string, barCount = 84): number[] {
  const bytes = base64ToBytes(audioBase64);
  const info = parseWavHeader(bytes);
  const sampleByteWidth = Math.max(1, info.bitsPerSample / 8);
  const totalSamples = Math.floor(info.dataLength / sampleByteWidth);

  if (totalSamples <= 0) {
    return Array.from({ length: barCount }, () => 0.15);
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset + info.dataOffset, info.dataLength);
  const samplesPerBar = Math.max(1, Math.floor(totalSamples / barCount));
  const rawPeaks: number[] = [];
  let globalMax = 0;

  for (let i = 0; i < barCount; i++) {
    const startSample = i * samplesPerBar;
    const endSample = Math.min(totalSamples, startSample + samplesPerBar);
    let peak = 0;
    const stride = Math.max(1, Math.floor((endSample - startSample) / 64));

    for (let s = startSample; s < endSample; s += stride) {
      const bytePos = s * sampleByteWidth;
      if (bytePos + 1 < info.dataLength) {
        const val = Math.abs(view.getInt16(bytePos, true)) / 32768;
        if (val > peak) peak = val;
      }
    }

    rawPeaks.push(peak);
    if (peak > globalMax) globalMax = peak;
  }

  const norm = globalMax > 0.01 ? globalMax : 1;
  return rawPeaks.map((p) => {
    const scaled = Math.pow(p / norm, 0.72);
    return Math.max(0.1, Math.min(1, scaled));
  });
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function sanitizeFilename(text: string): string {
  const ascii = text
    .slice(0, 32)
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return ascii || "awaz-voiceover";
}

export function downloadWavFile(audioBase64: string, baseFilename: string) {
  const bytes = base64ToBytes(audioBase64);
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const blob = new Blob([buffer], { type: "audio/wav" });
  triggerBlobDownload(blob, `${baseFilename}.wav`);
}

export function downloadMp3File(audioBase64: string, baseFilename: string) {
  const bytes = base64ToBytes(audioBase64);
  const info = parseWavHeader(bytes);
  const sampleCount = Math.floor(info.dataLength / 2);
  const pcm = new Int16Array(
    bytes.buffer,
    bytes.byteOffset + info.dataOffset,
    sampleCount
  );

  const encoder = new Mp3Encoder(info.channels, info.sampleRate, 128);
  const mp3Parts: BlobPart[] = [];
  const blockSize = 1152;

  if (info.channels === 1) {
    for (let i = 0; i < pcm.length; i += blockSize) {
      const chunk = pcm.subarray(i, i + blockSize);
      const encoded = encoder.encodeBuffer(chunk);
      if (encoded.length > 0) {
        const copy = new Uint8Array(encoded.length);
        copy.set(encoded);
        mp3Parts.push(copy.buffer);
      }
    }
  } else {
    const half = Math.floor(pcm.length / 2);
    const left = new Int16Array(half);
    const right = new Int16Array(half);
    for (let i = 0; i < half; i++) {
      left[i] = pcm[i * 2];
      right[i] = pcm[i * 2 + 1];
    }
    for (let i = 0; i < half; i += blockSize) {
      const leftChunk = left.subarray(i, i + blockSize);
      const rightChunk = right.subarray(i, i + blockSize);
      const encoded = encoder.encodeBuffer(leftChunk, rightChunk);
      if (encoded.length > 0) {
        const copy = new Uint8Array(encoded.length);
        copy.set(encoded);
        mp3Parts.push(copy.buffer);
      }
    }
  }

  const flushed = encoder.flush();
  if (flushed.length > 0) {
    const copy = new Uint8Array(flushed.length);
    copy.set(flushed);
    mp3Parts.push(copy.buffer);
  }

  const blob = new Blob(mp3Parts, { type: "audio/mp3" });
  triggerBlobDownload(blob, `${baseFilename}.mp3`);
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
