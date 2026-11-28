import { formatUsdcAmount } from "../salary/spl-token";

export type VoiceLocale = "tl" | "en";

export const DEFAULT_VOICE_LOCALE: VoiceLocale = "tl";

export const EDUCATIONAL_DISCLAIMER =
  "Educational budgeting assistant; not financial advice.";

export type SplitAllocation = {
  totalRaw: bigint;
  cashOutRaw: bigint;
  savingsRaw: bigint;
  investRaw: bigint;
  totalUsdc: string;
  cashOutUsdc: string;
  savingsUsdc: string;
  investUsdc: string;
};

export type SplitProposal = {
  locale: VoiceLocale;
  headline: string;
  transcript: string;
  disclaimer: string;
  split: SplitAllocation;
};

export function normalizeVoiceLocale(value: unknown): VoiceLocale {
  return value === "en" ? "en" : DEFAULT_VOICE_LOCALE;
}

export function computeSplitAllocation(amountRaw: bigint): SplitAllocation {
  const cashOutRaw = (amountRaw * 70n) / 100n;
  const savingsRaw = (amountRaw * 20n) / 100n;
  const investRaw = amountRaw - cashOutRaw - savingsRaw;

  return {
    totalRaw: amountRaw,
    cashOutRaw,
    savingsRaw,
    investRaw,
    totalUsdc: formatUsdcAmount(amountRaw),
    cashOutUsdc: formatUsdcAmount(cashOutRaw),
    savingsUsdc: formatUsdcAmount(savingsRaw),
    investUsdc: formatUsdcAmount(investRaw),
  };
}

export function buildSplitProposal(
  amountRaw: bigint,
  locale: VoiceLocale
): SplitProposal {
  const split = computeSplitAllocation(amountRaw);

  if (locale === "tl") {
    return {
      locale: "tl",
      headline: `Mungkahing 70/20/10 Payday Split ($${split.totalUsdc} USDC)`,
      transcript: `Dumating na ang $${split.totalUsdc} USDC bayad mula sa iyong US client! Narito ang mungkahing 70/20/10 Payday split: 70% Instant Cash Out ($${split.cashOutUsdc}) para sa GCash o lokal na bangko, 20% Protected Dollar Savings ($${split.savingsUsdc}) sa mTBILL, at 10% Micro-Investing ($${split.investUsdc}) sa mSPY.`,
      disclaimer: EDUCATIONAL_DISCLAIMER,
      split,
    };
  }

  return {
    locale: "en",
    headline: `Proposed 70/20/10 Payday Split ($${split.totalUsdc} USDC)`,
    transcript: `Your $${split.totalUsdc} USDC payment from your US client has arrived! Here is your proposed 70/20/10 Payday split: 70% Instant Cash Out ($${split.cashOutUsdc}) to your local bank or GCash, 20% Protected Dollar Savings ($${split.savingsUsdc}) in mTBILL, and 10% Micro-Investing ($${split.investUsdc}) in mSPY.`,
    disclaimer: EDUCATIONAL_DISCLAIMER,
    split,
  };
}
