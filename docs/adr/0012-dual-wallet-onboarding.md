# ADR 0012: Dual Wallet Onboarding - Solana Wallet Adapter and Pollar Social Login

## Status

Accepted

## Context

Different hackathon judges have different evaluation personas: Solana Web3 purists expect standard browser extension wallets (Phantom, Solflare, Backpack), while judges evaluating the Pollar Track ($500 pool) specifically look for native adoption of Pollar's embedded social login and sponsored transaction rails. Offering only one path alienates one group of judges.

## Decision

1. Implement a **Dual Onboarding Flow** on the landing screen:
   - **Primary Web3 Path**: Standard Solana Wallet Adapter modal supporting Phantom, Solflare, and Backpack.
   - **Mainstream / Pollar Path**: Embedded social login (Google/Email) powered by the `@pollar/react` SDK.
2. Standardize downstream contract interactions: both paths resolve to a valid Solana public key that signs transactions against the `payday-protocol` Anchor program.

## Consequences

- **Positive**: Maximizes scoring on both the $5,000 Solana Overall Track and the $500 Pollar Track; removes onboarding friction for non-crypto testers.
- **Negative**: Requires Person B to maintain two wallet connection state providers in the Next.js app.
