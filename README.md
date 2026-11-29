# Payday

**Payday is a non-custodial, voice-first web app on Solana that intercepts a freelancer's incoming USDC payout, programmatically routing it into local cash-out (via Pollar rails), protected dollar savings, and micro-investments, with an ElevenLabs assistant explaining every split in English and Tagalog.**

> **Target Persona & Corridor:** Maria Santos, a freelance UI/UX designer in Manila receiving **$400 USDC** milestone payouts from international clients, automatically splitting every payout into **70% Instant Local Cash-Out ($280 → PHP / GCash)**, **20% Protected Dollar Savings ($80 → `mTBILL`)**, and **10% Micro-Investing ($40 → `mSPY`)**.

---

## Track Verification & Sponsor Compliance Matrix

Judges can verify every hackathon track qualification, live Solana Devnet deployment, and sponsor integration directly from the links below.

| Track                       | Prize Pool | Load-Bearing Integration                                                                                                                                                                                                    | Live Proof / Program Address                                                                                                                                                                                                                                                                                            | Exact Code References                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Solana Overall**          | $5,000     | Custom Rust Anchor program (`payday-protocol`) with Split Config PDA (`["split_config", owner]`) and atomic `execute_split` instruction emitting `SplitExecuted`                                                            | [`D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`](https://explorer.solana.com/address/D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R?cluster=devnet) (Devnet)                                                                                                                                                              | [`anchor/programs/payday-protocol/src/lib.rs`](anchor/programs/payday-protocol/src/lib.rs), [`anchor/programs/payday-protocol/src/tests.rs`](anchor/programs/payday-protocol/src/tests.rs), [`app/lib/protocol/payday-protocol.ts`](app/lib/protocol/payday-protocol.ts), [`app/lib/hooks/use-payday-split.ts`](app/lib/hooks/use-payday-split.ts)                                                                                                                                                                                                                                                                                                                                           |
| **Best DeFi App on Solana** | $250       | Non-custodial atomic 70/20/10 SPL token split routing Devnet USDC into off-ramp settlement, `mTBILL` (Protected Dollar Savings), and `mSPY` (Micro-Investing) in a single transaction                                       | `mTBILL`: [`ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE`](https://explorer.solana.com/address/ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE?cluster=devnet) · `mSPY`: [`FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT`](https://explorer.solana.com/address/FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT?cluster=devnet) | [`anchor/programs/payday-protocol/src/lib.rs`](anchor/programs/payday-protocol/src/lib.rs), [`app/lib/protocol/payday-protocol.ts`](app/lib/protocol/payday-protocol.ts), [`app/components/payment-received-modal.tsx`](app/components/payment-received-modal.tsx)                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Pollar Track**            | $500       | `@pollar/react` + `@pollar/core` embedded Solana wallet onboarding (Google / Email OTP) and 70% local PHP off-ramp modal (GCash / Maya / BPI / BDO) with live `RampOrder` settlement                                        | Dual onboarding + PHP cash-out modal (see [Pollar Integration](#how-pollar-is-integrated) & Video 2 below)                                                                                                                                                                                                              | [`app/lib/wallet/pollar.tsx`](app/lib/wallet/pollar.tsx), [`app/lib/wallet/use-active-wallet.ts`](app/lib/wallet/use-active-wallet.ts), [`app/components/wallet-options.tsx`](app/components/wallet-options.tsx), [`app/components/pollar-cashout-modal.tsx`](app/components/pollar-cashout-modal.tsx), [`app/lib/cashout/pollar-cashout.ts`](app/lib/cashout/pollar-cashout.ts), [`app/api/pollar/cashout/route.ts`](app/api/pollar/cashout/route.ts), [`app/api/pollar/cashout/handler.ts`](app/api/pollar/cashout/handler.ts)                                                                                                                                                             |
| **ElevenLabs Track**        | $897/mem   | `@elevenlabs/elevenlabs-js` bilingual English & Tagalog TTS for payout split proposals and daily portfolio market briefs, with sub-500ms cache-aside audio fallback                                                         | Live streaming synthesis (`eleven_v4` / `eleven_multilingual_v2`) + bundled Tagalog/English fallback assets                                                                                                                                                                                                             | [`app/lib/voice/elevenlabs-client.ts`](app/lib/voice/elevenlabs-client.ts), [`app/lib/voice/split-proposal.ts`](app/lib/voice/split-proposal.ts), [`app/components/voice-split-player.tsx`](app/components/voice-split-player.tsx), [`app/api/voice/split-proposal/route.ts`](app/api/voice/split-proposal/route.ts), [`app/components/multimodal-portfolio-overview.tsx`](app/components/multimodal-portfolio-overview.tsx), [`supabase/functions/voice-split-proposal/index.ts`](supabase/functions/voice-split-proposal/index.ts), [`public/audio/split-proposal-en.mp3`](public/audio/split-proposal-en.mp3), [`public/audio/split-proposal-tl.mp3`](public/audio/split-proposal-tl.mp3) |
| **Firecrawl Track**         | $1,197/mem | Live Firecrawl financial news search & extraction powering structured, clickable citation cards (headline, domain, timestamp, URL) synchronized with the voice market brief                                                 | Live `/v1/search` extraction + Supabase Postgres write-through cache                                                                                                                                                                                                                                                    | [`app/api/portfolio/brief/route.ts`](app/api/portfolio/brief/route.ts), [`app/api/portfolio/brief/handler.ts`](app/api/portfolio/brief/handler.ts), [`app/lib/portfolio/market-brief.ts`](app/lib/portfolio/market-brief.ts), [`app/components/multimodal-portfolio-overview.tsx`](app/components/multimodal-portfolio-overview.tsx), [`supabase/functions/portfolio-market-brief/index.ts`](supabase/functions/portfolio-market-brief/index.ts)                                                                                                                                                                                                                                             |
| **Supabase Track**          | $100/mem   | `@supabase/supabase-js` & `@supabase/ssr` clients, Deno Edge Functions protecting sponsor API keys, and PostgreSQL cache tables (`public.voice_narrations`, `public.market_brief_citations`) + `voice-cache` Storage bucket | Edge Functions + Postgres write-through cache schemas                                                                                                                                                                                                                                                                   | [`app/lib/supabase/client.ts`](app/lib/supabase/client.ts), [`app/lib/supabase/server.ts`](app/lib/supabase/server.ts), [`supabase/config.toml`](supabase/config.toml), [`supabase/functions/voice-split-proposal/index.ts`](supabase/functions/voice-split-proposal/index.ts), [`supabase/functions/portfolio-market-brief/index.ts`](supabase/functions/portfolio-market-brief/index.ts), [`supabase/migrations/20261128000000_create_voice_cache.sql`](supabase/migrations/20261128000000_create_voice_cache.sql), [`supabase/migrations/20261128010000_create_market_brief_cache.sql`](supabase/migrations/20261128010000_create_market_brief_cache.sql)                                 |

---

## Live Demo & Submission Videos

> See [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) for the Vercel production verification checklist and exact recording scripts for both videos.

| Asset                                   | Target Track                                 | Constraint                             | Link                                                       |
| --------------------------------------- | -------------------------------------------- | -------------------------------------- | ---------------------------------------------------------- |
| **Live Web App (Vercel SSL)**           | All Tracks                                   | Public HTTPS URL verified in incognito | _Pending final Vercel URL — update prior to portal freeze_ |
| **Video 1: Solana Technical Deep-Dive** | Solana Overall ($5,000) + DeFi / AI Sponsors | 2m30s max (under 3m limit)             | _Pending unlisted YouTube/Loom link_                       |
| **Video 2: Pollar Payments & Cash-Out** | Pollar Track ($500)                          | 1m30s max (strictly under 2m limit)    | _Pending unlisted YouTube/Loom link_                       |

---

## Deployed Solana Devnet Addresses

All onchain components are deployed and verifiable on **Solana Devnet**:

| Component                                                           | Devnet Address                                 | Solana Explorer                                                                                                 |
| ------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| **`payday-protocol` Anchor Program**                                | `D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R` | [View Program](https://explorer.solana.com/address/D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R?cluster=devnet) |
| **Devnet USDC Mint**                                                | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` | [View Mint](https://explorer.solana.com/address/4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU?cluster=devnet)    |
| **`mTBILL` Mint (Protected Dollar Savings)**                        | `ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE` | [View Mint](https://explorer.solana.com/address/ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE?cluster=devnet)    |
| **`mSPY` Mint (Micro-Investing Index)**                             | `FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT` | [View Mint](https://explorer.solana.com/address/FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT?cluster=devnet)    |
| **Default Off-Ramp Vault PDA (`["offramp_vault"]`)**                | `8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr` | [View Account](https://explorer.solana.com/address/8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr?cluster=devnet) |
| **Protocol Mint Authority / Settlement PDA (`["mint_authority"]`)** | `AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1` | [View Account](https://explorer.solana.com/address/AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1?cluster=devnet) |

---

## Product Idea, User Flow & Pollar Integration

### Product Idea

Emerging-market freelancers earning stablecoins face an all-or-nothing dilemma on payday: urgent rent and grocery expenses force them to cash out 100% into local fiat, exposing all savings to domestic inflation while leaving global index investing out of reach. **Payday** turns the exact moment a USDC payout lands into a guided, non-custodial **Cash Out + Save + Grow** habit.

### End-to-End User Flow (Golden Path)

1. **Dual Wallet Onboarding:** Connect an existing Solana browser wallet (Phantom, Solflare, Backpack via `@wallet-standard`) **or** sign in with Google/Email via **Pollar Social Login** (`@pollar/react`), normalized into a unified Solana address in [`app/lib/wallet/use-active-wallet.ts`](app/lib/wallet/use-active-wallet.ts).
2. **One-Click Salary Simulation:** Click **"Simulate Incoming Salary ($400 USDC)"** in [`app/components/salary-faucet-banner.tsx`](app/components/salary-faucet-banner.tsx). The backend faucet route ([`app/api/faucet/salary/route.ts`](app/api/faucet/salary/route.ts)) dispatches 400 Devnet USDC to the connected wallet; the onchain listener ([`app/lib/hooks/use-usdc-payment-listener.ts`](app/lib/hooks/use-usdc-payment-listener.ts)) detects the balance delta and opens the celebratory payout modal.
3. **Bilingual Voice Split Proposal (ElevenLabs):** [`app/components/voice-split-player.tsx`](app/components/voice-split-player.tsx) narrates the proposed 70/20/10 allocation in **Tagalog** or **English** using `@elevenlabs/elevenlabs-js` with a strict 1.5s timeout and instant cache-aside fallback to bundled/Supabase audio.
4. **Non-Custodial Atomic Onchain Split (Anchor):** Approving the split signs a single transaction against `payday-protocol` on Solana Devnet (`initialize_split_config` if first run + `execute_split`). In one atomic instruction, 400 USDC is routed into:
   - **70% ($280 USDC)** → Off-ramp settlement destination for local PHP cash-out
   - **20% ($80 `mTBILL`)** → User's Protected Dollar Savings ATA
   - **10% ($40 `mSPY`)** → User's Micro-Investing ATA
   - Emits a verifiable `SplitExecuted` onchain event with a clickable Solana Explorer link.
5. **Local PHP Cash-Out via Pollar Rails:** [`app/components/pollar-cashout-modal.tsx`](app/components/pollar-cashout-modal.tsx) presents live PHP conversion quotes for **GCash**, **Maya**, **BPI**, and **BDO**, validates recipient details, settles the `RampOrder` via [`app/api/pollar/cashout/route.ts`](app/api/pollar/cashout/route.ts), and records the receipt in the **Cash Out to Date** ledger.
6. **Multimodal Portfolio Overview (Firecrawl + ElevenLabs + Supabase):** [`app/components/multimodal-portfolio-overview.tsx`](app/components/multimodal-portfolio-overview.tsx) displays accumulated `mTBILL`, `mSPY`, and PHP cash-out history alongside preset market-brief chips, an ElevenLabs audio brief, and clickable **Firecrawl** source citation cards backed by Supabase PostgreSQL caching.

### How Pollar Is Integrated

Pollar powers both the **entry** (onboarding) and **exit** (local fiat cash-out) of Payday's payment loop:

- **Embedded Wallet & Social Login (`@pollar/react`):** [`app/lib/wallet/pollar.tsx`](app/lib/wallet/pollar.tsx) wraps the app in `<PollarProvider>` and exposes Google login and Email OTP via `usePollar()`. When authenticated, `selectPollarSolanaWallet()` extracts the user's embedded Solana wallet address and feeds it into the shared [`useActiveWallet()`](app/lib/wallet/use-active-wallet.ts) state machine alongside standard browser wallets.
- **70% Local Fiat Cash-Out Modal (`@pollar/core`):** After the Anchor split allocates 70% ($280 USDC) for immediate living expenses, [`app/components/pollar-cashout-modal.tsx`](app/components/pollar-cashout-modal.tsx) renders Philippine off-ramp rails (GCash, Maya, BPI, BDO) using [`app/lib/cashout/pollar-cashout.ts`](app/lib/cashout/pollar-cashout.ts). Submitting posts to [`app/api/pollar/cashout/route.ts`](app/api/pollar/cashout/route.ts), which constructs and settles a `@pollar/core` `RampOrder` (using `POLLAR_SECRET_KEY` when configured, with deterministic Devnet sandbox settlement fallback) and updates the user's Cash Out to Date ledger.

---

## Project Structure

```text
├── anchor/
│   ├── Anchor.toml
│   └── programs/
│       ├── payday-protocol/
│       │   └── src/
│       │       ├── lib.rs              # Non-custodial 70/20/10 split Anchor program
│       │       └── tests.rs            # LiteSVM unit & integration tests (8 tests)
│       └── vault/                      # Template reference SOL vault program (4 tests)
├── app/
│   ├── api/
│   │   ├── faucet/salary/              # Devnet 400 USDC salary simulator endpoint
│   │   ├── pollar/cashout/             # Pollar PHP cash-out RampOrder settlement endpoint
│   │   ├── portfolio/brief/            # Firecrawl citations + ElevenLabs brief + Supabase cache
│   │   └── voice/split-proposal/       # ElevenLabs EN/TL split narration + cache-aside fallback
│   ├── components/
│   │   ├── multimodal-portfolio-overview.tsx  # Balances, Firecrawl citations, ElevenLabs brief
│   │   ├── payment-received-modal.tsx         # Incoming payout detection + atomic split trigger
│   │   ├── pollar-cashout-modal.tsx           # GCash / Maya / BPI / BDO PHP cash-out modal
│   │   ├── salary-faucet-banner.tsx           # Persistent "Simulate Incoming Salary" trigger
│   │   ├── voice-split-player.tsx             # Bilingual EN/TL audio player & transcript
│   │   └── wallet-options.tsx                 # Dual onboarding (Wallet Standard + Pollar)
│   ├── lib/
│   │   ├── cashout/pollar-cashout.ts          # PHP quote engine, validation, RampOrder builder
│   │   ├── hooks/                             # Payment listener, split execution, voice, cashout, brief
│   │   ├── portfolio/market-brief.ts          # Firecrawl citation normalizer & brief builder
│   │   ├── protocol/payday-protocol.ts        # Devnet program ID, PDAs, instruction builders
│   │   ├── salary/                            # Devnet USDC SPL transfer & balance delta ingestion
│   │   ├── supabase/                          # Browser & server Supabase SSR clients
│   │   ├── voice/                             # ElevenLabs JS SDK client & EN/TL split scripts
│   │   └── wallet/                            # Unified dual-wallet state machine (Standard + Pollar)
│   └── page.tsx                               # Main application shell
├── docs/
│   ├── adr/                                   # 15 Architecture Decision Records (ADR 0001–0015)
│   ├── spec/payday-core-spec.md               # Full product & testing specification
│   ├── GLOSSARY.md                            # Domain vocabulary
│   └── SUBMISSION_CHECKLIST.md                # Vercel verification & dual-video recording scripts
├── public/audio/                              # Pre-rendered EN/TL fallback MP3 assets
└── supabase/
    ├── config.toml                            # Supabase Edge Function configuration
    ├── functions/
    │   ├── portfolio-market-brief/index.ts    # Deno Edge Function (Firecrawl + ElevenLabs)
    │   └── voice-split-proposal/index.ts      # Deno Edge Function (ElevenLabs cache-aside)
    └── migrations/
        ├── 20261128000000_create_voice_cache.sql
        └── 20261128010000_create_market_brief_cache.sql
```

---

## Local Setup & Reproducibility

### Prerequisites

- **Node.js 20+** and **npm**
- For running Anchor / Rust tests locally: [Rust](https://rustup.rs/), [Solana CLI](https://solana.com/docs/intro/installation), and [Anchor CLI](https://www.anchor-lang.com/docs/installation)

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/placeholda/payday.git
cd payday
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Default Devnet addresses (`payday-protocol`, `mTBILL`, `mSPY`, and Devnet USDC) are pre-populated. Optional sponsor keys (`NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`, `POLLAR_SECRET_KEY`, `FAUCET_KEYPAIR_SECRET`, `ELEVENLABS_API_KEY`, `FIRECRAWL_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) enable live sponsor APIs; when omitted, Payday's cache-aside fallbacks keep the UI functional for local testing.

### 3. Run the Web Application

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect a Devnet Solana wallet or sign in via Pollar, and click **Simulate Incoming Salary ($400 USDC)**.

### 4. Run Verification & Test Suites

```bash
# TypeScript type-checking
npm run typecheck

# Unit & API contract tests (Vitest — 13 files, 60 tests)
npm test

# Production Next.js build & ESLint
npm run build
npm run lint

# Anchor program build & LiteSVM Rust test suite (payday-protocol + vault)
npm run anchor-test
# Or directly inside the Anchor workspace:
cd anchor && anchor test --skip-local-validator --skip-deploy
```

---

## Educational Budgeting Disclaimer

Payday is an **educational budgeting and non-custodial automation tool** running on Solana Devnet. It executes user-defined split rules and surfaces sourced market commentary for informational purposes only; it does not custody user funds or provide licensed fiduciary investment advice.
