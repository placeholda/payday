import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export const DEFAULT_ELEVENLABS_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah (premade, multilingual)
export const DEFAULT_ELEVENLABS_MODEL_ID = "eleven_v4";

const memoryAudioCache = new Map<string, string>();

let cachedClient: ElevenLabsClient | null = null;
let cachedApiKey: string | null = null;

function getElevenLabsClient(): ElevenLabsClient | null {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return null;

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new ElevenLabsClient({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

async function streamToBase64AudioUrl(
  stream: ReadableStream<Uint8Array>
): Promise<string> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }

  const buffer = Buffer.concat(chunks);
  return `data:audio/mpeg;base64,${buffer.toString("base64")}`;
}

export function isElevenLabsConfigured(): boolean {
  return Boolean(process.env.ELEVENLABS_API_KEY?.trim());
}

export async function synthesizeElevenLabsSpeech(params: {
  text: string;
  cacheScope: string;
  signal?: AbortSignal;
}): Promise<{ audioUrl: string }> {
  const client = getElevenLabsClient();
  if (!client) {
    throw new Error("ELEVENLABS_API_KEY is not configured.");
  }

  const voiceId =
    process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;
  const modelId =
    process.env.ELEVENLABS_MODEL_ID?.trim() || DEFAULT_ELEVENLABS_MODEL_ID;
  const cacheKey = `${params.cacheScope}:${voiceId}:${modelId}:${params.text}`;

  const cached = memoryAudioCache.get(cacheKey);
  if (cached) {
    return { audioUrl: cached };
  }

  const audioStream = await client.textToSpeech.convert(
    voiceId,
    {
      text: params.text,
      modelId,
      outputFormat: "mp3_44100_128",
    },
    params.signal ? { abortSignal: params.signal } : undefined
  );

  const audioUrl = await streamToBase64AudioUrl(audioStream);
  memoryAudioCache.set(cacheKey, audioUrl);
  return { audioUrl };
}
