import {
  buildPortfolioBrief,
  normalizeFirecrawlCitations,
  normalizePromptId,
  type FirecrawlCitation,
  type PortfolioBalancesSummary,
  type PresetPromptId,
  type RawFirecrawlCitation,
} from "../../../lib/portfolio/market-brief";
import {
  normalizeVoiceLocale,
  type VoiceLocale,
} from "../../../lib/voice/split-proposal";

export const DEFAULT_BRIEF_TIMEOUT_MS = 8_000;

export type BriefDataSource = "live" | "cache";
export type BriefFallbackReason = "unconfigured" | "timeout" | "error";

export type PortfolioBriefResponse = {
  locale: VoiceLocale;
  promptId: PresetPromptId;
  headline: string;
  transcript: string;
  disclaimer: string;
  citations: FirecrawlCitation[];
  citationSource: BriefDataSource;
  citationFallbackReason?: BriefFallbackReason;
  audioUrl: string | null;
  audioSource: BriefDataSource;
  audioFallbackReason?: BriefFallbackReason;
};

export type FetchLiveCitationsFn = (params: {
  promptId: PresetPromptId;
  signal: AbortSignal;
}) => Promise<RawFirecrawlCitation[]>;

export type SynthesizeBriefAudioFn = (params: {
  locale: VoiceLocale;
  promptId: PresetPromptId;
  transcript: string;
  signal: AbortSignal;
}) => Promise<{ audioUrl: string }>;

export type PortfolioBriefDeps = {
  fetchLiveCitations: FetchLiveCitationsFn | null;
  getCachedCitations: (
    promptId: PresetPromptId
  ) => Promise<FirecrawlCitation[]> | FirecrawlCitation[];
  writeCachedCitations?: (
    promptId: PresetPromptId,
    citations: FirecrawlCitation[]
  ) => Promise<void> | void;
  synthesizeLiveAudio: SynthesizeBriefAudioFn | null;
  getCachedAudioUrl: (locale: VoiceLocale) => string | null;
  timeoutMs?: number;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function parseBalances(value: unknown): PortfolioBalancesSummary {
  const record =
    typeof value === "object" && value !== null
      ? (value as Record<string, unknown>)
      : {};
  return {
    mtbill:
      typeof record.mtbill === "string" && record.mtbill.trim()
        ? record.mtbill.trim()
        : "0",
    mspy:
      typeof record.mspy === "string" && record.mspy.trim()
        ? record.mspy.trim()
        : "0",
    cashOutUsdc:
      typeof record.cashOutUsdc === "string" && record.cashOutUsdc.trim()
        ? record.cashOutUsdc.trim()
        : "0.00",
  };
}

async function resolveWithTimeout<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number
): Promise<
  { ok: true; value: T } | { ok: false; reason: "timeout" | "error" }
> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const value = await fn(controller.signal);
    return { ok: true, value };
  } catch {
    return { ok: false, reason: timedOut ? "timeout" : "error" };
  } finally {
    clearTimeout(timer);
  }
}

export async function handlePortfolioBriefRequest(
  request: Request,
  deps: PortfolioBriefDeps
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const record =
    typeof payload === "object" && payload !== null
      ? (payload as Record<string, unknown>)
      : {};

  const locale = normalizeVoiceLocale(record.locale);
  const promptId = normalizePromptId(record.promptId);
  const balances = parseBalances(record.balances);
  const timeoutMs = deps.timeoutMs ?? DEFAULT_BRIEF_TIMEOUT_MS;

  // Step 1: Fetch real Firecrawl citations first so the ElevenLabs voice brief
  // is synchronized with actual scraped market headlines (ADR 0013).
  let citations: FirecrawlCitation[];
  let citationSource: BriefDataSource;
  let citationFallbackReason: BriefFallbackReason | undefined;

  if (!deps.fetchLiveCitations) {
    citations = await deps.getCachedCitations(promptId);
    citationSource = "cache";
    citationFallbackReason = "unconfigured";
  } else {
    const attempt = await resolveWithTimeout(
      (signal) => deps.fetchLiveCitations!({ promptId, signal }),
      timeoutMs
    );
    if (attempt.ok) {
      const normalized = normalizeFirecrawlCitations(attempt.value);
      if (normalized.length > 0) {
        citations = normalized;
        citationSource = "live";
        await deps.writeCachedCitations?.(promptId, normalized);
      } else {
        citations = await deps.getCachedCitations(promptId);
        citationSource = "cache";
        citationFallbackReason = "error";
      }
    } else {
      citations = await deps.getCachedCitations(promptId);
      citationSource = "cache";
      citationFallbackReason = attempt.reason;
    }
  }

  // Step 2: Build synchronized bilingual brief incorporating the live citations.
  const brief = buildPortfolioBrief({
    locale,
    promptId,
    balances,
    citations,
  });

  // Step 3: Synthesize synchronized transcript with ElevenLabs (or cache-aside fallback).
  let audioUrl: string | null;
  let audioSource: BriefDataSource;
  let audioFallbackReason: BriefFallbackReason | undefined;

  if (!deps.synthesizeLiveAudio) {
    audioUrl = deps.getCachedAudioUrl(locale);
    audioSource = "cache";
    audioFallbackReason = "unconfigured";
  } else {
    const attempt = await resolveWithTimeout(
      (signal) =>
        deps.synthesizeLiveAudio!({
          locale,
          promptId,
          transcript: brief.transcript,
          signal,
        }),
      timeoutMs
    );
    if (attempt.ok && attempt.value.audioUrl) {
      audioUrl = attempt.value.audioUrl;
      audioSource = "live";
    } else {
      audioUrl = deps.getCachedAudioUrl(locale);
      audioSource = "cache";
      audioFallbackReason = attempt.ok ? "error" : attempt.reason;
    }
  }

  const responseBody: PortfolioBriefResponse = {
    locale: brief.locale,
    promptId: brief.promptId,
    headline: brief.headline,
    transcript: brief.transcript,
    disclaimer: brief.disclaimer,
    citations,
    citationSource,
    ...(citationFallbackReason ? { citationFallbackReason } : {}),
    audioUrl,
    audioSource,
    ...(audioFallbackReason ? { audioFallbackReason } : {}),
  };

  return jsonResponse(responseBody);
}
