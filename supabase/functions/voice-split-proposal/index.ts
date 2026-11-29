// Supabase Edge Function: voice-split-proposal (ADR 0006)
// Attempts live ElevenLabs multilingual synthesis with a strict 1,500ms timeout
// and falls back immediately to cached Supabase Storage audio for sub-500ms UX.

const ELEVENLABS_TIMEOUT_MS = 1500;
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah (multilingual)
const DEFAULT_MODEL_ID = "eleven_multilingual_v2";
const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type VoiceLocale = "tl" | "en";

function normalizeLocale(value: unknown): VoiceLocale {
  return value === "en" ? "en" : "tl";
}

function formatUsd(amountRaw: bigint): string {
  const whole = amountRaw / 1_000_000n;
  const rem = amountRaw % 1_000_000n;
  if (rem === 0n) return whole.toString();
  const cents = (rem / 10_000n).toString().padStart(2, "0");
  return `${whole.toString()}.${cents}`;
}

function buildProposal(amountRaw: bigint, locale: VoiceLocale) {
  const cashOutRaw = (amountRaw * 70n) / 100n;
  const savingsRaw = (amountRaw * 20n) / 100n;
  const investRaw = amountRaw - cashOutRaw - savingsRaw;

  const total = formatUsd(amountRaw);
  const cashOut = formatUsd(cashOutRaw);
  const savings = formatUsd(savingsRaw);
  const invest = formatUsd(investRaw);

  const headline =
    locale === "tl"
      ? `Mungkahing 70/20/10 Payday Split ($${total} USDC)`
      : `Proposed 70/20/10 Payday Split ($${total} USDC)`;

  const transcript =
    locale === "tl"
      ? `Dumating na ang $${total} USDC bayad mula sa iyong US client! Narito ang mungkahing 70/20/10 Payday split: 70% Instant Cash Out ($${cashOut}) para sa GCash o lokal na bangko, 20% Protected Dollar Savings ($${savings}) sa mTBILL, at 10% Micro-Investing ($${invest}) sa mSPY.`
      : `Your $${total} USDC payment from your US client has arrived! Here is your proposed 70/20/10 Payday split: 70% Instant Cash Out ($${cashOut}) to your local bank or GCash, 20% Protected Dollar Savings ($${savings}) in mTBILL, and 10% Micro-Investing ($${invest}) in mSPY.`;

  return {
    locale,
    headline,
    transcript,
    disclaimer: "Educational budgeting assistant; not financial advice.",
    split: {
      totalUsdc: total,
      cashOutUsdc: cashOut,
      savingsUsdc: savings,
      investUsdc: invest,
    },
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  let body: { locale?: unknown; amountRaw?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }

  const locale = normalizeLocale(body.locale);
  const amountRaw =
    typeof body.amountRaw === "string" && /^\d+$/.test(body.amountRaw)
      ? BigInt(body.amountRaw)
      : 400_000_000n;

  const proposal = buildProposal(amountRaw, locale);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const fallbackAudioUrl = supabaseUrl
    ? `${supabaseUrl}/storage/v1/object/public/voice-cache/split-proposal-${locale}.mp3`
    : null;

  const apiKey = Deno.env.get("ELEVENLABS_API_KEY");
  const voiceId = Deno.env.get("ELEVENLABS_VOICE_ID") || DEFAULT_VOICE_ID;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        ...proposal,
        audioUrl: fallbackAudioUrl,
        source: "cache",
        fallbackReason: "unconfigured",
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }

  try {
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "xi-api-key": apiKey,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body: JSON.stringify({
          text: proposal.transcript,
          model_id: DEFAULT_MODEL_ID,
        }),
        signal: AbortSignal.timeout(ELEVENLABS_TIMEOUT_MS),
      }
    );

    if (!res.ok) {
      throw new Error(`ElevenLabs HTTP ${res.status}`);
    }

    const buffer = new Uint8Array(await res.arrayBuffer());
    let binary = "";
    for (let i = 0; i < buffer.byteLength; i += 1) {
      binary += String.fromCharCode(buffer[i]);
    }
    const audioUrl = `data:audio/mpeg;base64,${btoa(binary)}`;

    return new Response(
      JSON.stringify({
        ...proposal,
        audioUrl,
        source: "live",
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  } catch (err) {
    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    return new Response(
      JSON.stringify({
        ...proposal,
        audioUrl: fallbackAudioUrl,
        source: "cache",
        fallbackReason: isTimeout ? "timeout" : "error",
      }),
      { headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
