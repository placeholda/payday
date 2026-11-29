# ADR 0009: Separate Tailored Demo Videos for Solana and Pollar Tracks

## Status

Accepted

## Context

Cross-track submission rules in `Tracks & Prizes.md` present conflicting video constraints:

- **Solana Overall Track ($5,000)** permits up to 3 minutes, rewarding technical depth, smart contract architecture, and comprehensive product vision.
- **Pollar Track ($500)** enforces a strict 2-minute maximum, requiring laser focus on the Pollar SDK integration, payments flow, and local currency off-ramping.
  Compressing both detailed narratives into a single video risks either running over Pollar's 2-minute limit or shortchanging the Solana Anchor program and AI architecture needed to win the $5,000 top prize.

## Decision

1. Produce **two distinct, tailored demo videos**:
   - **Video 1 (Solana Track - 2m30s)**: Covers the Maria Santos narrative, the onchain `payday-protocol` Anchor program on Solana devnet, the atomic split execution, ElevenLabs bilingual voice interaction, and Firecrawl market context.
   - **Video 2 (Pollar Track - 1m30s)**: Focuses exclusively on the payment received wedge, `@pollar/react` SDK integration, and the seamless 70% cash-out rail to Philippine local e-wallets/banks (GCash).
2. Person D script and record both videos independently during Day 2 afternoon.

## Consequences

- **Positive**: Perfectly satisfies both track time limits; allows maximum technical showcase for Solana judges while delivering an uncluttered, high-impact payment integration video for Pollar judges.
- **Negative**: Increases Person D's recording and editing workload on Day 2.
