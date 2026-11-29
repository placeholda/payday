# ADR 0013: Multimodal Portfolio Intelligence - Firecrawl Citations with ElevenLabs Audio

## Status

Accepted

## Context

Displaying investment portfolio context as raw text fails to leverage the conversational voice capabilities of ElevenLabs. Conversely, providing audio without provenance prevents judges from verifying the research depth and structured web scraping of Firecrawl.

## Decision

1. Implement a unified **Multimodal Market Brief** on the portfolio screen:
   - **Voice Narration**: An embedded audio component powered by ElevenLabs that speaks a 20-second plain-language market summary in English or Tagalog.
   - **Structured Web Citations**: Directly beneath the player, render structured citation cards extracted via Firecrawl displaying source headlines, publication dates, and outbound URLs.
2. Provide pre-set question chips ("Why did my portfolio move today?", "What is the Fed rate impact on my savings?") to eliminate judge typing latency.

## Consequences

- **Positive**: Showcases synergistic integration between two premier AI sponsors; creates a polished, interactive user experience.
- **Negative**: Requires synchronization between Firecrawl structured JSON output and ElevenLabs speech generation prompts.
