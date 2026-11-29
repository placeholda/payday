import { existsSync } from "node:fs";
import path from "node:path";
import {
  normalizeFirecrawlCitations,
  type CitationAssetTag,
  type FirecrawlCitation,
  type PresetPromptId,
  type RawFirecrawlCitation,
} from "../../../lib/portfolio/market-brief";
import {
  isElevenLabsConfigured,
  synthesizeElevenLabsSpeech,
} from "../../../lib/voice/elevenlabs-client";
import type { VoiceLocale } from "../../../lib/voice/split-proposal";
import {
  DEFAULT_BRIEF_TIMEOUT_MS,
  handlePortfolioBriefRequest,
  type FetchLiveCitationsFn,
  type SynthesizeBriefAudioFn,
} from "./handler";

export const runtime = "nodejs";
export const maxDuration = 30;

const EDGE_BRIEF_TIMEOUT_MS = 12_000;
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
  { expiresAt: number; citations: FirecrawlCitation[] }
>();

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

function getCachedBriefAudioUrl(locale: VoiceLocale): string | null {
  const customBase = process.env.SUPABASE_VOICE_CACHE_BASE_URL?.trim();
  if (customBase) {
    return `${customBase.replace(/\/$/, "")}/daily-brief-${locale}.mp3`;
  }

  const { url: supabaseUrl } = getSupabaseConfig();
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

async function getCachedCitations(
  promptId: PresetPromptId
): Promise<FirecrawlCitation[]> {
  const inMemory = memoryCitationCache.get(promptId);
  if (inMemory && inMemory.citations.length > 0) {
    return inMemory.citations;
  }

  const { url: supabaseUrl, key: supabaseAnonKey } = getSupabaseConfig();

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
      // No cached citations available in Supabase.
    }
  }

  return [];
}

function writeCachedCitations(
  promptId: PresetPromptId,
  citations: FirecrawlCitation[]
): void {
  if (citations.length === 0) return;
  memoryCitationCache.set(promptId, {
    expiresAt: Date.now() + FIRECRAWL_CACHE_TTL_MS,
    citations,
  });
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

    return rawCitations;
  };
}

function createElevenLabsSynthesizer(): SynthesizeBriefAudioFn | null {
  if (!isElevenLabsConfigured()) return null;

  return async ({ locale, promptId, transcript, signal }) =>
    synthesizeElevenLabsSpeech({
      text: transcript,
      cacheScope: `portfolio-brief:${locale}:${promptId}`,
      signal,
    });
}

export async function POST(request: Request): Promise<Response> {
  const { url: supabaseUrl, key: supabaseAnonKey } = getSupabaseConfig();

  let forwardRequest = request;

  if (supabaseUrl && supabaseAnonKey) {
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
          signal: AbortSignal.timeout(EDGE_BRIEF_TIMEOUT_MS),
        }
      );
      if (edgeRes.ok) {
        return new Response(await edgeRes.text(), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
    } catch {
      // Edge function unavailable; fall through to server-side Firecrawl + ElevenLabs handler.
    }

    forwardRequest = new Request(request.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rawBody,
    });
  }

  return handlePortfolioBriefRequest(forwardRequest, {
    fetchLiveCitations: createFirecrawlFetcher(),
    getCachedCitations,
    writeCachedCitations,
    synthesizeLiveAudio: createElevenLabsSynthesizer(),
    getCachedAudioUrl: (locale) => getCachedBriefAudioUrl(locale),
    timeoutMs: DEFAULT_BRIEF_TIMEOUT_MS,
  });
}
