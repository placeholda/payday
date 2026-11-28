// Supabase Edge Function: portfolio-market-brief (ADR 0006 & ADR 0013)
// Orchestrates Firecrawl structured market citations + ElevenLabs bilingual voice
// with a strict 1,500ms timeout and instant Supabase cache-aside fallback.

const API_TIMEOUT_MS = 1500;
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
const DEFAULT_MODEL_ID = "eleven_multilingual_v2";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type VoiceLocale = "tl" | "en";
type PresetPromptId =
  | "portfolio-move"
  | "inflation-savings"
  | "fed-rate-impact";

const QUERIES: Record<PresetPromptId, string> = {
  "portfolio-move":
    "S&P 500 stock market today US Treasury bill yields daily brief",
  "inflation-savings":
    "Philippines inflation USD Treasury bills real yield savings protection",
  "fed-rate-impact":
    "Federal Reserve interest rate outlook short term US Treasury bill yields",
};

function normalizeLocale(value: unknown): VoiceLocale {
  return value === "en" ? "en" : "tl";
}

function normalizePromptId(value: unknown): PresetPromptId {
  if (
    value === "portfolio-move" ||
    value === "inflation-savings" ||
    value === "fed-rate-impact"
  ) {
    return value;
  }
  return "portfolio-move";
}

