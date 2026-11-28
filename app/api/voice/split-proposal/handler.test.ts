import { describe, expect, it, vi } from "vitest";
import { handleVoiceSplitProposalRequest } from "./handler";

function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/voice/split-proposal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handleVoiceSplitProposalRequest", () => {
  it("returns live ElevenLabs audio when synthesis finishes within the 1.5s budget", async () => {
    const synthesizeLive = vi.fn().mockResolvedValue({
      audioUrl: "data:audio/mpeg;base64,LIVE_AUDIO",
    });
    const getCachedAudioUrl = vi
      .fn()
      .mockReturnValue("/audio/split-proposal-tl.mp3");

    const response = await handleVoiceSplitProposalRequest(
      makeRequest({ locale: "tl", amountRaw: "400000000" }),
      { synthesizeLive, getCachedAudioUrl, timeoutMs: 1500 }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.locale).toBe("tl");
    expect(body.source).toBe("live");
    expect(body.audioUrl).toBe("data:audio/mpeg;base64,LIVE_AUDIO");
    expect(body.transcript).toContain("$280");
    expect(body.split).toEqual({
      totalUsdc: "400",
      cashOutUsdc: "280",
      savingsUsdc: "80",
      investUsdc: "40",
    });
  });

  it("falls back to cache-aside audio when live synthesis exceeds the timeout", async () => {
    const synthesizeLive = vi.fn().mockImplementation(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () =>
            reject(new DOMException("Timed out", "AbortError"))
          );
        })
    );
    const getCachedAudioUrl = vi
      .fn()
      .mockReturnValue(
        "https://demo.supabase.co/storage/v1/object/public/voice-cache/split-proposal-en.mp3"
      );

    const response = await handleVoiceSplitProposalRequest(
      makeRequest({ locale: "en", amountRaw: "400000000" }),
      { synthesizeLive, getCachedAudioUrl, timeoutMs: 30 }
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as Record<string, unknown>;
    expect(body.source).toBe("cache");
    expect(body.fallbackReason).toBe("timeout");
    expect(body.audioUrl).toBe(
      "https://demo.supabase.co/storage/v1/object/public/voice-cache/split-proposal-en.mp3"
    );
  });

  it("falls back immediately to cache when ElevenLabs is unconfigured or errors", async () => {
    const getCachedAudioUrl = vi.fn().mockReturnValue(null);

    const unconfiguredRes = await handleVoiceSplitProposalRequest(
      makeRequest({ locale: "tl" }),
      { synthesizeLive: null, getCachedAudioUrl, timeoutMs: 1500 }
    );
    expect(unconfiguredRes.status).toBe(200);
    await expect(unconfiguredRes.json()).resolves.toMatchObject({
      locale: "tl",
      source: "cache",
      fallbackReason: "unconfigured",
      audioUrl: null,
    });

    const erroredRes = await handleVoiceSplitProposalRequest(
      makeRequest({ locale: "en" }),
      {
        synthesizeLive: vi.fn().mockRejectedValue(new Error("ElevenLabs 429")),
        getCachedAudioUrl,
        timeoutMs: 1500,
      }
    );
    expect(erroredRes.status).toBe(200);
    await expect(erroredRes.json()).resolves.toMatchObject({
      locale: "en",
      source: "cache",
      fallbackReason: "error",
    });
  });

  it("returns 400 for malformed JSON bodies", async () => {
    const response = await handleVoiceSplitProposalRequest(
      makeRequest("{bad json"),
      { synthesizeLive: null, getCachedAudioUrl: () => null, timeoutMs: 1500 }
    );
    expect(response.status).toBe(400);
  });
});
