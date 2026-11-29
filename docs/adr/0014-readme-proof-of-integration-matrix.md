# ADR 0014: Standardized README Track Verification Matrix

## Status

Accepted

## Context

Hackathon evaluators review numerous entries under tight time constraints. If a submission requires judges to hunt through code repositories or commit histories to confirm sponsor requirements or contract deployment addresses, the risk of overlooked qualification is high.

## Decision

1. Position an explicit **Track Verification & Sponsor Compliance Matrix** immediately below the project pitch in the root `README.md`.
2. Document every targeted track (Solana, Pollar, Firecrawl, ElevenLabs, Supabase) alongside:
   - Deployed contract address and Solana Explorer link (Devnet).
   - Exact file and component paths for sponsor SDK usage.
   - Live demo URL and unlisted video links.
3. Include concise setup instructions enabling local reproducibility (`npm run dev`, `anchor test`).

## Consequences

- **Positive**: Enables judges to verify 100% compliance within 30 seconds; guarantees no sponsor track points are lost to reviewer friction.
- **Negative**: Requires Person D to keep links and addresses synchronized during final packaging.
