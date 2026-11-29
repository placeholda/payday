<a id="top"></a>

<h1 align="center">Payday</h1>

<p align="center">
  <strong>Cash out what you need. Save in dollars. Invest the rest.</strong><br>
  A non-custodial, voice-first Solana app that turns every incoming USDC payout into an atomic 70 / 20 / 10 split — explained aloud in English and Tagalog.
</p>

<p align="center">
  <a href="#try-it-in-two-minutes"><strong>Try it in 2 minutes</strong></a>
  &nbsp; · &nbsp;
  <a href="#track-verification-matrix">Track matrix</a>
  &nbsp; · &nbsp;
  <a href="#08-run-locally">Run locally</a>
  &nbsp; · &nbsp;
  <a href="#09-what-works-today">What works today</a>
</p>

<p align="center">
  <sub>SOLANA DEVNET &nbsp; / &nbsp; ANCHOR &nbsp; / &nbsp; POLLAR &nbsp; / &nbsp; ELEVENLABS &nbsp; / &nbsp; FIRECRAWL &nbsp; / &nbsp; SUPABASE &nbsp; / &nbsp; NEXT.JS 16</sub>
</p>

---

When a **$400 USDC** milestone lands in a freelancer's wallet, **one atomic Solana transaction** routes it into three buckets before inflation or impulse ever touches it:

```text
   $400.00 USDC incoming payout
   ├─────────────────────────────────────────┼───────────┼──────┤
   │  70% Instant Local Cash-Out ($280.00)   │ 20% ($80) │ 10%  │
   │  PHP via Pollar (GCash/Maya/BPI/BDO)    │  mTBILL   │ mSPY │
   └─────────────────────────────────────────┴───────────┴──────┘
```

> **The split happens at the moment of deposit — not after rent is paid and nothing is left.**

