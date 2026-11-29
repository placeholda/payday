# Payday Submission & Dual-Video Packaging Checklist

This checklist covers the final human-executed deployment, incognito QA, and dual-video packaging steps required by [ADR 0009](adr/0009-separate-tailored-demo-videos.md), [ADR 0014](adr/0014-readme-proof-of-integration-matrix.md), and [ADR 0015](adr/0015-submission-protocol-and-timeline.md).

---

## 1. Vercel Production Deployment & Incognito QA

### Environment Variables to Set in Vercel (Production)

Copy values from `.env.local` (see [`.env.example`](../.env.example)):

- `NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY`
- `POLLAR_SECRET_KEY`
- `NEXT_PUBLIC_USDC_MINT=294QPDRAykWN9WUaQtBXSMMUW6NTuAJzi4cfMwQX9prd` (must match the Devnet USDC mint held by `FAUCET_KEYPAIR_SECRET`)
- `FAUCET_KEYPAIR_SECRET` (funded Devnet USDC + SOL faucet wallet)
- `NEXT_PUBLIC_PAYDAY_PROTOCOL_PROGRAM_ID=D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`
- `NEXT_PUBLIC_MTBILL_MINT=ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE`
- `NEXT_PUBLIC_MSPY_MINT=FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT`
- `ELEVENLABS_API_KEY`
- `ELEVENLABS_VOICE_ID=EXAVITQu4vr4xnSDxMaL`
- `FIRECRAWL_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_VOICE_CACHE_BASE_URL` _(optional; overrides default Supabase Storage `voice-cache` URL)_

### Incognito Browser Verification Steps

Open the live `https://*.vercel.app` URL in a fresh **Incognito / Private** window and verify:

- [ ] Page loads cleanly over HTTPS with zero console errors or hydration warnings.
- [ ] Network badge displays **Solana Devnet**.
- [ ] Both onboarding paths work: browser wallet (Phantom / Solflare) and Pollar Social Login (Google / Email).
- [ ] Clicking **Simulate Incoming Salary ($400 USDC)** triggers a real Devnet USDC transfer and opens the Payment Received modal.
- [ ] ElevenLabs voice player plays both **Tagalog** and **English** split explanations with visible transcripts.
- [ ] Clicking **Approve & Execute Split** submits the atomic `payday-protocol` transaction and renders a valid Devnet Solana Explorer link.
- [ ] Pollar Cash-Out modal calculates PHP conversion for **GCash / Maya / BPI / BDO**, settles the `RampOrder`, and updates **Cash Out to Date**.
- [ ] Portfolio Overview renders `mTBILL` & `mSPY` balances, plays the ElevenLabs Daily Market Brief, and shows clickable **Firecrawl** source citation cards.
- [ ] Paste the verified Vercel URL into [`README.md`](../README.md) under **Live Demo & Submission Videos**.

---

## 2. Dual-Video Recording & Packaging (ADR 0009)

Record two separate unlisted videos (YouTube Unlisted or Loom) to satisfy both Solana's technical depth bar and Pollar's strict 2-minute cap.

### Video 1: Solana Track Technical Deep-Dive (Target: 2m15s – 2m30s Max)

**Audience:** Solana Overall ($5,000), Best DeFi ($250), ElevenLabs, Firecrawl, and Supabase judges.

| Time          | Visual on Screen                                                | Key Narration Points                                                                                                                                                                                                    |
| ------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0:00 – 0:20` | Landing page + pitch banner                                     | Introduce **Maria Santos**, a Manila freelancer earning $400 USDC. Problem: urgent living costs force 100% cash-out, leaving zero inflation protection or global market exposure.                                       |
| `0:20 – 0:45` | Connect wallet + click **Simulate Incoming Salary ($400 USDC)** | Show dual onboarding (Wallet Standard + Pollar) and real Devnet USDC landing in seconds, triggering the Payment Received modal.                                                                                         |
| `0:45 – 1:15` | Toggle Tagalog → English in Voice Split Player                  | Play the **ElevenLabs** bilingual assistant explaining the **70% Cash-Out ($280) / 20% Protected Savings (`mTBILL`, $80) / 10% Micro-Investing (`mSPY`, $40)** split with cache-aside reliability.                      |
| `1:15 – 1:50` | Approve split → click Solana Explorer link                      | Show the custom Rust Anchor program `payday-protocol` (`D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`) executing the non-custodial atomic split via the Split Config PDA and emitting `SplitExecuted`.                  |
| `1:50 – 2:15` | Pollar Cash-Out modal + Portfolio Overview                      | Briefly confirm the $280 PHP GCash rail via Pollar, then show the **Multimodal Portfolio Overview** with live **Firecrawl** clickable citation cards, **ElevenLabs** daily brief, and **Supabase** write-through cache. |
| `2:15 – 2:30` | Root `README.md` Track Compliance Matrix                        | Close on the Track Verification Matrix with live Devnet addresses and open-source repo link.                                                                                                                            |

### Video 2: Pollar Track Payments Flow (Target: 1m20s – 1m30s Max, Strictly < 2m00s)

**Audience:** Pollar Track ($500) judges.

| Time          | Visual on Screen                                   | Key Narration Points                                                                                                                                |
| ------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0:00 – 0:15` | Landing page                                       | Pitch Payday: turning freelancer USDC payouts into instant Philippine local fiat cash-out plus automated savings, powered end-to-end by **Pollar**. |
| `0:15 – 0:35` | Click Pollar Social Login (Google / Email)         | Demonstrate `@pollar/react` creating/connecting Maria's embedded Solana wallet with zero browser extension friction.                                |
| `0:35 – 0:55` | Trigger $400 USDC salary + approve 70/20/10 split  | Show the $400 USDC payout arriving and atomically earmarking 70% ($280 USDC) for local living expenses.                                             |
| `0:55 – 1:25` | Open Pollar Cash-Out modal → select GCash → submit | Walk through live PHP quote conversion, recipient validation, `@pollar/core` `RampOrder` settlement, and the updated **Cash Out to Date** ledger.   |
| `1:25 – 1:30` | Final dashboard + `README.md` Pollar section       | Recap the seamless stablecoin-to-GCash loop and link to the public repo.                                                                            |

---

## 3. Final Pre-Submission Check

- [ ] Both videos uploaded as **Unlisted** and verified playable in an incognito browser.
- [ ] Video 1 duration verified **≤ 2m30s**; Video 2 duration verified **< 2m00s** (target 1m30s).
- [ ] Live Vercel URL, Video 1 URL, and Video 2 URL updated in [`README.md`](../README.md).
- [ ] GitHub repository is **Public** and `main` branch is pushed and clean.
- [ ] Portal submission completed before the target Saturday 8:00 PM buffer ([ADR 0015](adr/0015-submission-protocol-and-timeline.md)).
