import {
  EDUCATIONAL_DISCLAIMER,
  type VoiceLocale,
} from "../voice/split-proposal";

export type PresetPromptId =
  "portfolio-move" | "inflation-savings" | "fed-rate-impact";

export type PresetPrompt = {
  id: PresetPromptId;
  label: string;
};

export type PortfolioBalancesSummary = {
  mtbill: string;
  mspy: string;
  cashOutUsdc: string;
};

export type PortfolioBriefContent = {
  locale: VoiceLocale;
  promptId: PresetPromptId;
  headline: string;
  transcript: string;
  disclaimer: string;
};

export type CitationAssetTag = "mTBILL" | "mSPY" | "Macro";

export type RawFirecrawlCitation = {
  id?: string;
  headline?: string;
  title?: string;
  domain?: string;
  url?: string;
  publishedAt?: string;
  summary?: string;
  description?: string;
  assetTag?: CitationAssetTag;
};

export type FirecrawlCitation = {
  id: string;
  headline: string;
  domain: string;
  url: string;
  publishedAt: string;
  summary: string;
  assetTag: CitationAssetTag;
};

export const DEFAULT_PROMPT_ID: PresetPromptId = "portfolio-move";

export const PRESET_PROMPTS: readonly PresetPrompt[] = [
  {
    id: "portfolio-move",
    label: "Why did my portfolio move today?",
  },
  {
    id: "inflation-savings",
    label: "How does inflation affect my savings?",
  },
  {
    id: "fed-rate-impact",
    label: "What is the Fed rate impact on my savings?",
  },
] as const;

const VALID_PROMPT_IDS = new Set<string>(PRESET_PROMPTS.map((p) => p.id));

export function normalizePromptId(value: unknown): PresetPromptId {
  if (typeof value === "string" && VALID_PROMPT_IDS.has(value)) {
    return value as PresetPromptId;
  }
  return DEFAULT_PROMPT_ID;
}

function parseSafeHttpUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function normalizeFirecrawlCitations(
  items: readonly RawFirecrawlCitation[]
): FirecrawlCitation[] {
  const seenUrls = new Set<string>();
  const normalized: FirecrawlCitation[] = [];

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    const headline = (item.headline ?? item.title ?? "").trim();
    if (!headline || typeof item.url !== "string") continue;

    const parsedUrl = parseSafeHttpUrl(item.url);
    if (!parsedUrl) continue;

    const canonicalUrl = parsedUrl.toString();
    if (seenUrls.has(canonicalUrl)) continue;
    seenUrls.add(canonicalUrl);

    const domain =
      item.domain?.trim().replace(/^www\./i, "") ||
      parsedUrl.hostname.replace(/^www\./i, "");

    normalized.push({
      id: item.id?.trim() || `fc-${i + 1}`,
      headline,
      domain,
      url: canonicalUrl,
      publishedAt: item.publishedAt?.trim() || new Date().toISOString(),
      summary: (item.summary ?? item.description ?? "").trim(),
      assetTag: item.assetTag ?? "Macro",
    });
  }

  return normalized;
}

function buildLiveCitationContext(
  locale: VoiceLocale,
  citations: readonly FirecrawlCitation[]
): string {
  const lead = citations[0];
  if (!lead) {
    return locale === "tl"
      ? "Kasalukuyang naghihintay ng live market headlines mula sa Firecrawl."
      : "Waiting for live market headlines from Firecrawl.";
  }

  const second = citations[1];
  if (locale === "tl") {
    return second
      ? `Ayon sa ${lead.domain}, "${lead.headline}". Iniulat din ng ${second.domain} ang "${second.headline}".`
      : `Ayon sa ${lead.domain}, "${lead.headline}".`;
  }

  return second
    ? `According to ${lead.domain}, "${lead.headline}". ${second.domain} also reports "${second.headline}".`
    : `According to ${lead.domain}, "${lead.headline}".`;
}

export function buildPortfolioBrief(params: {
  locale: VoiceLocale;
  promptId: PresetPromptId;
  balances: PortfolioBalancesSummary;
  citations?: readonly FirecrawlCitation[];
}): PortfolioBriefContent {
  const { locale, promptId, balances, citations = [] } = params;
  const mtbill = balances.mtbill || "0";
  const mspy = balances.mspy || "0";
  const cashOutUsdc = balances.cashOutUsdc || "0.00";
  const liveContext = buildLiveCitationContext(locale, citations);

  if (promptId === "inflation-savings") {
    if (locale === "tl") {
      return {
        locale: "tl",
        promptId,
        headline: "Epekto ng Inflation sa Protected Savings (mTBILL)",
        transcript: `Mayroon kang ${mtbill} mTBILL sa Protected Dollar Savings at $${cashOutUsdc} USDC na na-cash out. ${liveContext} Tinutulungan ng mTBILL na protektahan ang halaga ng ipon mo laban sa inflation.`,
        disclaimer: EDUCATIONAL_DISCLAIMER,
      };
    }
    return {
      locale: "en",
      promptId,
      headline: "How Inflation Affects Your Protected Savings (mTBILL)",
      transcript: `You hold ${mtbill} mTBILL in Protected Dollar Savings with $${cashOutUsdc} USDC cashed out so far. ${liveContext} Holding short-term US Treasury equivalents helps cushion purchasing power against inflation.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  if (promptId === "fed-rate-impact") {
    if (locale === "tl") {
      return {
        locale: "tl",
        promptId,
        headline: "Epekto ng Fed Interest Rates sa mTBILL at mSPY",
        transcript: `Sa iyong ${mtbill} mTBILL savings at ${mspy} mSPY micro-investing allocation: ${liveContext} Mahalaga ang galaw ng Fed interest rates sa kita ng Treasury savings at galaw ng equities.`,
        disclaimer: EDUCATIONAL_DISCLAIMER,
      };
    }
    return {
      locale: "en",
      promptId,
      headline: "Fed Rate Impact on Your mTBILL & mSPY Allocation",
      transcript: `Across your ${mtbill} mTBILL savings and ${mspy} mSPY index allocation: ${liveContext} Federal Reserve rate policy directly shapes short-term Treasury yields and equity market sentiment.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  if (locale === "tl") {
    return {
      locale: "tl",
      promptId: "portfolio-move",
      headline: "Daily Market Brief: mTBILL at mSPY Update",
      transcript: `Magandang araw! Mayroon kang ${mtbill} mTBILL sa Protected Savings, ${mspy} mSPY sa Micro-Investing, at $${cashOutUsdc} USDC na na-cash out. ${liveContext}`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  return {
    locale: "en",
    promptId: "portfolio-move",
    headline: "Daily Market Brief: mTBILL & mSPY Update",
    transcript: `Here is your daily Payday portfolio brief: you currently hold ${mtbill} mTBILL in Protected Savings, ${mspy} mSPY in Micro-Investing, and $${cashOutUsdc} USDC cashed out to date. ${liveContext}`,
    disclaimer: EDUCATIONAL_DISCLAIMER,
  };
}
