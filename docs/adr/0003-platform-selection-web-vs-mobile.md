# ADR 0003: Platform Selection - Responsive Web App vs. Native Android (Solana Mobile)

## Status

Accepted

## Context

The Solana Mobile track in `Tracks & Prizes.md` offers $500 per team member and physical Seeker devices for top 3 teams. However, it requires a native Android build (React Native/Kotlin), strictly forbids web wrappers/PWAs, requires physical APK installation and Mobile Wallet Adapter (MWA) connection by judges, and carries high execution risk around mobile audio permissions for ElevenLabs. The team has under 48 hours to ship.

## Decision

1. Forfeit the Solana Mobile Track.
2. Build a responsive Web Application (Next.js/React) deployed to a public, SSL-secured URL (Vercel).
3. Ensure the mobile web experience is fully responsive and testable within mobile wallet in-app browsers (e.g., Phantom/Solflare mobile browser).
4. Direct saved engineering time toward bulletproof sponsor integrations (Pollar, ElevenLabs, Firecrawl, Supabase) and custom Anchor program development.

## Consequences

- **Positive**: Eliminates Android build/signing overhead and MWA failure modes; enables zero-friction, single-click testing by judges; ensures stable Web Audio API streaming for ElevenLabs.
- **Negative**: Foregoes eligibility for the $500/member Solana Mobile prize and Seeker hardware.
