# Payday — End-to-End Human QA Test Plan & Bug Tracker

**Target Environment:** Local Machine (`http://localhost:3000`) -> Pre-Vercel Production Gate  
**Network:** Solana Devnet  
**Test Persona:** Maria Santos (Freelancer, Manila PH — $400 USDC payout, 70/20/10 split)  
**Last Updated:** 2026-11-29

---

## Quick Status Summary

| Gate                    | Status | Notes                                                                                                                                      |
| ----------------------- | :----: | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run typecheck`     |  PASS  | 0 TypeScript errors                                                                                                                        |
| `npm run test`          |  PASS  | 60 / 60 Vitest tests passing (13 files)                                                                                                    |
| `npm run build`         |  PASS  | Clean production build (Pollar SSR warning eliminated)                                                                                     |
| `npm run lint`          |  PASS  | 0 errors, 0 warnings                                                                                                                       |
| `npm run format:check`  |  PASS  | All files formatted (`npm run ci` green)                                                                                                   |
| Live API Smoke Tests    |  PASS  | All 4 API routes respond 200; `/api/portfolio/brief` edge timeout raised to 12s (`maxDuration = 30`)                                       |
| Devnet Faucet Readiness |  PASS  | `u2u2tGBzCGfyxtTUMNFDDvtmdYn4FX6FXpwa8tomJmT` holds `0.991 SOL` and `998,000` Devnet USDC (`294QPDRAykWN9WUaQtBXSMMUW6NTuAJzi4cfMwQX9prd`) |

---

## Pre-Flight Setup (Before Running Human QA)

1. Confirm local server is running on `http://localhost:3000` (`npm run dev`).
2. Confirm browser wallet extension (Phantom, Solflare, or Backpack) is installed and switched to **Solana Devnet**.
3. Open **DevTools -> Console & Network** tabs before starting so you can catch hydration warnings, 4xx/5xx requests, or console errors.
4. Keep a **Private / Incognito** window ready for clean onboarding and Pollar Social Login testing.

---

## End-to-End Human QA Test Cases

Mark each case `[x]` as you verify it, and record `PASS`, `FAIL`, or `BLOCKED` in the Status column. Log any failures in the **Bug & Issue Tracker** below.

### Suite 1: Landing Page, Layout & Global Shell

|    ID     | Test Case                   | Steps                                                                           | Expected Result                                                                                                                           | Status | Bug ID |
| :-------: | --------------------------- | ------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-01** | Clean initial load          | Open `http://localhost:3000` in a fresh browser tab with DevTools Console open. | Page renders hero ("Get paid. Split it smart.") and "Connect to Payday" card. Zero runtime errors or React hydration warnings in Console. |  [ ]   |        |
| **QA-02** | Network badge               | Inspect top header right area.                                                  | Displays **Solana Devnet** badge accurately.                                                                                              |  [ ]   |        |
| **QA-03** | Theme toggle (Light / Dark) | Click theme toggle button in header; refresh page.                              | Switches cleanly between Light and Dark mode with readable contrast across all cards and modals; preference persists on refresh.          |  [ ]   |        |
| **QA-04** | Responsive mobile layout    | Resize viewport to mobile (`375x812`) and tablet (`768x1024`).                  | No horizontal scroll overflow, buttons remain tappable (`min-h-9`/`min-h-10`), cards stack cleanly.                                       |  [ ]   |        |

---

### Suite 2: Dual Wallet Onboarding (Wallet Standard & Pollar)

|    ID     | Test Case                        | Steps                                                                                             | Expected Result                                                                                                                                                                    | Status | Bug ID |
| :-------: | -------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-05** | Browser wallet connect           | Click Phantom / Solflare / Backpack under **Solana wallet** and approve connection.               | Transitions to `Welcome to Payday` dashboard; shows `Connected via <Wallet>`, full address, SOL balance, and USDC balance.                                                         |  [ ]   |        |
| **QA-06** | Copy wallet address              | Click the wallet address box on the dashboard.                                                    | Copies full Solana public key to clipboard; label briefly changes from `Copy` to `Copied!`.                                                                                        |  [ ]   |        |
| **QA-07** | Devnet SOL airdrop               | Click **Airdrop 1 SOL** button.                                                                   | Toast shows "Requesting airdrop...", then either confirms with Solana Explorer tx link (and updates SOL balance) or shows clean rate-limit toast with link to `faucet.solana.com`. |  [ ]   |        |
| **QA-08** | Pollar Social Login (Google)     | Disconnect wallet (or open Incognito), click **Continue with Google**.                            | Pollar OAuth completes, provisions/loads embedded Solana wallet, transitions to `Welcome to Payday` showing `Connected via Pollar`.                                                |  [ ]   |        |
| **QA-09** | Pollar Social Login (Email OTP)  | Disconnect wallet, click **Continue with Email**, enter email & OTP.                              | Pollar email modal completes, transitions to `Welcome to Payday` with embedded Solana address.                                                                                     |  [ ]   |        |
| **QA-10** | Session exclusivity & disconnect | Switch between extension wallet and Pollar, then click **Disconnect** from header `WalletButton`. | Only one active wallet session exists at a time; Disconnect cleanly returns to Onboarding screen.                                                                                  |  [ ]   |        |

