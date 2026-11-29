# 06: Multimodal Portfolio Overview with Sourced Firecrawl Citations

**What to build:** An interactive portfolio view showing Maria's balances across Protected Savings (`mTBILL`), Micro-Investing (`mSPY`), and cumulative cash-out. Includes an embedded "Listen to Daily Brief" audio button that plays an ElevenLabs voice summary of daily market performance, while rendering structured citation cards showing live financial news scraped via Firecrawl with clickable source URLs and preset question chips.

**Blocked by:** 04: Non-Custodial Atomic Split Execution (`payday-protocol` Anchor Program)

**Status:** ready-for-agent

- [ ] Portfolio page displays real-time balances for `mTBILL` (Savings), `mSPY` (Investing), and total cash-out.
- [ ] "Listen to Daily Brief" button triggers a 20-second ElevenLabs voice summary of market moves in English or Tagalog.
- [ ] Structured citation cards render beneath the player displaying article headlines, source domains, timestamps, and outbound URLs extracted via Firecrawl.
- [ ] UI features preset conversational prompt chips ("Why did my portfolio move today?", "How does inflation affect my savings?").
- [ ] Prominent "Live Web Context Powered by Firecrawl" badge is displayed alongside source links.
- [ ] Supabase cache-aside fallback guarantees sub-500ms loading without live API blocking.
