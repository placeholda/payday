import { describe, expect, it } from "vitest";
import {
  DEFAULT_PROMPT_ID,
  PRESET_PROMPTS,
  buildPortfolioBrief,
  normalizeFirecrawlCitations,
  normalizePromptId,
} from "./market-brief";

describe("market-brief domain", () => {
  it("exposes preset conversational prompt chips and normalizes unknown prompt IDs", () => {
    const labels = PRESET_PROMPTS.map((p) => p.label);
    expect(labels).toContain("Why did my portfolio move today?");
    expect(labels).toContain("How does inflation affect my savings?");
    expect(normalizePromptId("inflation-savings")).toBe("inflation-savings");
    expect(normalizePromptId("unknown-chip")).toBe(DEFAULT_PROMPT_ID);
    expect(normalizePromptId(undefined)).toBe(DEFAULT_PROMPT_ID);
  });

  it("synchronizes bilingual English and Tagalog briefs with live Firecrawl citations and balances", () => {
    const liveCitations = normalizeFirecrawlCitations([
      {
        headline: "S&P 500 closes higher on strong US tech earnings",
        url: "https://www.reuters.com/markets/us/sp500-earnings",
        publishedAt: "2026-11-28T13:30:00Z",
        summary: "Tech leaders lifted US equities.",
        assetTag: "mSPY",
      },
    ]);

    const enBrief = buildPortfolioBrief({
      locale: "en",
      promptId: "portfolio-move",
      balances: {
        mtbill: "80",
        mspy: "40",
        cashOutUsdc: "280.00",
      },
      citations: liveCitations,
    });

    expect(enBrief.locale).toBe("en");
    expect(enBrief.promptId).toBe("portfolio-move");
    expect(enBrief.transcript).toContain("80 mTBILL");
    expect(enBrief.transcript).toContain("40 mSPY");
    expect(enBrief.transcript).toContain("reuters.com");
    expect(enBrief.transcript).toContain(
      "S&P 500 closes higher on strong US tech earnings"
    );
    expect(enBrief.disclaimer).toBe(
      "Educational budgeting assistant; not financial advice."
    );

    const tlBrief = buildPortfolioBrief({
      locale: "tl",
      promptId: "inflation-savings",
      balances: {
        mtbill: "80",
        mspy: "40",
        cashOutUsdc: "280.00",
      },
      citations: liveCitations,
    });

    expect(tlBrief.locale).toBe("tl");
    expect(tlBrief.promptId).toBe("inflation-savings");
    expect(tlBrief.transcript).toContain("mTBILL");
    expect(tlBrief.transcript).toContain("reuters.com");
    expect(tlBrief.disclaimer).toBe(
      "Educational budgeting assistant; not financial advice."
    );
  });

  it("normalizes Firecrawl citations, strips unsafe URLs, and deduplicates by URL", () => {
    const normalized = normalizeFirecrawlCitations([
      {
        headline:
          "Short-term Treasury yields hold near 4.5% ahead of Fed minutes",
        url: "https://www.reuters.com/markets/us/treasury-yields-2026",
        publishedAt: "2026-11-28T12:00:00Z",
        summary: "3-month T-bills remain attractive for dollar savers.",
        assetTag: "mTBILL",
      },
      {
        headline: "Duplicate Reuters link",
        url: "https://www.reuters.com/markets/us/treasury-yields-2026",
        publishedAt: "2026-11-28T12:00:00Z",
      },
      {
        headline: "Unsafe script link",
        url: "javascript:alert(1)",
      },
      {
        headline: "   ",
        url: "https://bloomberg.com/missing-headline",
      },
    ]);

    expect(normalized).toHaveLength(1);
    expect(normalized[0]).toMatchObject({
      headline:
        "Short-term Treasury yields hold near 4.5% ahead of Fed minutes",
      domain: "reuters.com",
      url: "https://www.reuters.com/markets/us/treasury-yields-2026",
      publishedAt: "2026-11-28T12:00:00Z",
      assetTag: "mTBILL",
    });
  });
});
