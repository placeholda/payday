import { existsSync } from "node:fs";
import path from "node:path";
import {
  getCachedFirecrawlCitations,
  normalizeFirecrawlCitations,
  type CitationAssetTag,
  type FirecrawlCitation,
  type PresetPromptId,
  type RawFirecrawlCitation,
} from "../../../lib/portfolio/market-brief";
import type { VoiceLocale } from "../../../lib/voice/split-proposal";
import {
  DEFAULT_BRIEF_TIMEOUT_MS,
  handlePortfolioBriefRequest,
  type FetchLiveCitationsFn,
  type SynthesizeBriefAudioFn,
} from "./handler";

export const runtime = "nodejs";

const DEFAULT_ELEVENLABS_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
const ELEVENLABS_MODEL_ID = "eleven_multilingual_v2";
const FIRECRAWL_CACHE_TTL_MS = 5 * 60 * 1000;
const SUPABASE_CACHE_READ_TIMEOUT_MS = 350;

const FIRECRAWL_QUERIES: Record<PresetPromptId, string> = {
  "portfolio-move":
    "S&P 500 stock market today US Treasury bill yields daily brief",
  "inflation-savings":
    "Philippines inflation USD Treasury bills real yield savings protection",
  "fed-rate-impact":
    "Federal Reserve interest rate outlook short term US Treasury bill yields",
};

const memoryCitationCache = new Map<
  PresetPromptId,
  { expiresAt: number; citations: RawFirecrawlCitation[] }
>();
const memoryAudioCache = new Map<string, string>();

function getCachedBriefAudioUrl(locale: VoiceLocale): string | null {
  const customBase = process.env.SUPABASE_VOICE_CACHE_BASE_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/daily-brief-${locale}.mp3`;
  }

  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  if (supabaseUrl) {
    return `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/voice-cache/daily-brief-${locale}.mp3`;
  }

  const localPath = path.join(
    process.cwd(),
    "public",
    "audio",
    `daily-brief-${locale}.mp3`
  );
  if (existsSync(localPath)) {
    return `/audio/daily-brief-${locale}.mp3`;
  }

  return null;
}

async function getSupabaseCachedCitations(
  promptId: PresetPromptId
): Promise<FirecrawlCitation[]> {
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

  if (supabaseUrl && supabaseAnonKey) {
    try {
      const url = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/market_brief_citations?prompt_id=eq.${encodeURIComponent(promptId)}&order=published_at.desc&limit=4`;
      const res = await fetch(url, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(SUPABASE_CACHE_READ_TIMEOUT_MS),
      });

      if (res.ok) {
        const rows = (await res.json()) as Array<{
          id?: string;
          headline?: string;
          domain?: string;
          url?: string;
          published_at?: string;
          summary?: string;
          asset_tag?: CitationAssetTag;
        }>;

        const normalized = normalizeFirecrawlCitations(
          rows.map((row) => ({
            id: row.id,
            headline: row.headline,
            domain: row.domain,
            url: row.url,
            publishedAt: row.published_at,
            summary: row.summary,
            assetTag: row.asset_tag,
          }))
        );
        if (normalized.length > 0) {
          return normalized;
        }
      }
    } catch {
      // Fall through to bundled verified cache-aside citations.
    }
  }

  return getCachedFirecrawlCitations(promptId);
}

function createFirecrawlFetcher(): FetchLiveCitationsFn | null {
  const apiKey = process.env.FIRECRAWL_API_KEY?.trim();
  if (!apiKey) return null;

  return async ({ promptId, signal }) => {
    const cached = memoryCitationCache.get(promptId);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.citations;
    }

    const response = await fetch("https://api.firecrawl.dev/v1/search", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: FIRECRAWL_QUERIES[promptId],
        limit: 3,
      }),
      signal,
    });

    if (!response.ok) {
      throw new Error(`Firecrawl responded with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      data?: Array<{
        title?: string;
        url?: string;
        description?: string;
        publishedAt?: string;
        metadata?: {
          publishedTime?: string;
          modifiedTime?: string;
        };
      }>;
    };

    const rawCitations: RawFirecrawlCitation[] = (payload.data ?? []).map(
      (item, index) => ({
        id: `fc-live-${promptId}-${index + 1}`,
        headline: item.title,
        url: item.url,
        summary: item.description,
        publishedAt:
          item.publishedAt ||
          item.metadata?.publishedTime ||
          item.metadata?.modifiedTime ||
          new Date().toISOString(),
        assetTag:
          promptId === "portfolio-move"
            ? index === 0
              ? "mSPY"
              : "mTBILL"
            : "mTBILL",
      })
    );

    if (rawCitations.length > 0) {
      memoryCitationCache.set(promptId, {
        expiresAt: Date.now() + FIRECRAWL_CACHE_TTL_MS,
        citations: rawCitations,
      });
    }

    return rawCitations;
  };
}

function createElevenLabsSynthesizer(): SynthesizeBriefAudioFn | null {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) return null;

  const voiceId =
    process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_ELEVENLABS_VOICE_ID;

  return async ({ locale, promptId, transcript, signal }) => {
    const cacheKey = `${locale}:${promptId}:${voiceId}:${transcript}`;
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
  const supabaseUrl = process.env.SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();

  let forwardRequest = request;
  let edgeAttempted = false;

  if (supabaseUrl && supabaseAnonKey) {
    edgeAttempted = true;
    const rawBody = await request.text();
    try {
      const edgeRes = await fetch(
        `${supabaseUrl.replace(/\/$/, "")}/functions/v1/portfolio-market-brief`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: rawBody,
          signal: AbortSignal.timeout(DEFAULT_BRIEF_TIMEOUT_MS),
        }
      );
      if (edgeRes.ok) {
        return new Response(await edgeRes.text(), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    } catch {
      // Edge function timed out or unavailable; serve cached fallback immediately.
    }

    forwardRequest = new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawBody,
    });
  }

  return handlePortfolioBriefRequest(forwardRequest, {
    fetchLiveCitations: edgeAttempted ? null : createFirecrawlFetcher(),
    getCachedCitations: edgeAttempted
      ? getCachedFirecrawlCitations
      : getSupabaseCachedCitations,
    synthesizeLiveAudio: edgeAttempted ? null : createElevenLabsSynthesizer(),
    getCachedAudioUrl: (locale) => getCachedBriefAudioUrl(locale),
    timeoutMs: DEFAULT_BRIEF_TIMEOUT_MS,
  });
}
