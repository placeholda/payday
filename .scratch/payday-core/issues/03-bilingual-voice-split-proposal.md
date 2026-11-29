# 03: Bilingual Voice Split Proposal (ElevenLabs + Language Toggle)

**What to build:** An automated voice narration experience triggered upon payment detection. An ElevenLabs conversational agent warmly explains the proposed 70/20/10 split ($280 Cash Out, $80 Savings, $40 Micro-investing) in natural Tagalog or English. A language toggle allows the user to switch between English and Tagalog, updating both audio playback and on-screen transcript text, backed by sub-500ms cache-aside fallbacks.

**Blocked by:** 02: Simulated Salary Faucet & Payment Ingestion Trigger

**Status:** ready-for-agent

- [ ] Payment detection automatically triggers natural voice playback narrating the 70/20/10 split proposal.
- [ ] Default language corresponds to user preference (Tagalog for Philippine persona, toggleable to English).
- [ ] User can toggle language between English and Tagalog at any time, instantly updating transcript copy and voice audio.
- [ ] Audio player displays an active waveform visualizer and playback controls (play/pause/replay).
- [ ] Sub-500ms response time is maintained via Supabase cache-aside fallback if live ElevenLabs API latency exceeds 1.5 seconds.
- [ ] Transcript clearly displays the three-tier split: 70% Instant Cash Out ($280), 20% Protected Dollar Savings ($80), 10% Micro-Investing ($40).
