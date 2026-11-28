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
  it("fetches live Firecrawl citations first and synthesizes synchronized ElevenLabs audio", async () => {
    const fetchLiveCitations = vi.fn().mockResolvedValue([
      {
        headline: "US T-Bill yields steady as Fed holds rate path",
        url: "https://www.reuters.com/markets/us/tbills",
        publishedAt: "2026-11-28T13:00:00Z",
        summary: "Short-term treasuries keep yielding ~4.5%.",
        assetTag: "mTBILL" as const,
      },
    ]);
    const writeCachedCitations = vi.fn();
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
        writeCachedCitations,
        synthesizeLiveAudio,
        getCachedAudioUrl: vi.fn().mockReturnValue(null),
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
    expect(body.transcript).toContain(
      "US T-Bill yields steady as Fed holds rate path"
    );
    expect(synthesizeLiveAudio).toHaveBeenCalledWith(
      expect.objectContaining({
        transcript: expect.stringContaining(
          "US T-Bill yields steady as Fed holds rate path"
        ),
      })
    );
    expect(writeCachedCitations).toHaveBeenCalledWith(
      "portfolio-move",
      expect.arrayContaining([
        expect.objectContaining({
          domain: "reuters.com",
          url: "https://www.reuters.com/markets/us/tbills",
        }),
      ])
    );
  });

  it("falls back independently to cache-aside when Firecrawl exceeds the timeout", async () => {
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
        getCachedAudioUrl: () => null,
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

  it("returns empty citations honestly without dummy data when unconfigured and cache is empty", async () => {
    const unconfiguredRes = await handlePortfolioBriefRequest(
      makeRequest({ locale: "tl", promptId: "fed-rate-impact" }),
      {
        fetchLiveCitations: null,
        getCachedCitations: () => [],
        synthesizeLiveAudio: null,
        getCachedAudioUrl: () => null,
        timeoutMs: 1500,
      }
    );
    expect(unconfiguredRes.status).toBe(200);
    await expect(unconfiguredRes.json()).resolves.toMatchObject({
      locale: "tl",
      promptId: "fed-rate-impact",
      citations: [],
      citationSource: "cache",
      citationFallbackReason: "unconfigured",
      audioSource: "cache",
      audioFallbackReason: "unconfigured",
      audioUrl: null,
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