| What is proven on Devnet                                                                                     | Where the boundary is                                                                                                                |
| :----------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------- |
| Custom Anchor program (`payday-protocol`) executing atomic 70/20/10 SPL splits with `SplitExecuted` event    | Runs on **Solana Devnet** with mock SPL mints (`mTBILL`, `mSPY`), not mainnet or licensed securities.                                |
| Dual onboarding via Wallet Standard (Phantom/Solflare/Backpack) and Pollar Social Login (Google / Email OTP) | Pollar off-ramp uses live `@pollar/core` when `POLLAR_SECRET_KEY` is set, with deterministic Devnet sandbox fallback otherwise.      |
| Bilingual English & Tagalog voice narration via ElevenLabs (`@elevenlabs/elevenlabs-js`)                     | Enforces a strict 1.5s timeout with cache-aside fallback to Supabase Storage and bundled MP3s so demos never stall.                  |
| Live Firecrawl `/v1/search` financial citations synchronized with an ElevenLabs daily market brief           | Cached in Supabase PostgreSQL (`market_brief_citations`) to protect API keys and prevent rate-limit failures.                        |
| 60 Vitest unit/contract tests + 7 LiteSVM Anchor Rust tests passing locally                                  | Live Vercel URL and final demo video links are pending final portal freeze (see [Submission Assets](#live-demo--submission-videos)). |

<details>
<summary><strong>Contents — the product, the architecture, the receipts</strong></summary>

|     | Chapter                                                                             |                                                           |
| :-- | :---------------------------------------------------------------------------------- | :-------------------------------------------------------- |
| —   | [Try it in two minutes](#try-it-in-two-minutes)                                     | Five steps to verify the full loop                        |
| —   | [Track Verification Matrix](#track-verification-matrix)                             | Prize tracks, Devnet proofs, and exact code links         |
| 01  | [The gap](#01-the-gap)                                                              | Why emerging-market freelancers cash out 100% on payday   |
| 02  | [The promise & product model](#02-the-promise--product-model)                       | Cash Out + Save + Grow, without custody                   |
| 03  | [Architecture](#03-architecture)                                                    | Onchain enforcement, offchain voice and citations         |
| 04  | [The life of a payday](#04-the-life-of-a-payday)                                    | Detect, narrate, split atomically, cash out, brief        |
| 05  | [Why Solana](#05-why-solana)                                                        | The UI is not the guard — the Anchor program is           |
| 06  | [Engineering decisions & real incidents](#06-engineering-decisions--real-incidents) | Six technical choices and bugs caught in the build        |
| 07  | [Repository map](#07-repository-map)                                                | Where the moving parts live                               |
| 08  | [Run locally](#08-run-locally)                                                      | Install, configure, verify, test                          |
| 09  | [What works today](#09-what-works-today)                                            | Proven on Devnet, sandbox boundaries, deliberately absent |

</details>

---

<a id="try-it-in-two-minutes"></a>

## Try it in two minutes

| Step  | What to do                                                                                        | What you should see                                                                                                                                                          |
| :---: | :------------------------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1** | Connect a Devnet Solana wallet (Phantom/Solflare) **or** sign in with Google/Email via **Pollar** | Unified wallet session resolved via `useActiveWallet`                                                                                                                        |
| **2** | Click **Simulate Incoming Salary ($400 USDC)** in the top banner                                  | Backend faucet transfers 400 Devnet USDC; onchain listener detects the delta and opens the payout modal                                                                      |
| **3** | Toggle **English / Tagalog** in the voice player                                                  | ElevenLabs narrates the 70/20/10 split proposal (with sub-1.5s cache-aside fallback)                                                                                         |
| **4** | Click **Approve & Execute Split**                                                                 | Single Devnet transaction (`initialize_split_config` if first run + `execute_split`) routes $280 / $80 `mTBILL` / $40 `mSPY` and returns a clickable Solana Explorer receipt |
| **5** | Complete **Cash Out to PHP** (GCash/Maya/BPI/BDO) and open **Portfolio Brief**                    | Pollar `RampOrder` updates the **Cash Out to Date** ledger; Firecrawl renders clickable news citations alongside the ElevenLabs daily audio brief                            |

---

<a id="live-demo--submission-videos"></a>

## Live Demo & Submission Videos

> See [`docs/SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) for the Vercel production verification checklist and exact recording scripts for both videos.

| Asset                                   | Target Track                                 | Constraint                             | Link                                                       |
| :-------------------------------------- | :------------------------------------------- | :------------------------------------- | :--------------------------------------------------------- |
| **Live Web App (Vercel SSL)**           | All Tracks                                   | Public HTTPS URL verified in incognito | _Pending final Vercel URL — update prior to portal freeze_ |
| **Video 1: Solana Technical Deep-Dive** | Solana Overall ($5,000) + DeFi / AI Sponsors | 2m30s max (under 3m limit)             | _Pending unlisted YouTube/Loom link_                       |
| **Video 2: Pollar Payments & Cash-Out** | Pollar Track ($500)                          | 1m30s max (strictly under 2m limit)    | _Pending unlisted YouTube/Loom link_                       |

---

<a id="track-verification-matrix"></a>

## Track Verification & Sponsor Compliance Matrix

Judges can verify every hackathon track qualification, live Solana Devnet deployment, and sponsor integration directly from the receipts below.

| Track                       | Prize Pool | Load-Bearing Integration                                                                                                                                                                            | Live Proof / Devnet Address                                                                                                                                                                                                                                | Exact Code References                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| :-------------------------- | :--------: | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Solana Overall**          |   $5,000   | Custom Rust Anchor program (`payday-protocol`) with Split Config PDA (`["split_config", owner]`) and atomic `execute_split` emitting `SplitExecuted`                                                | [`D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`](https://explorer.solana.com/address/D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R?cluster=devnet)                                                                                                          | [`lib.rs`](anchor/programs/payday-protocol/src/lib.rs) · [`tests.rs`](anchor/programs/payday-protocol/src/tests.rs) · [`payday-protocol.ts`](app/lib/protocol/payday-protocol.ts) · [`use-payday-split.ts`](app/lib/hooks/use-payday-split.ts)                                                                                                                                                                                                                               |
| **Best DeFi App on Solana** |    $250    | Non-custodial atomic 70/20/10 SPL token split routing Devnet USDC into off-ramp settlement, `mTBILL`, and `mSPY` in one transaction                                                                 | `mTBILL`: [`ASUXDD...MUEiE`](https://explorer.solana.com/address/ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE?cluster=devnet) · `mSPY`: [`FmjdiK...1XdT`](https://explorer.solana.com/address/FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT?cluster=devnet) | [`lib.rs`](anchor/programs/payday-protocol/src/lib.rs) · [`payday-protocol.ts`](app/lib/protocol/payday-protocol.ts) · [`payment-received-modal.tsx`](app/components/payment-received-modal.tsx)                                                                                                                                                                                                                                                                             |
| **Pollar Track**            |    $500    | `@pollar/react` + `@pollar/core` embedded Solana wallet onboarding (Google / Email OTP) and 70% local PHP off-ramp modal (GCash / Maya / BPI / BDO) with `RampOrder` settlement                     | Dual onboarding + PHP cash-out modal (see [Pollar Integration](#how-pollar-is-integrated))                                                                                                                                                                 | [`pollar.tsx`](app/lib/wallet/pollar.tsx) · [`use-active-wallet.ts`](app/lib/wallet/use-active-wallet.ts) · [`wallet-options.tsx`](app/components/wallet-options.tsx) · [`pollar-cashout-modal.tsx`](app/components/pollar-cashout-modal.tsx) · [`pollar-cashout.ts`](app/lib/cashout/pollar-cashout.ts) · [`api/pollar/cashout`](app/api/pollar/cashout/route.ts)                                                                                                           |
| **ElevenLabs Track**        |  $897/mem  | `@elevenlabs/elevenlabs-js` bilingual English & Tagalog TTS for payout split proposals and daily portfolio market briefs, with sub-1.5s cache-aside audio fallback                                  | Live synthesis (`eleven_v4` / `eleven_multilingual_v2`) + bundled EN/TL fallback MP3s                                                                                                                                                                      | [`elevenlabs-client.ts`](app/lib/voice/elevenlabs-client.ts) · [`split-proposal.ts`](app/lib/voice/split-proposal.ts) · [`voice-split-player.tsx`](app/components/voice-split-player.tsx) · [`api/voice/split-proposal`](app/api/voice/split-proposal/route.ts) · [`voice-split-proposal`](supabase/functions/voice-split-proposal/index.ts) · [`split-proposal-en.mp3`](public/audio/split-proposal-en.mp3) · [`split-proposal-tl.mp3`](public/audio/split-proposal-tl.mp3) |
| **Firecrawl Track**         | $1,197/mem | Live Firecrawl `/v1/search` financial news extraction powering structured, clickable citation cards (headline, domain, timestamp, URL) synced to the voice market brief                             | Live `/v1/search` extraction + Supabase Postgres write-through cache                                                                                                                                                                                       | [`api/portfolio/brief`](app/api/portfolio/brief/route.ts) · [`handler.ts`](app/api/portfolio/brief/handler.ts) · [`market-brief.ts`](app/lib/portfolio/market-brief.ts) · [`multimodal-portfolio-overview.tsx`](app/components/multimodal-portfolio-overview.tsx) · [`portfolio-market-brief`](supabase/functions/portfolio-market-brief/index.ts)                                                                                                                           |
| **Supabase Track**          |  $100/mem  | `@supabase/supabase-js` & `@supabase/ssr` clients, Deno Edge Functions protecting sponsor keys, Postgres cache tables (`voice_narrations`, `market_brief_citations`) + `voice-cache` Storage bucket | Edge Functions + Postgres write-through cache migrations                                                                                                                                                                                                   | [`client.ts`](app/lib/supabase/client.ts) · [`server.ts`](app/lib/supabase/server.ts) · [`config.toml`](supabase/config.toml) · [`voice_cache.sql`](supabase/migrations/20261128000000_create_voice_cache.sql) · [`market_brief_cache.sql`](supabase/migrations/20261128010000_create_market_brief_cache.sql)                                                                                                                                                                |

<details>
<summary><strong>All Deployed Solana Devnet Addresses</strong></summary>

| Component                                              | Devnet Address                                 | Solana Explorer                                                                                                   |
| :----------------------------------------------------- | :--------------------------------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **`payday-protocol` Anchor Program**                   | `D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R` | [View Program ↗](https://explorer.solana.com/address/D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R?cluster=devnet) |
| **Devnet USDC Mint**                                   | `4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU` | [View Mint ↗](https://explorer.solana.com/address/4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU?cluster=devnet)    |
| **`mTBILL` Mint (Protected Dollar Savings)**           | `ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE` | [View Mint ↗](https://explorer.solana.com/address/ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE?cluster=devnet)    |
| **`mSPY` Mint (Micro-Investing Index)**                | `FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT` | [View Mint ↗](https://explorer.solana.com/address/FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT?cluster=devnet)    |
| **Default Off-Ramp Vault PDA (`["offramp_vault"]`)**   | `8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr` | [View Account ↗](https://explorer.solana.com/address/8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr?cluster=devnet) |
| **Protocol Mint Authority PDA (`["mint_authority"]`)** | `AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1` | [View Account ↗](https://explorer.solana.com/address/AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1?cluster=devnet) |

</details>

---

<a id="01-the-gap"></a>

## 01 · The gap

Meet **Maria Santos**, a 26-year-old freelance UI/UX designer in Manila receiving **$400 USDC** milestone payouts from international clients.

On payday, emerging-market freelancers face an all-or-nothing trap: urgent rent and grocery expenses force them to cash out **100%** of their stablecoin payout into local fiat immediately. That single habit leaves every peso of savings exposed to domestic inflation while keeping global index investing permanently out of reach.

Most crypto apps pitch speculative trading to people who cannot afford volatility on their grocery money. Maria does not need leverage — she needs an automated, non-custodial payday ritual that secures her immediate living costs in PHP, protects her savings in dollars, and quietly compounds a small surplus.

---

<a id="02-the-promise--product-model"></a>

## 02 · The promise & product model

> **One incoming payout. One spoken explanation. One atomic split.**

Payday defaults to a grounded **Cash Out + Save + Grow** allocation (`7,000 / 2,000 / 1,000` basis points) stored onchain in the user's `SplitConfig` PDA:

| Bucket                       | Allocation | On $400 USDC | Destination                                                     | Purpose                              |
| :--------------------------- | :--------: | :----------: | :-------------------------------------------------------------- | :----------------------------------- |
| **Instant Cash-Out**         |  **70%**   | **$280.00**  | Off-ramp settlement → PHP (GCash / Maya / BPI / BDO via Pollar) | Immediate rent, bills, and groceries |
| **Protected Dollar Savings** |  **20%**   |  **$80.00**  | User's `mTBILL` ATA (Devnet Treasury proxy)                     | Dollar-denominated inflation hedge   |
| **Micro-Investing**          |  **10%**   |  **$40.00**  | User's `mSPY` ATA (Devnet S&P 500 proxy)                        | Long-term global index compounding   |

### Behavioral contract

| Situation                                | Payday behavior                                                                           |
| :--------------------------------------- | :---------------------------------------------------------------------------------------- |
| Incoming USDC payout detected            | Opens the payout modal and narrates the proposed 70/20/10 split in English or Tagalog.    |
| User approves the split                  | Signs a single atomic Solana transaction; emits `SplitExecuted` with an Explorer receipt. |
| Basis points do not sum to `10,000`      | Refused onchain with `PaydayError::InvalidBasisPoints` (`6000`).                          |
| Caller is not the `SplitConfig` owner    | Refused onchain with `PaydayError::Unauthorized` / Anchor `ConstraintSeeds` (`2006`).     |
| Destination ATA mismatches `SplitConfig` | Refused onchain with `PaydayError::InvalidDestination` (`6003`).                          |
| ElevenLabs exceeds 1.5s latency budget   | Falls back automatically to cached Supabase Storage or bundled `public/audio/` MP3s.      |

---

<a id="03-architecture"></a>

## 03 · Architecture

**Onchain is value and split enforcement; offchain is voice, citations, and fiat coordination.**

```mermaid
flowchart TB
    user["Freelancer (Browser)<br/>Wallet Standard · Pollar Social Login"]
    web["Next.js 16 App Router<br/>Payout Modal · Voice Player · Pollar Cash-Out · Portfolio Brief"]
    api["Next.js API Routes + Supabase Edge Functions<br/>faucet · voice/split-proposal · pollar/cashout · portfolio/brief"]
    anchor["payday-protocol (Anchor / Solana Devnet)<br/>SplitConfig PDA · execute_split · SplitExecuted"]
    pollar["Pollar Rails (@pollar/react + @pollar/core)<br/>Embedded Wallet · PHP RampOrder (GCash/Maya/BPI/BDO)"]
    voice["ElevenLabs JS SDK<br/>EN & Tagalog TTS + Cache-Aside MP3 Fallback"]
    firecrawl["Firecrawl /v1/search<br/>Live Financial News & Structured Citations"]
    supa["Supabase<br/>Postgres Cache (voice_narrations, market_brief_citations) · Storage"]

    user --> web
    web -->|"sign & send atomic tx"| anchor
    web --> api
    web --> pollar
    api --> pollar
    api --> voice
    api --> firecrawl
    api --> supa
    voice -.->|"cache-aside"| supa
    firecrawl -.->|"write-through"| supa
```

<a id="how-pollar-is-integrated"></a>

### How Pollar is integrated

Pollar powers both the **entry** (onboarding) and **exit** (local fiat cash-out) of Payday's payment loop:

- **Embedded Wallet & Social Login (`@pollar/react`):** [`app/lib/wallet/pollar.tsx`](app/lib/wallet/pollar.tsx) wraps the app in `<PollarProvider>` and exposes Google login and Email OTP via `usePollar()`. When authenticated, `selectPollarSolanaWallet()` extracts the embedded Solana wallet address and feeds it into [`useActiveWallet()`](app/lib/wallet/use-active-wallet.ts) alongside standard browser wallets.
- **70% Local PHP Cash-Out Modal (`@pollar/core`):** After the Anchor split allocates 70% ($280 USDC) for immediate living expenses, [`app/components/pollar-cashout-modal.tsx`](app/components/pollar-cashout-modal.tsx) presents Philippine off-ramp rails (**GCash**, **Maya**, **BPI**, **BDO**) using [`app/lib/cashout/pollar-cashout.ts`](app/lib/cashout/pollar-cashout.ts). Submitting posts to [`app/api/pollar/cashout/route.ts`](app/api/pollar/cashout/route.ts), which settles a `@pollar/core` `RampOrder` and records the receipt in the **Cash Out to Date** ledger.

---

<a id="04-the-life-of-a-payday"></a>

## 04 · The life of a payday

Six steps from incoming USDC to local PHP cash-out and cited market intelligence:

```mermaid
sequenceDiagram
    autonumber
    participant User as Maria (Browser)
    participant App as Payday Web + API
    participant Chain as Solana Devnet (payday-protocol)
    participant Voice as ElevenLabs + Supabase
    participant Pollar as Pollar PHP Rails
    participant News as Firecrawl + Supabase

    User->>App: Click "Simulate Incoming Salary ($400 USDC)"
    App->>Chain: Transfer 400 Devnet USDC to user ATA
    Chain-->>App: Balance delta detected by payment listener
    App->>Voice: Request EN/TL narration (1.5s budget)
    Voice-->>User: Stream TTS (or instant cache-aside MP3)
    User->>Chain: Sign atomic execute_split (70/20/10)
    Chain-->>User: Transfer $280 USDC + Mint $80 mTBILL + Mint $40 mSPY + SplitExecuted event
    User->>Pollar: Confirm $280 PHP Cash-Out (GCash/Maya/BPI/BDO)
    Pollar-->>User: RampOrder settled & recorded in Cash Out to Date
    User->>News: Open Portfolio Brief
    News-->>User: Clickable Firecrawl citations + ElevenLabs daily audio brief
```

---

<a id="05-why-solana"></a>

## 05 · Why Solana

A conventional Web2 backend can render a 70/20/10 pie chart. Payday uses a custom Rust Anchor program on Solana because **the split rules are enforced in the same atomic execution path that moves the tokens**:

- **Atomic all-or-nothing routing:** `execute_split` executes both USDC transfers and both PDA-signed SPL `mint_to` CPIs (`mTBILL`, `mSPY`) inside one instruction. There is no partial state where USDC leaves the wallet without savings and investments arriving.
- **Deterministic PDA ownership:** Each user's allocation lives at `["split_config", owner]`, enforced via `has_one = owner` and destination-account equality checks on every execution.
- **Zero custody:** Payday never holds user private keys or pools user funds. Every split requires the user's explicit signature.
- **Verifiable onchain receipts:** Every split emits a structured `SplitExecuted` event containing exact amounts, destination ATAs, and cluster timestamp.

> **The UI is not the guard. The Anchor program is.**

---

<a id="06-engineering-decisions--real-incidents"></a>

## 06 · Engineering decisions & real incidents

Every decision below is backed by code and commit history in this repository (full architectural rationale in [`docs/adr/`](docs/adr/), ADR 0001–0015).

<details>
<summary><strong>1. Resolving Anchor Error 2040 (<code>ConstraintDuplicateMutableAccount</code>) in <code>execute_split</code></strong></summary>

When a user's Devnet off-ramp destination and protocol settlement account resolve to the same USDC token account, Anchor's strict account validation rejected the transaction with error `2040` (`ConstraintDuplicateMutableAccount`).

In [`anchor/programs/payday-protocol/src/lib.rs`](anchor/programs/payday-protocol/src/lib.rs), `cash_out_token_account` and `settlement_usdc_account` now carry explicit `dup` annotations while keeping `settlement_usdc_account.key() != user_usdc_account.key()` enforced so the user cannot self-transfer to bypass settlement. Covered by `test_execute_split_succeeds_when_cash_out_and_settlement_share_account` in [`tests.rs`](anchor/programs/payday-protocol/src/tests.rs) (commit `d053082`).

</details>

<details>
<summary><strong>2. Zero-dust basis-point math using checked <code>u128</code> remainder allocation</strong></summary>

Integer division on three independent basis-point legs can strand 1–2 base units of USDC in the user's wallet. `execute_split` computes `cash_out_amount` and `savings_amount` in checked `u128` arithmetic and assigns `invest_amount = amount - cash_out_amount - savings_amount`. Every single base unit of an incoming payout is accounted for, and `validate_bps` refuses any config whose basis points do not sum to exactly `10,000`.

</details>

<details>
<summary><strong>3. Sub-1.5s cache-aside voice architecture so live demos never hang</strong></summary>

Streaming TTS from a third-party API during a live demo is a single point of failure. [`app/api/voice/split-proposal/route.ts`](app/api/voice/split-proposal/route.ts) and [`supabase/functions/voice-split-proposal/index.ts`](supabase/functions/voice-split-proposal/index.ts) enforce a strict timeout against `@elevenlabs/elevenlabs-js` and fall back seamlessly to Supabase Storage (`voice-cache`) and bundled [`public/audio/split-proposal-en.mp3`](public/audio/split-proposal-en.mp3) / [`split-proposal-tl.mp3`](public/audio/split-proposal-tl.mp3) assets (ADR 0006, commits `52ab301`, `f73241d`).

</details>

<details>
<summary><strong>4. Eliminating payment-listener race conditions on incoming USDC deltas</strong></summary>

Polling Devnet RPC while a faucet transaction settles can fire overlapping balance checks and trigger duplicate payout modals. [`app/lib/salary/payment-ingestion.ts`](app/lib/salary/payment-ingestion.ts) and [`app/lib/hooks/use-usdc-payment-listener.ts`](app/lib/hooks/use-usdc-payment-listener.ts) serialize delta ingestion and guard against stale concurrent polls, verified in [`payment-ingestion.test.ts`](app/lib/salary/payment-ingestion.test.ts) (commit `686a7a0`).

</details>

<details>
<summary><strong>5. Unifying browser wallets and Pollar social login behind one address contract</strong></summary>

Freelancers in emerging markets rarely start with a browser extension, while Solana judges test with Phantom or Backpack. [`app/lib/wallet/use-active-wallet.ts`](app/lib/wallet/use-active-wallet.ts) normalizes `@wallet-standard` wallets and `@pollar/react` embedded Solana wallets into a single active-wallet state machine so every downstream hook (`useUsdcPaymentListener`, `usePaydaySplit`, `PollarCashoutModal`) works identically across both onboarding paths (ADR 0012).

</details>

<details>
<summary><strong>6. Zero dummy citations — live Firecrawl extraction with Postgres write-through cache</strong></summary>

Rather than hardcoding fake financial headlines, [`app/api/portfolio/brief/handler.ts`](app/api/portfolio/brief/handler.ts) queries Firecrawl `/v1/search` and normalizes structured citation cards (headline, source domain, timestamp, clickable URL) in [`app/lib/portfolio/market-brief.ts`](app/lib/portfolio/market-brief.ts), persisting results into Supabase PostgreSQL (`public.market_brief_citations`) so subsequent reads stay fast and verifiable (ADR 0013, commits `79a7160`, `813a05e`).

</details>

---

<a id="07-repository-map"></a>

## 07 · Repository map

| Path                                                                   | Responsibility                                                                                                                                                                                                        |
| :--------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`anchor/programs/payday-protocol/`](anchor/programs/payday-protocol/) | Custom Rust Anchor program (`lib.rs`, 268 lines) + LiteSVM test suite (`tests.rs`, 7 tests)                                                                                                                           |
| [`app/api/`](app/api/)                                                 | Server routes for Devnet salary faucet, Pollar PHP cash-out, Firecrawl market brief, and ElevenLabs voice synthesis                                                                                                   |
| [`app/components/`](app/components/)                                   | Dual wallet onboarding, salary faucet banner, payout modal, bilingual voice player, Pollar cash-out modal, multimodal portfolio overview                                                                              |
| [`app/lib/`](app/lib/)                                                 | Protocol instruction builders, SPL token helpers, payment ingestion, Pollar cash-out engine, ElevenLabs & Firecrawl adapters, Supabase SSR/browser clients                                                            |
| [`supabase/`](supabase/)                                               | Deno Edge Functions (`voice-split-proposal`, `portfolio-market-brief`), `config.toml`, and SQL migrations for Postgres cache tables                                                                                   |
| [`public/audio/`](public/audio/)                                       | Pre-rendered English & Tagalog fallback MP3 assets for zero-latency voice resilience                                                                                                                                  |
| [`docs/`](docs/)                                                       | 15 Architecture Decision Records ([`docs/adr/`](docs/adr/)), [`payday-core-spec.md`](docs/spec/payday-core-spec.md), [`GLOSSARY.md`](docs/GLOSSARY.md), and [`SUBMISSION_CHECKLIST.md`](docs/SUBMISSION_CHECKLIST.md) |

---

<a id="08-run-locally"></a>

## 08 · Run locally

### Prerequisites

- **Node.js 20+** and **npm**
- For running Anchor / Rust tests locally: [Rust](https://rustup.rs/), [Solana CLI](https://solana.com/docs/intro/installation), and [Anchor CLI](https://www.anchor-lang.com/docs/installation)

### 1 · Clone and install

```bash
git clone https://github.com/placeholda/payday.git
cd payday
npm install
```

### 2 · Configure environment

```bash
cp .env.example .env.local
```

Default Solana Devnet addresses (`payday-protocol`, `mTBILL`, `mSPY`, and Devnet USDC) are pre-populated in `.env.example`. Sponsor API keys (`NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`, `POLLAR_SECRET_KEY`, `FAUCET_KEYPAIR_SECRET`, `ELEVENLABS_API_KEY`, `FIRECRAWL_API_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) enable live external integrations; when omitted, Payday's cache-aside and sandbox fallbacks keep the full UI runnable locally.

### 3 · Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), connect a Devnet wallet or sign in via Pollar, and click **Simulate Incoming Salary ($400 USDC)**.

### 4 · Verify & run test suites

```bash
# TypeScript type-checking
npm run typecheck

# Unit & API contract tests (Vitest — 13 test files, 60 tests)
npm test

# Production Next.js build & ESLint
npm run build
npm run lint

# Anchor program build & LiteSVM Rust test suite (7 payday-protocol tests + 4 template vault tests)
npm run anchor-test
```

---

<a id="09-what-works-today"></a>

## 09 · What works today

<details open>
<summary><strong>Observed & verified</strong></summary>

- **`payday-protocol` deployed on Solana Devnet** at [`D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`](https://explorer.solana.com/address/D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R?cluster=devnet) with verified `SplitConfig` PDA initialization, atomic 70/20/10 SPL transfers/mints, and `SplitExecuted` event emission.
- **7 LiteSVM Rust tests** verifying happy-path 400 USDC atomic splits, invalid basis-point rejection (`6000`), zero-amount rejection (`6001`), unauthorized caller rejection (`2006`), mismatched destination rejection (`6003`), and shared cash-out/settlement account handling (`dup`).
- **60 Vitest tests across 13 files** covering dual-wallet state normalization, payment listener delta ingestion, Anchor instruction encoding, Pollar PHP quote & validation logic, ElevenLabs cache-aside state transitions, and Firecrawl citation normalization.
- **Live sponsor SDK integrations** for `@pollar/react`, `@pollar/core`, `@elevenlabs/elevenlabs-js`, Firecrawl `/v1/search`, and `@supabase/supabase-js` / `@supabase/ssr`.

</details>

<details>
<summary><strong>Sandbox & Devnet boundaries</strong></summary>

- **`mTBILL` and `mSPY` are Devnet mock SPL mints** controlled by the `payday-protocol` `mint_authority` PDA, representing tokenized US Treasury bills and S&P 500 exposure without claiming real securities custody.
- **Pollar off-ramp settlement** executes against live `@pollar/core` when `POLLAR_SECRET_KEY` is configured and falls back to deterministic Devnet sandbox `RampOrder` receipts when run without live fiat credentials.
- **Voice & brief fallbacks** serve pre-rendered Tagalog/English audio and cached Postgres citations when sponsor API keys are absent or exceed latency budgets.

</details>

<details>
<summary><strong>Deliberately absent (not claimed)</strong></summary>

- **No Solana mainnet deployment** or real-money fiat banking settlement.
- **No custody of user funds or private keys** — Payday never holds seed phrases or pools user balances.
- **No licensed brokerage, KYC, or fiduciary financial advice** — Payday is an educational budgeting and non-custodial automation tool.
- **No leverage, speculative trading, or gamified yield loops** — explicitly excluded to protect freelancer living expenses (ADR 0007).

</details>

---

## Canonical invariants

- **Basis points always sum to `10,000`** — enforced onchain in `validate_bps`.
- **The UI is not the enforcement boundary** — the Anchor program validates owner, mints, and destinations on every split.
- **Zero custody** — funds never leave the user's wallet without an explicit signature.
- **Immediate living costs come first** — 70% stays liquid for local cash-out; rent money is never exposed to equity volatility.
- **No silent demo stalls** — voice and market briefs degrade gracefully via cache-aside fallbacks rather than hanging the flow.
- **Educational budgeting disclaimer** — Payday executes user-defined split rules and surfaces sourced market commentary for informational purposes only; it does not provide licensed fiduciary investment advice.

---

<p align="center">
  <br>
  <strong>Payday</strong><br>
  <sub>Cash out what you need. Save in dollars. Invest the rest.</sub><br><br>
  <a href="#top">Back to top ↑</a>
</p>
# payday
# payday
