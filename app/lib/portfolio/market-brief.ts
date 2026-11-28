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

const CACHED_FIRECRAWL_CITATIONS: Record<PresetPromptId, FirecrawlCitation[]> =
  {
    "portfolio-move": [
      {
        id: "fc-spy-daily",
        headline:
          "S&P 500 edges higher as tech earnings and steady labor data lift US equities",
        domain: "reuters.com",
        url: "https://www.reuters.com/markets/us/",
        publishedAt: "2026-11-28T13:30:00Z",
        summary:
          "Large-cap US equities posted modest gains, supporting broad index exposure like mSPY.",
        assetTag: "mSPY",
      },
      {
        id: "fc-tbill-daily",
        headline:
          "Short-term US Treasury bill yields hold steady around 4.5% annualized",
        domain: "home.treasury.gov",
        url: "https://home.treasury.gov/resource-center/data-chart-center/interest-rates",
        publishedAt: "2026-11-28T12:00:00Z",
        summary:
          "3-month Treasury bills continue providing low-volatility dollar yield backing Protected Savings (mTBILL).",
        assetTag: "mTBILL",
      },
      {
        id: "fc-php-usd",
        headline:
          "Dollar-peso corridor holds firm as emerging-market remittance inflows stay resilient",
        domain: "bsp.gov.ph",
        url: "https://www.bsp.gov.ph/SitePages/Statistics/ExchangeRate.aspx",
        publishedAt: "2026-11-28T09:15:00Z",
        summary:
          "Holding a 20% USD-denominated savings buffer helps freelancers smooth local PHP exchange-rate swings.",
        assetTag: "Macro",
      },
    ],
    "inflation-savings": [
      {
        id: "fc-ph-inflation",
        headline:
          "Philippine CPI and regional inflation trends keep focus on real purchasing power",
        domain: "bsp.gov.ph",
        url: "https://www.bsp.gov.ph/SitePages/PriceStability/PriceStability.aspx",
        publishedAt: "2026-11-28T08:00:00Z",
        summary:
          "Keeping emergency savings in yield-bearing USD short-term treasuries cushions peso inflation erosion.",
        assetTag: "mTBILL",
      },
      {
        id: "fc-tbill-real-yield",
        headline:
          "Short-duration US Treasury bills maintain positive real yields over headline CPI",
        domain: "fred.stlouisfed.org",
        url: "https://fred.stlouisfed.org/series/DTB3",
        publishedAt: "2026-11-28T11:45:00Z",
        summary:
          "3-month T-bill rates remain above headline inflation, supporting capital preservation in mTBILL.",
        assetTag: "mTBILL",
      },
    ],
    "fed-rate-impact": [
      {
        id: "fc-fed-fomc",
        headline:
          "Federal Reserve policy outlook signals gradual rate path, anchoring front-end yields",
        domain: "federalreserve.gov",
        url: "https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm",
        publishedAt: "2026-11-28T14:00:00Z",
        summary:
          "Higher-for-longer front-end rates directly sustain yields on short-term T-bill savings (mTBILL).",
        assetTag: "mTBILL",
      },
      {
        id: "fc-equity-rates",
        headline:
          "Equities digest Treasury yield stability as investors weigh earnings growth",
        domain: "reuters.com",
        url: "https://www.reuters.com/markets/rates-bonds/",
        publishedAt: "2026-11-28T13:10:00Z",
        summary:
          "Balanced exposure between T-bills (mTBILL) and S&P 500 index (mSPY) reduces single-factor rate risk.",
        assetTag: "mSPY",
      },
    ],
  };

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

export function getCachedFirecrawlCitations(
  promptId: PresetPromptId
): FirecrawlCitation[] {
  return CACHED_FIRECRAWL_CITATIONS[promptId].map((citation) => ({
    ...citation,
  }));
}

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

export function buildPortfolioBrief(params: {
  locale: VoiceLocale;
  promptId: PresetPromptId;
  balances: PortfolioBalancesSummary;
}): PortfolioBriefContent {
  const { locale, promptId, balances } = params;
  const mtbill = balances.mtbill || "0";
  const mspy = balances.mspy || "0";
  const cashOutUsdc = balances.cashOutUsdc || "0.00";

  if (promptId === "inflation-savings") {
    if (locale === "tl") {
      return {
        locale: "tl",
        promptId,
        headline: "Epekto ng Inflation sa Protected Savings (mTBILL)",
        transcript: `Ang iyong ${mtbill} mTBILL Protected Dollar Savings ay nakatali sa short-term US Treasury yields na tumutulong labanan ang lokal na inflation. Habang nakapag-cash out ka na ng $${cashOutUsdc} USDC para sa gastusin, pinoprotektahan ng mTBILL ang halaga ng ipon mo sa dolyar.`,
        disclaimer: EDUCATIONAL_DISCLAIMER,
      };
    }
    return {
      locale: "en",
      promptId,
      headline: "How Inflation Affects Your Protected Savings (mTBILL)",
      transcript: `Your ${mtbill} mTBILL Protected Dollar Savings tracks short-term US Treasury yields designed to cushion purchasing power against local inflation. Alongside $${cashOutUsdc} USDC cashed out for living expenses, keeping reserves in dollar treasuries helps preserve real value.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  if (promptId === "fed-rate-impact") {
    if (locale === "tl") {
      return {
        locale: "tl",
        promptId,
        headline: "Epekto ng Fed Interest Rates sa mTBILL at mSPY",
        transcript: `Kapag mataas ang US Federal Reserve rates, nananatiling matatag ang kita ng iyong ${mtbill} mTBILL Treasury savings habang maaaring gumalaw nang mas maingat ang iyong ${mspy} mSPY equity index. Dahil sa 70/20/10 split mo, balanse ang proteksyon at pangmatagalang paglago.`,
        disclaimer: EDUCATIONAL_DISCLAIMER,
      };
    }
    return {
      locale: "en",
      promptId,
      headline: "Fed Rate Impact on Your mTBILL & mSPY Allocation",
      transcript: `Steady US Federal Reserve policy rates keep short-term Treasury yields elevated for your ${mtbill} mTBILL savings, while your ${mspy} mSPY index holding responds to broader earnings and rate expectations. Your 70/20/10 split balances stability with long-term growth.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  if (locale === "tl") {
    return {
      locale: "tl",
      promptId: "portfolio-move",
      headline: "Daily Market Brief: mTBILL at mSPY Update",
      transcript: `Magandang araw! Sa iyong Payday portfolio ngayon, mayroon kang ${mtbill} mTBILL sa Protected Savings, ${mspy} mSPY sa Micro-Investing, at $${cashOutUsdc} USDC na na-cash out. Nananatiling matatag ang US Treasury yields para sa mTBILL habang bahagyang umakyat ang US equities na sumusuporta sa mSPY.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
    };
  }

  return {
    locale: "en",
    promptId: "portfolio-move",
    headline: "Daily Market Brief: mTBILL & mSPY Update",
    transcript: `Here is your daily Payday portfolio brief: you currently hold ${mtbill} mTBILL in Protected Savings, ${mspy} mSPY in Micro-Investing, and $${cashOutUsdc} USDC cashed out to date. Short-term US Treasury yields remained steady for mTBILL while US large-cap equities edged higher on tech and earnings strength.`,
    disclaimer: EDUCATIONAL_DISCLAIMER,
  };
}
