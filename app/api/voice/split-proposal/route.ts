import {
  isElevenLabsConfigured,
  synthesizeElevenLabsSpeech,
} from "../../../lib/voice/elevenlabs-client";
import type { VoiceLocale } from "../../../lib/voice/split-proposal";
import {
  DEFAULT_VOICE_TIMEOUT_MS,
  handleVoiceSplitProposalRequest,
  type SynthesizeLiveFn,
} from "./handler";

export const runtime = "nodejs";

function getSupabaseConfig(): { url: string | null; key: string | null } {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    null;
  const key =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    null;
  return { url, key };
}

function getCachedVoiceAudioUrl(locale: VoiceLocale): string {
  const customBase = process.env.SUPABASE_VOICE_CACHE_BASE_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/split-proposal-${locale}.mp3`;
  }

  const { url: supabaseUrl } = getSupabaseConfig();
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/voice-cache/split-proposal-${locale}.mp3`;
  }

  return `/audio/split-proposal-${locale}.mp3`;
}

function createLiveSynthesizer(): SynthesizeLiveFn | null {
  if (!isElevenLabsConfigured()) return null;

  return async ({ locale, transcript, signal }) =>
    synthesizeElevenLabsSpeech({
      text: transcript,
      cacheScope: `split-proposal:${locale}`,
      signal,
    });
}

export async function POST(request: Request): Promise<Response> {
  const { url: supabaseUrl, key: supabaseAnonKey } = getSupabaseConfig();

  let forwardRequest = request;
  let edgeAttempted = false;

  if (supabaseUrl && supabaseAnonKey) {
    edgeAttempted = true;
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
          signal: AbortSignal.timeout(DEFAULT_VOICE_TIMEOUT_MS),
        }
      );
      if (edgeRes.ok) {
        return new Response(await edgeRes.text(), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    } catch {
      // Edge function timed out or failed; return cached fallback immediately
      // without paying a second 1.5s ElevenLabs latency budget.
    }

    forwardRequest = new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawBody,
    });
  }

  return handleVoiceSplitProposalRequest(forwardRequest, {
    synthesizeLive: edgeAttempted ? null : createLiveSynthesizer(),
    getCachedAudioUrl: getCachedVoiceAudioUrl,
    timeoutMs: DEFAULT_VOICE_TIMEOUT_MS,
  });
}
