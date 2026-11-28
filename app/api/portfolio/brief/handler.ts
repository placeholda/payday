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

export const DEFAULT_BRIEF_TIMEOUT_MS = 1_500;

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
  synthesizeLiveAudio: SynthesizeBriefAudioFn | null;
  getCachedAudioUrl: (
    locale: VoiceLocale,
    promptId: PresetPromptId
  ) => string | null;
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
  const brief = buildPortfolioBrief({ locale, promptId, balances });
  const timeoutMs = deps.timeoutMs ?? DEFAULT_BRIEF_TIMEOUT_MS;

  const [citationsResult, audioResult] = await Promise.all([
    (async (): Promise<{
      citations: FirecrawlCitation[];
      source: "live" | "cache";
      fallbackReason?: BriefFallbackReason;
    }> => {
      if (!deps.fetchLiveCitations) {
        return {
          citations: await deps.getCachedCitations(promptId),
          source: "cache",
          fallbackReason: "unconfigured",
        };
      }
      const attempt = await resolveWithTimeout(
        (signal) => deps.fetchLiveCitations!({ promptId, signal }),
        timeoutMs
      );
      if (attempt.ok) {
        const normalized = normalizeFirecrawlCitations(attempt.value);
        if (normalized.length > 0) {
          return { citations: normalized, source: "live" };
        }
      }
      return {
        citations: await deps.getCachedCitations(promptId),
        source: "cache",
        fallbackReason: attempt.ok ? "error" : attempt.reason,
      };
    })(),
    (async (): Promise<{
      audioUrl: string | null;
      source: "live" | "cache";
      fallbackReason?: BriefFallbackReason;
    }> => {
      if (!deps.synthesizeLiveAudio) {
        return {
          audioUrl: deps.getCachedAudioUrl(locale, promptId),
          source: "cache",
          fallbackReason: "unconfigured",
        };
      }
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
        return { audioUrl: attempt.value.audioUrl, source: "live" };
      }
      return {
        audioUrl: deps.getCachedAudioUrl(locale, promptId),
        source: "cache",
        fallbackReason: attempt.ok ? "error" : attempt.reason,
      };
    })(),
  ]);

  const responseBody: PortfolioBriefResponse = {
    locale: brief.locale,
    promptId: brief.promptId,
    headline: brief.headline,
    transcript: brief.transcript,
    disclaimer: brief.disclaimer,
    citations: citationsResult.citations,
    citationSource: citationsResult.source,
    ...(citationsResult.fallbackReason
      ? { citationFallbackReason: citationsResult.fallbackReason }
      : {}),
    audioUrl: audioResult.audioUrl,
    audioSource: audioResult.source,
    ...(audioResult.fallbackReason
      ? { audioFallbackReason: audioResult.fallbackReason }
      : {}),
  };

  return jsonResponse(responseBody);
}
