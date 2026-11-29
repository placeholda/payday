# GLOSSARY

### Cash Out + Save + Grow

The core three-tier allocation applied automatically to an incoming payment:

- **Cash Out (70%)**: Liquid local fiat (e.g., PHP) routed to the freelancer's local bank/e-wallet via payment rails (Pollar).
- **Protected Savings (20%)**: Capital-preservation bucket held in yield-bearing stablecoins or short-term tokenized US Treasuries.
- **Micro-Investing (10%)**: Long-term wealth generation bucket exposed to tokenized equities or index funds via Solana DEX swaps (Jupiter).

### Pollar

Payment gateway SDK and MCP providing non-custodial wallet onboarding, social logins, local currency off-ramping, and cross-border stablecoin rails.

### Tokenized Equity

Synthetic or backed representation of US/global publicly traded stocks (or index funds) represented as SPL tokens on the Solana network.

### Payday Protocol (Anchor Program)

A lightweight onchain Solana smart contract deployed to devnet that manages user split preferences via Program Derived Addresses (PDAs) and executes/verifies non-custodial asset splitting with verifiable event emission.

### Split Config PDA

Onchain account derived from the user's wallet public key that records the configured split ratios (in basis points) and destination addresses for cash-out, savings, and investments.

### mTBILL & mSPY

Devnet-deployed mock SPL tokens used by Payday to simulate tokenized short-term US Treasury yield (savings bucket) and tokenized S&P 500 index funds (investing bucket) without mainnet KYC barriers.

### Seed Demo / One-Click Faucet

A dedicated UI helper that funds the judge's connected devnet wallet with simulated incoming salary USDC, guaranteeing a zero-latency, fail-safe test run.

### Maria Santos (Target Persona)

The primary user persona: a freelance graphic designer in Manila, Philippines, receiving $400 USDC per project from international clients and seeking an automated way to cash out living expenses while saving and investing.

### Tagalog Voice Agent

ElevenLabs-powered bilingual conversational assistant providing real-time voice narration and guidance in both English and Filipino/Tagalog.

### Cache-Aside Edge Architecture

Backend design using Supabase Edge Functions that attempts live AI synthesis (Firecrawl/ElevenLabs) with an aggressive timeout, instantly falling back to verified cached payloads to ensure zero demo latency and eliminate external API failure risks.

### Non-Custodial Atomic Split

Onchain mechanism whereby the user's wallet directly triggers the Anchor program to distribute funds atomically to pre-set destination accounts without intermediary custody or pooled server wallets.

### Educational Budgeting Assistant

Designation for the ElevenLabs voice and conversational interface, emphasizing that the system executes user-defined allocation rules and educational summaries without providing fiduciary investment advice.

### Dual-Video Strategy

Production strategy deploying two distinct demo videos: a 2m30s technical deep-dive for the $5,000 Solana Overall Track and a 1m30s payments-focused demo for the $500 Pollar Track.

### Salary Simulator Trigger

A demo interface feature powered by a Supabase Edge Function and pre-funded devnet keypair that dispenses $400 devnet USDC to connected judge wallets, instantly firing the onchain payment listener and voice onboarding flow.

### Tier 1 Golden Path

The non-negotiable core product flow required for hackathon submission: Wallet Connect $\rightarrow$ Salary Simulation $\rightarrow$ Bilingual Voice Split $\rightarrow$ Anchor Onchain Execution $\rightarrow$ Pollar Cash-out $\rightarrow$ Firecrawl Portfolio.

### Tier 2 Bonus Backlog

A designated pool of optional post-freeze features (streaks, savings challenges, multi-asset pickers, email alerts) strictly slated for implementation only if time permits.

### Dual Wallet Adapter Architecture

Unified wallet state machine integrating both standard Solana browser extension adapters (Phantom/Solflare) and Pollar's embedded social login SDK (@pollar/react).

### Multimodal Market Brief

An interactive portfolio component combining ElevenLabs voice synthesis with Firecrawl-scraped financial citations and preset conversational chips.

### Track Compliance Matrix

A dedicated verification table placed at the top of the repository README that maps each hackathon prize track directly to its deployed contract address, explorer link, and source code location for rapid judging audits.

### Submission Safety Protocol

Operational guideline recommending a 12:00 PM Saturday feature freeze, a 6:00 PM code freeze, and an 8:00 PM target submission to safeguard against last-minute platform outages.