function buildBriefText(
  locale: VoiceLocale,
  promptId: PresetPromptId,
  mtbill: string,
  mspy: string,
  cashOutUsdc: string
): { headline: string; transcript: string } {
  if (promptId === "inflation-savings") {
    return locale === "tl"
      ? {
          headline: "Epekto ng Inflation sa Protected Savings (mTBILL)",
          transcript: `Ang iyong ${mtbill} mTBILL Protected Dollar Savings ay nakatali sa short-term US Treasury yields na tumutulong labanan ang lokal na inflation. Habang nakapag-cash out ka na ng $${cashOutUsdc} USDC para sa gastusin, pinoprotektahan ng mTBILL ang halaga ng ipon mo sa dolyar.`,
        }
      : {
          headline: "How Inflation Affects Your Protected Savings (mTBILL)",
          transcript: `Your ${mtbill} mTBILL Protected Dollar Savings tracks short-term US Treasury yields designed to cushion purchasing power against local inflation. Alongside $${cashOutUsdc} USDC cashed out for living expenses, keeping reserves in dollar treasuries helps preserve real value.`,
        };
  }

  if (promptId === "fed-rate-impact") {
    return locale === "tl"
      ? {
          headline: "Epekto ng Fed Interest Rates sa mTBILL at mSPY",
          transcript: `Kapag mataas ang US Federal Reserve rates, nananatiling matatag ang kita ng iyong ${mtbill} mTBILL Treasury savings habang maaaring gumalaw nang mas maingat ang iyong ${mspy} mSPY equity index. Dahil sa 70/20/10 split mo, balanse ang proteksyon at pangmatagalang paglago.`,
        }
      : {
          headline: "Fed Rate Impact on Your mTBILL & mSPY Allocation",
          transcript: `Steady US Federal Reserve policy rates keep short-term Treasury yields elevated for your ${mtbill} mTBILL savings, while your ${mspy} mSPY index holding responds to broader earnings and rate expectations. Your 70/20/10 split balances stability with long-term growth.`,
        };
  }

  return locale === "tl"
    ? {
        headline: "Daily Market Brief: mTBILL at mSPY Update",
        transcript: `Magandang araw! Sa iyong Payday portfolio ngayon, mayroon kang ${mtbill} mTBILL sa Protected Savings, ${mspy} mSPY sa Micro-Investing, at $${cashOutUsdc} USDC na na-cash out. Nananatiling matatag ang US Treasury yields para sa mTBILL habang bahagyang umakyat ang US equities na sumusuporta sa mSPY.`,
      }
    : {
        headline: "Daily Market Brief: mTBILL & mSPY Update",
        transcript: `Here is your daily Payday portfolio brief: you currently hold ${mtbill} mTBILL in Protected Savings, ${mspy} mSPY in Micro-Investing, and $${cashOutUsdc} USDC cashed out to date. Short-term US Treasury yields remained steady for mTBILL while US large-cap equities edged higher on tech and earnings strength.`,
      };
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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  let body: {
    locale?: unknown;
    promptId?: unknown;
    balances?: { mtbill?: string; mspy?: string; cashOutUsdc?: string };
  } = {};

  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const locale = normalizeLocale(body.locale);
  const promptId = normalizePromptId(body.promptId);
  const mtbill = body.balances?.mtbill || "0";
  const mspy = body.balances?.mspy || "0";
  const cashOutUsdc = body.balances?.cashOutUsdc || "0.00";

  const { headline, transcript } = buildBriefText(
    locale,
    promptId,
    mtbill,
    mspy,
    cashOutUsdc
  );

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
  const elevenLabsKey = Deno.env.get("ELEVENLABS_API_KEY");
  const voiceId = Deno.env.get("ELEVENLABS_VOICE_ID") || DEFAULT_VOICE_ID;

  const fallbackAudioUrl = supabaseUrl
    ? `${supabaseUrl}/storage/v1/object/public/voice-cache/daily-brief-${locale}.mp3`
    : `/audio/daily-brief-${locale}.mp3`;

  const [citationsResult, audioResult] = await Promise.all([
    (async () => {
      if (firecrawlKey) {
        try {
          const res = await fetch("https://api.firecrawl.dev/v1/search", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${firecrawlKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ query: QUERIES[promptId], limit: 3 }),
            signal: AbortSignal.timeout(API_TIMEOUT_MS),
          });
          if (res.ok) {
            const payload = (await res.json()) as {
              data?: Array<{
                title?: string;
                url?: string;
                description?: string;
                publishedAt?: string;
                metadata?: { publishedTime?: string; modifiedTime?: string };
              }>;
            };
            const items = (payload.data ?? []).flatMap((d, idx) => {
              const title = d.title?.trim();
              const parsed = d.url ? parseSafeHttpUrl(d.url) : null;
              if (!title || !parsed) return [];
              return [
                {
                  id: `fc-edge-${idx + 1}`,
                  headline: title,
                  domain: parsed.hostname.replace(/^www\./, ""),
                  url: parsed.toString(),
                  publishedAt:
                    d.publishedAt ||
                    d.metadata?.publishedTime ||
                    d.metadata?.modifiedTime ||
                    new Date().toISOString(),
                  summary: d.description ?? "",
                  assetTag: idx === 0 ? "mSPY" : "mTBILL",
                },
              ];
            });
            if (items.length > 0) {
              return { citations: items, citationSource: "live" as const };
            }
          }
        } catch {
          // Fall through to Supabase Postgres cache-aside read.
        }
      }

      if (supabaseUrl && supabaseAnonKey) {
        try {
          const cacheRes = await fetch(
            `${supabaseUrl}/rest/v1/market_brief_citations?prompt_id=eq.${promptId}&order=published_at.desc&limit=4`,
            {
              headers: {
                apikey: supabaseAnonKey,
                Authorization: `Bearer ${supabaseAnonKey}`,
              },
              signal: AbortSignal.timeout(400),
            }
          );
          if (cacheRes.ok) {
            const rows = (await cacheRes.json()) as Array<{
              id: string;
              headline: string;
              domain: string;
              url: string;
              published_at: string;
              summary: string;
              asset_tag: string;
            }>;
            if (rows.length > 0) {
              return {
                citations: rows.map((r) => ({
                  id: r.id,
                  headline: r.headline,
                  domain: r.domain,
                  url: r.url,
                  publishedAt: r.published_at,
                  summary: r.summary,
                  assetTag: r.asset_tag,
                })),
                citationSource: "cache" as const,
                citationFallbackReason: firecrawlKey ? "timeout" : "unconfigured",
              };
            }
          }
        } catch {
          // Return empty to let caller use bundled fallback.
        }
      }

      return {
        citations: [],
        citationSource: "cache" as const,
        citationFallbackReason: firecrawlKey ? "error" : "unconfigured",
      };
    })(),
    (async () => {
      if (!elevenLabsKey) {
        return {
          audioUrl: fallbackAudioUrl,
          audioSource: "cache" as const,
          audioFallbackReason: "unconfigured",
        };
      }
      try {
        const res = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
          {
            method: "POST",
            headers: {
              "xi-api-key": elevenLabsKey,
              "Content-Type": "application/json",
              Accept: "audio/mpeg",
            },
            body: JSON.stringify({
              text: transcript,
              model_id: DEFAULT_MODEL_ID,
            }),
            signal: AbortSignal.timeout(API_TIMEOUT_MS),
          }
        );
        if (!res.ok) throw new Error(`ElevenLabs HTTP ${res.status}`);
        const buffer = new Uint8Array(await res.arrayBuffer());
        let binary = "";
        for (let i = 0; i < buffer.byteLength; i += 1) {
          binary += String.fromCharCode(buffer[i]);
        }
        return {
          audioUrl: `data:audio/mpeg;base64,${btoa(binary)}`,
          audioSource: "live" as const,
        };
      } catch (err) {
        const isTimeout =
          err instanceof DOMException && err.name === "TimeoutError";
        return {
          audioUrl: fallbackAudioUrl,
          audioSource: "cache" as const,
          audioFallbackReason: isTimeout ? "timeout" : "error",
        };
      }
    })(),
  ]);

  return new Response(
    JSON.stringify({
      locale,
      promptId,
      headline,
      transcript,
      disclaimer: "Educational budgeting assistant; not financial advice.",
      ...citationsResult,
      ...audioResult,
    }),
    { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  );
});
