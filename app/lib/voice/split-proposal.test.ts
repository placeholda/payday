import { describe, expect, it } from "vitest";
import {
  DEFAULT_VOICE_LOCALE,
  buildSplitProposal,
  computeSplitAllocation,
  normalizeVoiceLocale,
} from "./split-proposal";

describe("computeSplitAllocation", () => {
  it("computes the 70/20/10 split for $400 USDC with exact raw-unit conservation", () => {
    const split = computeSplitAllocation(400_000_000n);
    expect(split).toEqual({
      totalRaw: 400_000_000n,
      cashOutRaw: 280_000_000n,
      savingsRaw: 80_000_000n,
      investRaw: 40_000_000n,
      totalUsdc: "400",
      cashOutUsdc: "280",
      savingsUsdc: "80",
      investUsdc: "40",
    });
  });

  it("conserves odd raw-unit remainders so the three tiers always sum to totalRaw", () => {
    const split = computeSplitAllocation(101n);
    expect(split.cashOutRaw + split.savingsRaw + split.investRaw).toBe(101n);
  });
});

describe("normalizeVoiceLocale", () => {
  it("defaults to Tagalog (tl) for the Philippine persona and accepts en/tl", () => {
    expect(DEFAULT_VOICE_LOCALE).toBe("tl");
    expect(normalizeVoiceLocale("en")).toBe("en");
    expect(normalizeVoiceLocale("tl")).toBe("tl");
    expect(normalizeVoiceLocale("fr")).toBe("tl");
    expect(normalizeVoiceLocale(undefined)).toBe("tl");
  });
});

describe("buildSplitProposal", () => {
  it("generates Tagalog transcript containing the 70/20/10 tiers and educational disclaimer", () => {
    const proposal = buildSplitProposal(400_000_000n, "tl");
    expect(proposal.locale).toBe("tl");
    expect(proposal.transcript).toContain("$400");
    expect(proposal.transcript).toContain("70%");
    expect(proposal.transcript).toContain("$280");
    expect(proposal.transcript).toContain("20%");
    expect(proposal.transcript).toContain("$80");
    expect(proposal.transcript).toContain("10%");
    expect(proposal.transcript).toContain("$40");
    expect(proposal.disclaimer).toMatch(/educational budgeting/i);
  });

  it("generates English transcript containing the 70/20/10 tiers", () => {
    const proposal = buildSplitProposal(400_000_000n, "en");
    expect(proposal.locale).toBe("en");
    expect(proposal.transcript).toContain("Instant Cash Out ($280)");
    expect(proposal.transcript).toContain("Protected Dollar Savings ($80)");
    expect(proposal.transcript).toContain("Micro-Investing ($40)");
  });
});