---

### Suite 3: Simulated Salary Faucet & Live Payment Detection

|    ID     | Test Case                            | Steps                                                                    | Expected Result                                                                                                                                                                                                                                               | Status | Bug ID |
| :-------: | ------------------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-11** | Devnet listener indicator            | Observe the badge inside **Demo Salary Faucet** banner after connecting. | Transitions from `Connecting Devnet listener...` (amber dot) to `Listening for USDC on Devnet` (green dot).                                                                                                                                                   |  [ ]   |        |
| **QA-12** | Simulate Incoming Salary ($400 USDC) | Click **Simulate Incoming Salary ($400 USDC)**.                          | Button shows `Sending $400 USDC...`; `/api/faucet/salary` returns 200; wallet USDC balance increases by `$400.00`; **Payment Received: $400 USDC** modal opens automatically with `Detected live on Solana Devnet` badge and clickable deposit Explorer link. |  [ ]   |        |
| **QA-13** | Fallback modal trigger               | Close modal, then click **Already funded? Trigger modal**.               | Opens **Payment Received** modal immediately with `Demo fallback trigger` badge so demo can proceed even if Devnet RPC lags.                                                                                                                                  |  [ ]   |        |
| **QA-14** | Modal dismissal & Escape key         | Press `Escape` or click backdrop / `Close` button while not executing.   | Modal closes cleanly and audio playback stops.                                                                                                                                                                                                                |  [ ]   |        |

---

### Suite 4: Bilingual Voice Split Proposal (ElevenLabs + Cache-Aside)

|    ID     | Test Case                      | Steps                                                                      | Expected Result                                                                                                                                                     | Status | Bug ID |
| :-------: | ------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-15** | Split math display             | Inspect the 3 buckets in the Payment Received modal for $400 USDC.         | Displays **Instant Cash Out (70%): $280**, **Protected Savings (20%): $80**, **Micro-Investing (10%): $40**.                                                        |  [ ]   |        |
| **QA-16** | Tagalog audio playback         | Select **Tagalog** in the Voice Split Player and click **Play**.           | Plays clear Tagalog narration matching visible transcript; animated waveform progresses; source badge shows `Live ElevenLabs` or `Cache-Aside Audio` within <=1.5s. |  [ ]   |        |
| **QA-17** | English audio playback         | Toggle to **English** and click **Play**, then **Pause**, then **Replay**. | Switches transcript & audio cleanly to English; Pause halts audio & waveform; Replay restarts from beginning without overlapping audio tracks.                      |  [ ]   |        |
| **QA-18** | Educational disclaimer visible | Inspect bottom of Voice Split Player.                                      | Displays `Educational budgeting assistant; not financial advice.`                                                                                                   |  [ ]   |        |

---

### Suite 5: Non-Custodial Atomic Split Execution (`payday-protocol` on Devnet)

|    ID     | Test Case                                | Steps                                                                                                              | Expected Result                                                                                                                                                                                                                            | Status | Bug ID |
| :-------: | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :----: | :----: |
| **QA-19** | First-time atomic split (Browser Wallet) | With Phantom/Solflare connected and >=400 Devnet USDC + >=0.01 SOL, click **Confirm Split** and approve in wallet. | Executes `initialize_split_config` (first run) + `execute_split` in one transaction. Modal updates to **Split Executed: $400 USDC**, shows `$280 USDC`, `80 mTBILL minted`, `40 mSPY minted`, and a clickable Solana Explorer Devnet link. |  [ ]   |        |
| **QA-20** | Verify on Solana Explorer                | Click **View Transaction on Solana Explorer (Devnet)**.                                                            | Opens Explorer showing `Success`, program `D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R`, SPL token transfers/mints, and `SplitExecuted` program log.                                                                                      |  [ ]   |        |
| **QA-21** | Repeat split (existing PDA)              | Trigger a second $400 salary and click **Confirm Split** again.                                                    | Skips `initialize_split_config` cleanly, runs `execute_split` only, and increments `mTBILL` (+80) and `mSPY` (+40) balances on dashboard.                                                                                                  |  [ ]   |        |
| **QA-22** | User rejects wallet signature            | Click **Confirm Split**, then click **Reject** in Phantom/Solflare.                                                | Modal stays open, button re-enables, displays a clean human-readable error alert (no crash or stuck spinner).                                                                                                                              |  [ ]   |        |
| **QA-23** | Pollar embedded wallet split behavior    | Sign in via Pollar (Google/Email) and click **Confirm Split**.                                                     | Verify expected behavior (currently shows explicit message asking for browser wallet — see **BUG-04** to decide if Pollar signing or copy adjustment is needed for Video 2).                                                               |  [ ]   | BUG-04 |

