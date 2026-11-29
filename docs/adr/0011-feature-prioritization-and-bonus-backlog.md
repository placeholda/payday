# ADR 0011: Feature Prioritization - Golden Path Lock and "If-Time-Permits" Bonus Tier

## Status

Accepted

## Context

A strict 48-hour timeline with multiple sponsor integrations requires clear guardrails. While secondary features (streaks, gamification badges, savings challenges, multi-asset selectors, and email alerts) enhance long-term retention, attempting to build them before completing the core onchain and AI pipelines threatens the Saturday noon feature freeze.

## Decision

1. Establish a strict two-tier backlog:
   - **Tier 1 (Mandatory P0 - Golden Path)**:
     1. Wallet connect & one-click salary simulation ($400 devnet USDC).
     2. Bilingual voice narration and split confirmation (ElevenLabs in EN and Tagalog).
     3. Non-custodial atomic split execution (Anchor program on devnet).
     4. Local fiat cash-out rail (Pollar GCash/bank modal).
     5. Portfolio overview with cited market news (Firecrawl + Supabase cache).
   - **Tier 2 (Bonus Backlog - "If Time Permits")**:
     1. Savings goal streaks and gamification badges.
     2. Weekly micro-savings challenges.
     3. Multi-asset investment picker (e.g., tech basket vs. broad market).
     4. Email/push notification triggers.
2. Tier 2 features will only be unlocked if the Tier 1 pipeline and video recording are fully completed before the internal deadline.

## Consequences

- **Positive**: Guarantees the team does not miss the feature freeze or submission window; preserves ideas without letting them derail the critical path.
- **Negative**: Requires discipline to defer secondary ideas until the core flow is tested and stable.
