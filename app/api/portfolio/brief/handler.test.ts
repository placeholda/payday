import { describe, expect, it, vi } from "vitest";
import { handlePortfolioBriefRequest } from "./handler";

function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/portfolio/brief", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handlePortfolioBriefRequest", () => {
  it("returns live Firecrawl citations and live ElevenLabs audio within the timeout budget", async () => {
    const fetchLiveCitations = vi.fn().mockResolvedValue([
      {
        headline: "US T-Bill yields steady as Fed holds rate path",
        url: "https://www.reuters.com/markets/us/tbills",
        publishedAt: "2026-11-28T13:00:00Z",
        summary: "Short-term treasuries keep yielding ~4.5%.",
        assetTag: "mTBILL" as const,
      },
    ]);
    const synthesizeLiveAudio = vi.fn().mockResolvedValue({
      audioUrl: "data:audio/mpeg;base64,LIVE_BRIEF_AUDIO",
    });

    const response = await handlePortfolioBriefRequest(
      makeRequest({
        locale: "en",
        promptId: "portfolio-move",
        balances: { mtbill: "80", mspy: "40", cashOutUsdc: "280.00" },
      }),
      {
        fetchLiveCitations,
        getCachedCitations: vi.fn().mockResolvedValue([]),
        synthesizeLiveAudio,
        getCachedAudioUrl: vi.fn().mockReturnValue("/audio/daily-brief-en.mp3"),
        timeoutMs: 1500,
      }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.locale).toBe("en");
    expect(body.promptId).toBe("portfolio-move");
    expect(body.citationSource).toBe("live");
    expect(body.audioSource).toBe("live");
    expect(body.audioUrl).toBe("data:audio/mpeg;base64,LIVE_BRIEF_AUDIO");
    expect(body.citations).toHaveLength(1);
    expect((body.citations as Array<Record<string, unknown>>)[0]).toMatchObject(
      {
        headline: "US T-Bill yields steady as Fed holds rate path",
        domain: "reuters.com",
        url: "https://www.reuters.com/markets/us/tbills",
        publishedAt: "2026-11-28T13:00:00Z",
      }
    );
  });

  it("falls back independently to cache-aside when Firecrawl exceeds the 1.5s timeout", async () => {
    const fetchLiveCitations = vi.fn().mockImplementation(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () =>
            reject(new DOMException("Timed out", "AbortError"))
          );
        })
    );
    const getCachedCitations = vi.fn().mockResolvedValue([
      {
        id: "cached-1",
        headline: "Cached Treasury yield commentary",
        domain: "home.treasury.gov",
        url: "https://home.treasury.gov/rates",
        publishedAt: "2026-11-28T12:00:00Z",
        summary: "Cached summary.",
        assetTag: "mTBILL" as const,
      },
    ]);
    const synthesizeLiveAudio = vi.fn().mockResolvedValue({
      audioUrl: "data:audio/mpeg;base64,LIVE_AUDIO",
    });

    const response = await handlePortfolioBriefRequest(
      makeRequest({ locale: "tl", promptId: "inflation-savings" }),
      {
        fetchLiveCitations,
        getCachedCitations,
        synthesizeLiveAudio,
        getCachedAudioUrl: () => "/audio/daily-brief-tl.mp3",
        timeoutMs: 30,
      }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.citationSource).toBe("cache");
    expect(body.citationFallbackReason).toBe("timeout");
    expect(body.audioSource).toBe("live");
    expect((body.citations as Array<Record<string, unknown>>)[0].headline).toBe(
      "Cached Treasury yield commentary"
    );
  });

  it("falls back to cache when providers are unconfigured or return errors", async () => {
    const cachedCitation = {
      id: "cached-1",
      headline: "Cached S&P 500 brief",
      domain: "reuters.com",
      url: "https://www.reuters.com/markets/us/",
      publishedAt: "2026-11-28T12:00:00Z",
      summary: "Cached.",
      assetTag: "mSPY" as const,
    };

    const unconfiguredRes = await handlePortfolioBriefRequest(
      makeRequest({ locale: "tl", promptId: "fed-rate-impact" }),
      {
        fetchLiveCitations: null,
        getCachedCitations: () => [cachedCitation],
        synthesizeLiveAudio: null,
        getCachedAudioUrl: () => "/audio/daily-brief-tl.mp3",
        timeoutMs: 1500,
      }
    );
    expect(unconfiguredRes.status).toBe(200);
    await expect(unconfiguredRes.json()).resolves.toMatchObject({
      locale: "tl",
      promptId: "fed-rate-impact",
      citationSource: "cache",
      citationFallbackReason: "unconfigured",
      audioSource: "cache",
      audioFallbackReason: "unconfigured",
      audioUrl: "/audio/daily-brief-tl.mp3",
    });

    const errorRes = await handlePortfolioBriefRequest(
      makeRequest({ locale: "en" }),
      {
        fetchLiveCitations: vi
          .fn()
          .mockRejectedValue(new Error("Firecrawl 502")),
        getCachedCitations: () => [cachedCitation],
        synthesizeLiveAudio: vi
          .fn()
          .mockRejectedValue(new Error("ElevenLabs 429")),
        getCachedAudioUrl: () => "/audio/daily-brief-en.mp3",
        timeoutMs: 1500,
      }
    );
    expect(errorRes.status).toBe(200);
    await expect(errorRes.json()).resolves.toMatchObject({
      citationSource: "cache",
      citationFallbackReason: "error",
      audioSource: "cache",
      audioFallbackReason: "error",
    });
  });

  it("returns 400 for malformed JSON bodies", async () => {
    const response = await handlePortfolioBriefRequest(makeRequest("{bad"), {
      fetchLiveCitations: null,
      getCachedCitations: () => [],
      synthesizeLiveAudio: null,
      getCachedAudioUrl: () => null,
      timeoutMs: 1500,
    });
    expect(response.status).toBe(400);
  });
});