---

### Suite 6: Pollar Local Fiat Cash-Out (PHP Off-Ramp)

|    ID     | Test Case                              | Steps                                                                                              | Expected Result                                                                                                                                                                                                                                     | Status | Bug ID |
| :-------: | -------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-24** | Open Cash-Out modal from Split Receipt | After split confirms, click **Cash Out Living Expenses ($280)**.                                   | Payment modal closes and **Pollar Local Fiat Cash-Out** modal opens pre-filled with `280` USDC and linked `splitSignature`.                                                                                                                         |  [ ]   |        |
| **QA-25** | GCash full flow                        | Select **GCash** -> Find Route -> Select Quote -> click **Fill Maria's Test Details** -> Continue. | `/api/pollar/cashout` returns 200; receipt shows `SETTLED`, `PLR-PH-...` ref, PHP disbursed amount, FX rate, and fee. Toast confirms disbursement.                                                                                                  |  [ ]   |        |
| **QA-26** | Maya & Local Bank (BPI/BDO) flows      | Start a new cash-out, test **Maya** and **Local Bank** destinations.                               | Required fields update per destination (mobile number vs bank name + account number); preset button fills valid details; settlement succeeds.                                                                                                       |  [ ]   |        |
| **QA-27** | Validation errors                      | Leave recipient name or mobile/account blank (or enter invalid mobile) and submit.                 | Displays inline validation error from `/api/pollar/cashout` (HTTP 400) without crashing or advancing to Status step.                                                                                                                                |  [ ]   |        |
| **QA-28** | Dashboard ledger update                | Close Cash-Out modal and inspect dashboard.                                                        | **Latest Atomic Split Confirmed** badge updates to `Cashed Out via Pollar`; **Latest Fiat Disbursement** card appears; **Cumulative Cash-Out** in Portfolio Overview increments in both USDC and PHP; persists across page reload (`localStorage`). |  [ ]   |        |

---

### Suite 7: Multimodal Portfolio Overview (Firecrawl + ElevenLabs + Supabase)

|    ID     | Test Case                   | Steps                                                                                                                                    | Expected Result                                                                                                                                       | Status | Bug ID |
| :-------: | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :----: |
| **QA-29** | 3-tier balance display      | Inspect top 3 cards in **Multimodal Portfolio Overview**.                                                                                | Shows live onchain `mTBILL` balance, `mSPY` balance, and cumulative Pollar cash-out in USDC & PHP.                                                    |  [ ]   |        |
| **QA-30** | Preset prompt chips         | Click each preset chip (`Why did my portfolio move today?`, `How does inflation affect my savings?`, `How do Fed rates impact mTBILL?`). | Fetches matching Firecrawl citations and updates headline, transcript, and audio brief for each topic.                                                |  [ ]   |        |
| **QA-31** | Daily Brief audio (EN & TL) | Click **Listen to Daily Brief** in English, then toggle to **Tagalog** and play.                                                         | Plays synchronized ElevenLabs audio referencing actual portfolio balances and scraped headlines; waveform animates; Pause and Replay work.            |  [ ]   | BUG-02 |
| **QA-32** | Firecrawl citation cards    | Inspect **Sourced Market Citations** cards and click each card.                                                                          | Renders 2-3 clickable cards with asset tag (`mTBILL`/`mSPY`), domain, timestamp, headline, summary, and opens real external article URL in a new tab. |  [ ]   |        |
| **QA-33** | Sponsor attribution badges  | Check badges in Portfolio Overview header & citations section.                                                                           | `Voice by ElevenLabs ↗` and `Live Web Context Powered by Firecrawl ↗` links render cleanly and open valid URLs.                                       |  [ ]   |        |

---

