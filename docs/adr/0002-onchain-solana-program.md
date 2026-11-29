# ADR 0002: Custom Onchain Solana Program for Split Execution

## Status

Accepted

## Context

The Solana Track ($5,000 pool) qualification rules in `Tracks & Prizes.md` mandate that submissions must deploy a unique Solana program written in Rust (Anchor, Pinocchio, Quasar, or vanilla Rust) to devnet or mainnet, and list program deployment addresses in the README. A purely client-side web application orchestrating SPL transfers and Jupiter swaps would be automatically disqualified from the $5,000 track.

## Decision

1. Introduce a lightweight Solana Anchor program (`payday-protocol`) deployed to devnet.
2. Program responsibilities:
   - Manage user-specific Split Config Program Derived Addresses (PDAs) storing target allocations (basis points for Cash Out, Savings, and Micro-Investing).
   - Provide an `execute_split` instruction that atomically disperses incoming funds and emits a verifiable onchain `SplitExecuted` event.
3. Assign Person A to scaffold, test, and deploy this contract on Day 1.

## Consequences

- **Positive**: Secures eligibility for the $5,000 Solana Overall Track and the $250 DeFi Track; provides verifiable onchain proof of settlement.
- **Negative**: Adds Rust/Anchor contract development, testing, and devnet deployment overhead to Person A's Day 1 workload.
