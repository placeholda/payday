# Spec: Payday Core Protocol & Web Application

**Triage Label:** `ready-for-agent`  
**Feature Slug:** `payday-core`  
**Related ADRs:** ADR 0001 through ADR 0015  
**Glossary:** [`docs/GLOSSARY.md`](file:///home/nandom/Desktop/projects/payday/docs/GLOSSARY.md)

---

## Problem Statement

As an emerging-market freelancer (such as Maria in Manila earning $400 USDC per project from international clients), getting paid in stablecoins is seamless, but managing what happens next is painful and intimidating:

1. **Immediate Liquidity Pressures:** I have urgent, non-negotiable living expenses in local fiat (PHP) for rent and food, forcing me to cash out 100% of my earnings immediately through high-fee, fragmented off-ramps.
2. **Inflation Erosion & Lack of Savings:** Leaving money in local fiat accounts erodes my purchasing power against high domestic inflation, yet I lack an automated mechanism to retain a protected dollar savings buffer.
3. **High Cognitive & Access Barriers to Global Investing:** Global financial markets (like the S&P 500 or US Treasuries) are intimidating, walled off behind accredited-investor KYC, complex jargon, and English-only brokerages. I don't know why assets move, nor do I have the time or habit to manage an investment portfolio.
4. **Fear of Unregulated Lockup:** I cannot trust custodial apps or centralized intermediaries that hold my payroll or attempt to act as speculative trading brokers.

---

## Solution

Payday is a non-custodial, voice-first web application built on Solana that intercepts the freelancer's incoming USDC payout at the exact moment it arrives, programmatically dividing it into a balanced, automated three-tier allocation:

1. **70% Instant Cash-Out ($280):** Instantly routed into local fiat (Philippine Peso / GCash) via integrated Pollar payment rails.
2. **20% Protected Dollar Savings ($80):** Retained in yield-bearing, dollar-denominated short-term US Treasury equivalents (`mTBILL` on devnet) to hedge against domestic currency inflation.
3. **10% Micro-Investing ($40):** Allocated to diversified global index funds (`mSPY` on devnet) for long-term wealth compounding.

The entire experience is explained in real time by an ElevenLabs conversational voice assistant speaking natural English or Tagalog (Filipino). The user signs once onchain via a custom Anchor smart contract (`payday-protocol`) that guarantees non-custodial, atomic distribution. In the portfolio view, Maria can listen to daily voice briefings and inspect structured, verifiable market news citations scraped live via Firecrawl.

---

## User Stories

1. As a freelance designer, I want to connect my existing Solana browser wallet (Phantom, Solflare, or Backpack), so that I can manage my payroll non-custodially without creating a new centralized account.
2. As a non-crypto freelancer without a web3 wallet extension, I want to sign in using my Google or email account via Pollar social login, so that an embedded Solana wallet is created for me seamlessly.
3. As a hackathon judge, I want to click a prominent "Simulate Incoming Salary ($400 USDC)" button, so that I can trigger the end-to-end payment detection flow instantly without needing external funds.
4. As a freelancer receiving payment, I want the web app to detect incoming USDC on Solana within seconds, so that I immediately see a celebratory payout notification screen.
5. As a Filipino freelancer, I want the app to greet me and explain my payout split proposal in Tagalog voice, so that I feel comfortable and trust the allocation without technical intimidation.
6. As an English-speaking freelancer, I want to toggle language preferences between English and Tagalog at any time, so that audio narration and visual transcripts adapt to my native tongue.
7. As a freelancer with immediate living expenses, I want 70% ($280) of my incoming payout to automatically route toward my local e-wallet (GCash) or bank account, so that I have immediate cash for food and rent.
8. As a freelancer protecting my wealth against inflation, I want 20% ($80) of my payout automatically retained in yield-bearing dollar savings (`mTBILL`), so that my emergency reserves maintain stable purchasing power.
9. As a freelancer looking to build long-term wealth, I want 10% ($40) of my payout allocated to a diversified global index (`mSPY`), so that I gain automated equity exposure without becoming an active day trader.
10. As a security-conscious freelancer, I want the payout split to execute in a single atomic transaction through a non-custodial Solana smart contract, so that my funds are never held or seized by an intermediary server.
11. As a freelancer approving a split, I want clear onchain transaction confirmation with a Solana Explorer link, so that I can independently verify the settlement of my funds.
12. As a freelancer cashing out to local currency, I want an integrated Pollar cash-out modal, so that I can confirm my GCash/bank recipient details without navigating away to a separate remittance platform.
13. As an active investor, I want to view my current balances across cash-out history, protected savings (`mTBILL`), and micro-investing (`mSPY`), so that I have a single dashboard for my financial health.
14. As a user curious about market fluctuations, I want to click "Listen to Daily Brief" in the portfolio view, so that an ElevenLabs voice assistant narrates a concise 20-second summary of why the market moved today.
15. As a discerning user, I want to see structured citation cards linking to source articles scraped by Firecrawl beneath the voice brief, so that I can verify the authenticity and sources of financial commentary.
16. As a user reviewing my investments, I want pre-set conversational prompt chips (e.g., "Why did my portfolio move today?"), so that I can get immediate answers without typing long financial queries.
17. As a hackathon reviewer, I want the app to respond in under 500ms even if external AI APIs lag, so that I experience a reliable, zero-latency evaluation without broken loaders.
18. As an auditor or investor, I want to see clear disclaimers that Payday provides educational budgeting tools rather than licensed fiduciary advice, so that regulatory compliance boundaries are transparent.
19. As a judge reviewing sponsor integrations, I want explicit "Powered by Firecrawl", "Voice by ElevenLabs", and "Settled via Pollar" badges throughout the UI, so that I can audit sponsor requirements quickly.
20. As a mobile freelancer testing the web app on a phone browser, I want a fully responsive layout with touch-friendly controls, so that the mobile web experience matches desktop quality.

---

## Implementation Decisions

### 1. Smart Contract Architecture (Onchain Protocol)

- Deploy the custom `payday-protocol` Anchor program to Solana Devnet.
- Maintain a Split Config Program Derived Address (PDA) derived from the user's wallet public key that records split basis points (7,000 for cash-out, 2,000 for savings, 1,000 for micro-investing) and recipient accounts.
- Provide an `initialize_split_config` instruction and an atomic `execute_split` instruction that distributes incoming devnet USDC to target token accounts and emits a verifiable `SplitExecuted` event.
- Use dedicated devnet test SPL mints: Devnet USDC, `mTBILL` (Protected Savings), and `mSPY` (Micro-Investing).

### 2. Dual Onboarding & Wallet State Machine

- Integrate a hybrid wallet connection layer on the landing page:
  - Standard Solana Wallet Adapter for browser extensions (Phantom, Solflare, Backpack).
  - Pollar React SDK (`@pollar/react`) for embedded social login (Google/Email) and sponsored transaction rails.
- Normalize both authentication paths into a unified Solana public key interface.

### 3. Simulation & Payment Detection Engine

- Provide a persistent demo trigger in the application header: _"Simulate Incoming Salary ($400 USDC)"_.
- Back the trigger with an edge function utilizing a funded backend devnet keypair to dispatch a real 400 devnet USDC transfer to the user's wallet.
- Establish an onchain account listener that detects the incoming transfer, shifts the frontend into the _"Payment Received"_ state, and invokes the voice agent.

### 4. Cache-Aside Backend & AI Edge Architecture

- Host backend services on Supabase Edge Functions to ensure Firecrawl and ElevenLabs API keys remain private.
- Implement a cache-aside pattern:
  - ElevenLabs voice narrations in English and Tagalog are pre-synthesized and stored in Supabase Storage. Live requests attempt dynamic generation with a strict 1.5-second timeout, falling back immediately to pre-rendered audio assets.
  - Firecrawl scheduled scraping extracts clean market commentary into Supabase PostgreSQL. Portfolio queries serve structured Markdown and citation URLs directly from cache to guarantee sub-500ms response times.

### 5. Multimodal Portfolio & Provenance UI

- Display Maria's accumulated `mTBILL` and `mSPY` balances alongside historical Pollar cash-out totals.
- Embed an audio player component with an interactive waveform for the ElevenLabs daily market brief.
- Render visual Firecrawl citation cards showing article headline, source domain, timestamp, and clickable external URLs.

---

## Testing Decisions

### What Makes a Good Test

Tests must observe public behavior at pre-agreed seams without reaching into internal implementations or asserting private state. Tests should fail only when outward functionality breaks, never because an internal refactoring occurred.

### Seams Under Test

1. **The Protocol Seam (`payday-protocol` Anchor Interface):**
   - **Target:** Anchor test suite running against a local test validator or Devnet.
   - **Verification:**
     - `initialize_split_config` creates the Split Config PDA with exactly 10,000 total basis points.
     - `execute_split` debits 400 USDC and atomically credits 280 USDC to the off-ramp account, 80 `mTBILL` to the savings account, and 40 `mSPY` to the investment account.
     - `execute_split` emits a valid `SplitExecuted` onchain log with transaction details.
     - Unauthorized callers or invalid basis-point sums are rejected with deterministic Anchor error codes.

2. **The Application Workflow Seam (Golden Path Controller & Edge API):**
   - **Target:** Full-stack integration and HTTP contract tests.
   - **Verification:**
     - Simulating incoming salary transitions the controller from idle to payment-received.
     - Voice split endpoint returns valid audio URLs and transcripts for both English and Tagalog locales.
     - Cache-aside fallback activates correctly when simulated external API latency exceeds 1.5 seconds.
     - Portfolio data contracts match the expected Firecrawl citation card schema (headline, domain, url).

---

## Out of Scope

1. **Native Mobile App (Android/APK):** Solana Mobile track (MWA, Seeker APK, Seeker Connect) is deliberately out of scope in favor of a responsive web app.
2. **Mainnet Real Equity Swaps:** Live Jupiter swaps on mainnet with real KYC-whitelisted assets are out of scope due to judge funding barriers and devnet routing incompatibilities.
3. **Gaming & Social Betting (Fade Club / Byte):** Speculative wagering and Byte AI streaming are permanently eliminated.
4. **Tier 2 Secondary Features:** Savings streaks, gamification challenges, email/push notification workers, and multi-asset selection are quarantined to the post-freeze backlog.
5. **Direct Banking Custody / Money Transmission:** Custodial pooling or holding of user funds is strictly excluded.

---

## Further Notes

- **Submission Constraints:**
  - Demo video 1 (Solana Track): Under 2 minutes 30 seconds.
  - Demo video 2 (Pollar Track): Strictly under 2 minutes (target: 1m30s).
- **Target Deadline:** Internal submission by Saturday 8:00 PM (4-hour buffer before official portal closing).
- **README Verification:** The root `README.md` must display the Track Compliance Matrix with deployed devnet program addresses and sponsor code links at the very top.
  /

Fixed Custom program error: #2040 and committed the fix to main (d053082).

Root Cause

In Anchor 1.1.2, error 2040 is ConstraintDuplicateMutableAccount. Both DEFAULT_OFFRAMP_OWNER and DEFAULT_SETTLEMENT_OWNER in
app/lib/protocol/payday-protocol.ts pointed to the same wallet address, so cash_out_token_account and settlement_usdc_account resolved to the same
mutable ATA in execute_split.

What Changed

• Distinct Devnet PDAs in client (app/lib/protocol/payday-protocol.ts): Separated DEFAULT_OFFRAMP_OWNER (8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr,
["offramp_vault"] PDA) and DEFAULT_SETTLEMENT_OWNER (AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1, ["mint_authority"] PDA) so they never collide with
each other or with a connected user wallet.
• Anchor dup constraint (anchor/programs/payday-protocol/src/lib.rs): Added dup on cash_out_token_account and settlement_usdc_account (while still
preventing self-transfers from user_usdc_account) and upgraded D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R on Solana Devnet.
• Readable protocol errors (app/lib/errors.ts): Added payday-protocol error code mappings (6000–6004) to parseTransactionError.
• Regression tests (anchor/programs/payday-protocol/src/tests.rs, app/lib/protocol/payday-protocol.test.ts): Added both LiteSVM and Vitest tests covering
error 2040 and distinct default destination accounts.

Verification

• cargo test: 12/12 passed (8 payday-protocol + 4 vault)
• npm run test: 42/42 passed
• npm run typecheck, npm run lint (0 errors), npm run build: all passed
• Upgraded payday-protocol deployed live on Devnet — refresh the browser tab and click Confirm Split to retry.
