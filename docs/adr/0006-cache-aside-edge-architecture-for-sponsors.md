# ADR 0006: Cache-Aside Edge Function Architecture for AI Sponsors

## Status

Accepted

## Context

Relying on synchronous external API calls during judging introduces severe latency and failure risks: live Firecrawl web scraping can take 4–8 seconds, and ElevenLabs real-time voice streaming can throttle or fail under unstable network conditions. Furthermore, client-side exposure of API keys violates security best practices and hackathon criteria.

## Decision

1. Route all Firecrawl, ElevenLabs, and Pollar operations through **Supabase Edge Functions** to keep secret keys secure.
2. Implement a **Cache-Aside Architecture**:
   - Firecrawl runs periodically via an Edge Function to scrape and structure relevant market commentary, storing clean Markdown and source URLs in Supabase Postgres.
   - ElevenLabs voice prompts (in English and Tagalog) for the standard payment and portfolio scenarios are pre-synthesized and stored in Supabase Storage.
3. Live requests attempt dynamic generation with a strict 1.5-second timeout, falling back seamlessly to cached assets if the external API lags or errors out.
4. Render visible provenance badges ("Powered by Firecrawl", "Voice by ElevenLabs") linking to source data for hackathon track verification.

## Consequences

- **Positive**: Guarantees sub-500ms response times during live judging; eliminates demo-breaking API crashes; fulfills qualification requirements for Supabase, Firecrawl, and ElevenLabs.
- **Negative**: Requires Person C to pre-seed cache records and audio assets during Day 1/Day 2 morning setup.
