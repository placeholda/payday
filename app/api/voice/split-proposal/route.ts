import type { VoiceLocale } from "../../../lib/voice/split-proposal";
import {
  DEFAULT_VOICE_TIMEOUT_MS,
  handleVoiceSplitProposalRequest,
  type SynthesizeLiveFn,
} from "./handler";

export const runtime = "nodejs";

const DEFAULT_ELEVENLABS_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
const ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";

// In-memory cache-aside store so repeat requests for the same transcript/locale
// resolve in <5ms without re-hitting ElevenLabs.
const memoryAudioCache = new Map<string, string>();

function getSupabaseStorageCacheUrl(locale: VoiceLocale): string | null {
  const customBase = process.env.SUPABASE_VOICE_CACHE_BASE_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/split-proposal-${locale}.mp3`;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/voice-cache/split-proposal-${locale}.mp3`;
  }

  return null;
}

function createLiveSynthesizer(): SynthesizeLiveFn | null {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return null;

  const voiceId =
    process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;

  return async ({ locale, transcript, signal }) => {
    const cacheKey = `${locale}:${voiceId}:${transcript}`;
    const cached = memoryAudioCache.get(cacheKey);
    if (cached) {
      return { audioUrl: cached };
    }

    const response = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: transcript,
          model_id: ELEVENLABS_MODEL_ID,
        }),
        signal,
      }
    );

    if (!response.ok) {
      throw new Error(`ElevenLabs responded with HTTP ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString("base64");
    const audioUrl = `data:audio/mpeg;base64,${base64}`;
    memoryAudioCache.set(cacheKey, audioUrl);
    return { audioUrl };
  };
}

export async function POST(request: Request): Promise<Response> {
  // If a deployed Supabase Edge Function is configured, try it first within the
  // cache-aside budget; fall back to local handler on any error.
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    const rawBody = await request.text();
    try {
      const edgeRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/functions/v1/voice-split-proposal`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: rawBody,
          signal: AbortSignal.timeout(DEFAULT_VOICE_TIMEOUT_MS + 300),
        }
      );
      if (edgeRes.ok) {
        return new Response(await edgeRes.text(), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    } catch {
      // Fall through to local cache-aside handler.
    }

    return handleVoiceSplitProposalRequest(
      new Request(request.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: rawBody,
      }),
      {
        synthesizeLive: createLiveSynthesizer(),
        getCachedAudioUrl: getSupabaseStorageCacheUrl,
        timeoutMs: DEFAULT_VOICE_TIMEOUT_MS,
      }
    );
  }

  return handleVoiceSplitProposalRequest(request, {
    synthesizeLive: createLiveSynthesizer(),
    getCachedAudioUrl: getSupabaseStorageCacheUrl,
    timeoutMs: DEFAULT_VOICE_TIMEOUT_MS,
  });
}
