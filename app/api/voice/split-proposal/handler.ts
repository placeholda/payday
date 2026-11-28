import { SALARY_AMOUNT_USDC_RAW } from "../../../lib/salary/spl-token";
import {
  buildSplitProposal,
  normalizeVoiceLocale,
  type VoiceLocale,
} from "../../../lib/voice/split-proposal";

export const DEFAULT_VOICE_TIMEOUT_MS = 1_500;

export type VoiceFallbackReason = "unconfigured" | "timeout" | "error";

export type VoiceSplitProposalResponse = {
  locale: VoiceLocale;
  headline: string;
  transcript: string;
  disclaimer: string;
  split: {
    totalUsdc: string;
    cashOutUsdc: string;
    savingsUsdc: string;
    investUsdc: string;
  };
  audioUrl: string | null;
  source: "live" | "cache";
  fallbackReason?: VoiceFallbackReason;
};

export type SynthesizeLiveFn = (params: {
  locale: VoiceLocale;
  transcript: string;
  signal: AbortSignal;
}) => Promise<{ audioUrl: string }>;

export type VoiceSplitProposalDeps = {
  synthesizeLive: SynthesizeLiveFn | null;
  getCachedAudioUrl: (locale: VoiceLocale) => string | null;
  timeoutMs?: number;
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function parseAmountRaw(value: unknown): bigint {
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const parsed = BigInt(value);
    if (parsed > 0n) return parsed;
  }
  return SALARY_AMOUNT_USDC_RAW;
}

export async function handleVoiceSplitProposalRequest(
  request: Request,
  deps: VoiceSplitProposalDeps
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
  const amountRaw = parseAmountRaw(record.amountRaw);
  const proposal = buildSplitProposal(amountRaw, locale);

  const basePayload = {
    locale: proposal.locale,
    headline: proposal.headline,
    transcript: proposal.transcript,
    disclaimer: proposal.disclaimer,
    split: {
      totalUsdc: proposal.split.totalUsdc,
      cashOutUsdc: proposal.split.cashOutUsdc,
      savingsUsdc: proposal.split.savingsUsdc,
      investUsdc: proposal.split.investUsdc,
    },
  };

  if (!deps.synthesizeLive) {
    const body: VoiceSplitProposalResponse = {
      ...basePayload,
      audioUrl: deps.getCachedAudioUrl(locale),
      source: "cache",
      fallbackReason: "unconfigured",
    };
    return jsonResponse(body);
  }

  const timeoutMs = deps.timeoutMs ?? DEFAULT_VOICE_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const { audioUrl } = await deps.synthesizeLive({
      locale,
      transcript: proposal.transcript,
      signal: controller.signal,
    });
    const body: VoiceSplitProposalResponse = {
      ...basePayload,
      audioUrl,
      source: "live",
    };
    return jsonResponse(body);
  } catch {
    const body: VoiceSplitProposalResponse = {
      ...basePayload,
      audioUrl: deps.getCachedAudioUrl(locale),
      source: "cache",
      fallbackReason: timedOut ? "timeout" : "error",
    };
    return jsonResponse(body);
  } finally {
    clearTimeout(timer);
  }
}
