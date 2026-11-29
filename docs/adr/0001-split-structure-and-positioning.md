# ADR 0001: Payout Split Structure and Product Positioning

## Status

Accepted

## Context

Initial assumptions pitched Payday as an investment app allowing emerging-market freelancers (e.g., in the Philippines) to allocate payout money directly into tokenized US stocks. However, freelancers operating in volatile emerging economies prioritize day-to-day liquidity for living expenses (fiat) and capital preservation over speculative equity exposure. Pitching stock trading on salary payments creates high cognitive and economic friction for users and skepticism from judges.

## Decision

1. Position Payday as an **Automated Financial Safety & Wealth Engine** rather than a stock brokerage app.
2. Adopt the default split ratio:
   - **70% Instant Cash-out** to local fiat via Pollar rails.
   - **20% Protected Dollar Savings** in yield-bearing stablecoins.
   - **10% Micro-Investing** in global equities/index funds.
3. Make Pollar an integral, load-bearing infrastructure component for the 70% cash-out rail.

## Consequences

- **Positive**: High believability for hackathon judges; satisfies freelancer living-expense reality; directly qualifies for the Pollar track ($500).
- **Negative**: Adds reliance on Pollar SDK integration alongside DEX swap execution.