### Suite 8: Pre-Vercel Deployment & Security Checks

|    ID     | Test Case                   | Steps                                                                                                                                   | Expected Result                                                                                                                                   | Status |     Bug ID     |
| :-------: | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | :----: | :------------: |
| **QA-34** | CI gate (`npm run ci`)      | Run `npm run ci && npm run test && npm run typecheck`.                                                                                  | Build, lint, format:check, tests, and typecheck all exit `0`.                                                                                     |  [ ]   |     BUG-03     |
| **QA-35** | Vercel Env Var parity       | Compare `.env.local` against `docs/SUBMISSION_CHECKLIST.md` and Vercel Project Settings.                                                | Every required env var is set with the **correct Devnet USDC mint** (`294QPDRAykWN9WUaQtBXSMMUW6NTuAJzi4cfMwQX9prd`) and no duplicate/empty keys. |  [ ]   | BUG-01, BUG-06 |
| **QA-36** | No secrets leaked to client | Inspect browser DevTools Network / Sources for `FAUCET_KEYPAIR_SECRET`, `POLLAR_SECRET_KEY`, `ELEVENLABS_API_KEY`, `FIRECRAWL_API_KEY`. | Zero secret keys appear in client bundle or network responses.                                                                                    |  [ ]   |                |

---

## Bug & Issue Tracker

Issues discovered during automated pre-QA and human QA are tracked here.

|   Bug ID   |   Severity   | Area                   | Description                                                                                                                                                                                                                                                                                                                               |  Status   | Fix / Resolution                                                                                                  |
| :--------: | :----------: | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------: | ----------------------------------------------------------------------------------------------------------------- |
| **BUG-01** | **CRITICAL** | Env / Docs / Faucet    | `docs/SUBMISSION_CHECKLIST.md` and `.env.example` listed Circle's Devnet USDC mint (`4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU`), but the funded faucet wallet (`u2u2tGBzCGfyxtTUMNFDDvtmdYn4FX6FXpwa8tomJmT`) holds `998,000` tokens of custom mint `294QPDRAykWN9WUaQtBXSMMUW6NTuAJzi4cfMwQX9prd` and has **NO ATA** for `4zMMC...`. | **Fixed** | Updated `docs/SUBMISSION_CHECKLIST.md` and `.env.example` to `294QPDRAykWN9WUaQtBXSMMUW6NTuAJzi4cfMwQX9prd`.      |
| **BUG-02** |   **HIGH**   | `/api/portfolio/brief` | `POST /api/portfolio/brief` took **16.2 seconds** on Tagalog (`BRIEF TL`) because the Supabase Edge Function (~8.14s) was aborted at 8s, triggering a redundant local 8s fetch.                                                                                                                                                           | **Fixed** | Exported `maxDuration = 30` and raised Edge Function timeout to `12_000`ms in `app/api/portfolio/brief/route.ts`. |
| **BUG-03** |  **MEDIUM**  | CI / Code Quality      | `npm run format:check` failed on 23 files (blocking `npm run ci`), and `npm run lint` reported 2 warnings (`app/components/vault-card.tsx:96`, `app/lib/wallet/signer.ts:45`).                                                                                                                                                            | **Fixed** | Fixed both ESLint warnings and ran `npm run format`.                                                              |
| **BUG-04** |  **MEDIUM**  | Pollar Wallet / UX     | When signed in via Pollar Social Login (Google / Email), `useWallet().signer` is `null`, so clicking **Confirm Split** displays an error asking to connect Phantom/Solflare/Backpack. Verify whether this is intentional or needs attention for Video 2 (Pollar Track).                                                                   |   Open    | Confirm desired behavior during human QA (especially for Video 2 Pollar Track flow).                              |
| **BUG-05** |   **LOW**    | SSR / Build Logs       | `next build` logged `[PollarClient] constructor() called server-side — browser APIs unavailable` twice during static prerendering of `/`.                                                                                                                                                                                                 | **Fixed** | Guarded `<PollarProvider>` in `app/lib/wallet/pollar.tsx` with `useSyncExternalStore` client detection.           |
| **BUG-06** |   **LOW**    | Local Config           | `.env.local` contained duplicate `SUPABASE_URL` and `SUPABASE_ANON_KEY` entries (first empty, later populated).                                                                                                                                                                                                                           | **Fixed** | Removed duplicate empty lines from `.env.local`.                                                                  |

---

## Human QA Sign-Off

- **Tester:** _______________
- **Date:** _______________
- **Ready for Vercel Deploy:** [ ] YES / [ ] NO (Blocking bugs remaining: __________)
