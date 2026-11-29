# Payday: Post-Grill Production Thesis & Architecture

> **Status:** Post-Grill Approved Strategy (All 15 ADRs Integrated)  
> **Target Tracks:** Solana Overall ($5,000), Pollar ($500), Firecrawl ($1,197/mem), ElevenLabs ($897/mem), Supabase ($100/mem), Best DeFi ($250)  
> **Architectural Decisions:** Documented in [`docs/adr/`](file:///home/nandom/Desktop/projects/payday/docs/adr/)  
> **Glossary of Terms:** Documented in [`docs/GLOSSARY.md`](file:///home/nandom/Desktop/projects/payday/docs/GLOSSARY.md)

---

## 1. Revised One-Sentence Pitch

**Payday is a non-custodial, voice-first web app on Solana that intercepts a freelancer's incoming USDC payout, programmatically routing it into local cash-out (via Pollar rails), protected dollar savings, and micro-investments, with an ElevenLabs assistant explaining every split in English and Tagalog.**

---

## 2. Target Persona & Corridor (ADR 0005)

- **Persona:** **Maria Santos**, a 26-year-old freelance UI/UX designer based in Manila, Philippines.
- **Corridor:** US Employer / International Client $\rightarrow$ Maria in Manila paying **$400 USDC** per milestone.
- **Economic Reality:** Maria cannot afford speculative stock volatility on her grocery and rent money. She requires an automated budgeting tool that secures her immediate living costs in local fiat, preserves savings in stable dollars, and micro-allocates a small surplus for long-term growth.
- **Languages:** **English** and **Tagalog (Filipino)**.

---

## 3. The "Cash Out + Save + Grow" Allocation (ADR 0001)

Rather than pitching risky equity trading to cash-strapped workers, Payday defaults to a balanced, believable three-tier allocation:

1. **70% Instant Cash-Out ($280)**: Converted to Philippine Peso (PHP) and routed to local bank accounts or GCash/Maya via **Pollar rails**.
2. **20% Protected Dollar Savings ($80)**: Preserved in dollar-denominated short-term US Treasury yield (`mTBILL` on devnet) to hedge against local currency inflation.
3. **10% Micro-Investing ($40)**: Allocated to a diversified global index (`mSPY` on devnet) for long-term wealth compounding.

---

## 4. Product Golden Path (Tier 1 Mandatory P0)

1. **Dual Onboarding (ADR 0012):** Maria connects either via standard **Solana Wallet Adapter** (Phantom, Solflare) or via **Pollar Social Login** (Google/Email).
2. **One-Click Salary Simulation (ADR 0010):** A prominent _"Simulate Incoming Salary ($400 USDC)"_ button triggers a backend devnet transfer, firing the onchain payment listener.
3. **Bilingual Voice Explanation (ADR 0006):** An ElevenLabs conversational agent warmly explains the incoming funds and proposed 70/20/10 split in Maria's selected language (Tagalog or English).
4. **Non-Custodial Onchain Execution (ADR 0002, ADR 0008):** With one click, Maria approves the transaction. The `payday-protocol` Anchor program on Solana Devnet executes the atomic distribution via her Split Config PDA and emits a verified onchain event.
5. **Local Cash-Out Modal (ADR 0001):** The `@pollar/react` component confirms the simulated $280 transfer to Maria's GCash account with zero friction.
6. **Multimodal Portfolio Brief (ADR 0013):** On the portfolio tab, an ElevenLabs audio widget narrates daily market moves, supported by structured, clickable citation cards scraped live by **Firecrawl**.

---

## 5. Feature Prioritization & Backlog (ADR 0011)

### Tier 1: Core Golden Path (Strict Saturday 12:00 PM Freeze)

- Dual wallet connection (Solana Wallet Adapter + Pollar)
- Salary simulator trigger ($400 devnet USDC)
- `payday-protocol` Anchor program on Devnet
- ElevenLabs bilingual voice explanation (EN / Tagalog)
- Pollar cash-out modal integration
- Firecrawl multimodal portfolio brief with source citations
- Sub-500ms cache-aside Supabase Edge Functions

### Tier 2: Bonus Backlog ("If Time Permits")

- Savings streaks and gamification badges
- Weekly micro-savings challenges
- Multi-asset basket selectors
- Email/push notification triggers

---

## 6. Technical Stack & Deployment Architecture

- **Blockchain:** Solana Devnet. Custom Anchor program (`payday-protocol`) written in Rust.
- **Frontend:** Responsive Next.js (React + Tailwind CSS), deployed on Vercel with public SSL URL.
- **Wallet Infrastructure:** Solana Wallet Adapter + Pollar React SDK (`@pollar/react`).
- **Backend & Auth:** Supabase (PostgreSQL schema, Auth, Storage for audio fallbacks, Edge Functions for secret key protection).
- **AI Infrastructure:**
  - **ElevenLabs:** Streaming multilingual TTS & conversational voice (English & Tagalog).
  - **Firecrawl:** Financial news extraction, structured markdown parsing, and source citations.
- **Cache-Aside Architecture (ADR 0006):** Edge Functions attempt dynamic generation, instantly falling back to pre-seeded caches to ensure zero latency during judging.

---

## 7. Hackathon Track Matrix & Strategy

| Track              | Prize Pool | Load-Bearing Integration                             | Deliverables                                                  |
| ------------------ | ---------- | ---------------------------------------------------- | ------------------------------------------------------------- |
| **Solana Overall** | $5,000     | Custom Anchor Program on Devnet (`payday-protocol`)  | Rust contract, Devnet program ID, Explorer links, 2m30s video |
| **Pollar Track**   | $500       | Pollar Social Login & 70% Local Cash-Out Rail        | `@pollar/react` modal, user flow in README, 1m30s video       |
| **ElevenLabs**     | $897/mem   | Multilingual Conversational Voice (EN + Tagalog)     | Live streaming audio player & pre-rendered fallback assets    |
| **Firecrawl**      | $1,197/mem | Financial Web Scraper & Citation Engine              | Structured market extraction & clickable UI source cards      |
| **Supabase**       | $100/mem   | Edge Functions, DB Schema, Asset Caching             | Edge functions protecting API secrets & relational history    |
| **Best DeFi**      | $250       | Programmatic salary split into yield/index SPL mints | Non-custodial atomic token routing on Solana Devnet           |

---

## 8. Dual-Video Submission Strategy (ADR 0009)

1. **Video 1 (Solana Track - 2m30s Max):** Deep technical dive highlighting the Anchor Rust program on Devnet, non-custodial PDA routing, the Maria Santos narrative, ElevenLabs bilingual voice, and Firecrawl market citations.
2. **Video 2 (Pollar Track - 1m30s Max):** Targeted video strictly under Pollar's 2-minute limit, demonstrating social onboarding, USDC receipt, and seamless 70% off-ramping into Philippine local rails.

---

## 9. Recommended Timeline (ADR 0015)

- **Saturday 12:00 PM (Noon):** Absolute Feature Freeze. Shift 100% of focus to polish and bugfixes.
- **Saturday 6:00 PM:** Suggested Code Freeze. Lock main branch.
- **Saturday 6:00 PM – 8:00 PM:** Incognito URL verification, video link check, README matrix verification, and portal submission.
