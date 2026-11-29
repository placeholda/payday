// Supabase Edge Function: portfolio-market-brief (ADR 0006 & ADR 0013)
// Fetches live Firecrawl market citations first, synchronizes the bilingual brief
// transcript with those citations, and synthesizes ElevenLabs voice audio.

const API_TIMEOUT_MS = 8000;
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL";
const DEFAULT_MODEL_ID = "eleven_v4";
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

type Citation = {
  id: string;
  headline: string;
  domain: string;
  url: string;
  publishedAt: string;
  summary: string;
  assetTag: string;
};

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

function buildLiveContext(locale: VoiceLocale, citations: Citation[]): string {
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

function buildBriefText(
  locale: VoiceLocale,
  promptId: PresetPromptId,
  mtbill: string,
  mspy: string,
  cashOutUsdc: string,
  citations: Citation[]
): { headline: string; transcript: string } {
  const liveContext = buildLiveContext(locale, citations);

  if (promptId === "inflation-savings") {
    return locale === "tl"
      ? {
          headline: "Epekto ng Inflation sa Protected Savings (mTBILL)",
          transcript: `Mayroon kang ${mtbill} mTBILL sa Protected Dollar Savings at $${cashOutUsdc} USDC na na-cash out. ${liveContext} Tinutulungan ng mTBILL na protektahan ang halaga ng ipon mo laban sa inflation.`,
        }
      : {
          headline: "How Inflation Affects Your Protected Savings (mTBILL)",
          transcript: `You hold ${mtbill} mTBILL in Protected Dollar Savings with $${cashOutUsdc} USDC cashed out so far. ${liveContext} Holding short-term US Treasury equivalents helps cushion purchasing power against inflation.`,
        };
  }

  if (promptId === "fed-rate-impact") {
    return locale === "tl"
      ? {
          headline: "Epekto ng Fed Interest Rates sa mTBILL at mSPY",
          transcript: `Sa iyong ${mtbill} mTBILL savings at ${mspy} mSPY micro-investing allocation: ${liveContext} Mahalaga ang galaw ng Fed interest rates sa kita ng Treasury savings at galaw ng equities.`,
        }
      : {
          headline: "Fed Rate Impact on Your mTBILL & mSPY Allocation",
          transcript: `Across your ${mtbill} mTBILL savings and ${mspy} mSPY index allocation: ${liveContext} Federal Reserve rate policy directly shapes short-term Treasury yields and equity market sentiment.`,
        };
  }

  return locale === "tl"
    ? {
        headline: "Daily Market Brief: mTBILL at mSPY Update",
        transcript: `Magandang araw! Mayroon kang ${mtbill} mTBILL sa Protected Savings, ${mspy} mSPY sa Micro-Investing, at $${cashOutUsdc} USDC na na-cash out. ${liveContext}`,
      }
    : {
        headline: "Daily Market Brief: mTBILL & mSPY Update",
        transcript: `Here is your daily Payday portfolio brief: you currently hold ${mtbill} mTBILL in Protected Savings, ${mspy} mSPY in Micro-Investing, and $${cashOutUsdc} USDC cashed out to date. ${liveContext}`,
      };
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

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const firecrawlKey = Deno.env.get("FIRECRAWL_API_KEY");
  const elevenLabsKey = Deno.env.get("ELEVENLABS_API_KEY");
  const voiceId = Deno.env.get("ELEVENLABS_VOICE_ID") || DEFAULT_VOICE_ID;

  // Step 1: Fetch real Firecrawl citations first.
  let citations: Citation[] = [];
  let citationSource: "live" | "cache" = "cache";
  let citationFallbackReason: string | undefined;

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
              id: `fc-${promptId}-${idx + 1}`,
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
          citations = items;
          citationSource = "live";

          if (supabaseUrl && supabaseServiceRoleKey) {
            const scrapedAt = new Date().toISOString();
            const rows = items.map((item) => ({
              id: item.id,
              prompt_id: promptId,
              headline: item.headline,
              domain: item.domain,
              url: item.url,
              published_at: item.publishedAt,
              summary: item.summary,
              asset_tag: item.assetTag,
              scraped_at: scrapedAt,
            }));
            void fetch(`${supabaseUrl}/rest/v1/market_brief_citations`, {
              method: "POST",
              headers: {
                apikey: supabaseServiceRoleKey,
                Authorization: `Bearer ${supabaseServiceRoleKey}`,
                "Content-Type": "application/json",
                Prefer: "resolution=merge-duplicates",
              },
              body: JSON.stringify(rows),
              signal: AbortSignal.timeout(1500),
            }).catch(() => {
              // Best-effort write-through cache; ignore transient DB errors.
            });
          }
        }
      }
    } catch {
      citationFallbackReason = "timeout";
    }
  } else {
    citationFallbackReason = "unconfigured";
  }

  if (citations.length === 0 && supabaseUrl && supabaseAnonKey) {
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
        citations = rows.map((r) => ({
          id: r.id,
          headline: r.headline,
          domain: r.domain,
          url: r.url,
          publishedAt: r.published_at,
          summary: r.summary,
          assetTag: r.asset_tag,
        }));
      }
    } catch {
      // No cached rows available.
    }
  }

  // Step 2: Build synchronized transcript with live Firecrawl citations.
  const { headline, transcript } = buildBriefText(
    locale,
    promptId,
    mtbill,
    mspy,
    cashOutUsdc,
    citations
  );

  // Step 3: Synthesize synchronized transcript with ElevenLabs.
  let audioUrl: string | null = null;
  let audioSource: "live" | "cache" = "cache";
  let audioFallbackReason: string | undefined;

  if (!elevenLabsKey) {
    audioFallbackReason = "unconfigured";
  } else {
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
      audioUrl = `data:audio/mpeg;base64,${btoa(binary)}`;
      audioSource = "live";
    } catch (err) {
      const isTimeout =
        err instanceof DOMException && err.name === "TimeoutError";
      audioFallbackReason = isTimeout ? "timeout" : "error";
    }
  }

  return new Response(
    JSON.stringify({
      locale,
      promptId,
      headline,
      transcript,
      disclaimer: "Educational budgeting assistant; not financial advice.",
      citations,
      citationSource,
      ...(citationFallbackReason ? { citationFallbackReason } : {}),
      audioUrl,
      audioSource,
      ...(audioFallbackReason ? { audioFallbackReason } : {}),
    }),
    { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
  );
});
