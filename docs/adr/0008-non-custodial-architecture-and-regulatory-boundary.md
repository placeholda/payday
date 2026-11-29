# ADR 0008: Non-Custodial Architecture and Regulatory Boundary

## Status

Accepted

## Context

Fintech applications handling automated payments and investment routing face sharp regulatory scrutiny regarding money transmission licenses (MTL) and unauthorized investment advice (broker-dealer / RIA regulations). Ambiguity during judging damages credibility.

## Decision

1. Implement a **Strictly Non-Custodial Smart Contract**:
   - The `payday-protocol` Anchor program executes splitting atomically via Program Derived Addresses and direct SPL token transfers.
   - Payday never pools, escrows, or takes custody of user payroll funds.
2. Maintain a **Budgeting & Educational Role for AI**:
   - The assistant is framed strictly as an automated budgeting tool and educational translator, not a financial advisor.
   - The assistant never issues prescriptive investment advice ("buy this stock"), but instead translates the user's pre-configured budgeting rule and summarizes objective, cited market news via Firecrawl.
3. Explicitly document production regulatory requirements in the README:
   - Broker-dealer partner integration (e.g., DriveWealth / Alpaca API) for real-world equity settlement.
   - Bangko Sentral ng Pilipinas (BSP) registered Virtual Asset Service Provider (VASP) integration for Philippine local off-ramping.

## Consequences

- **Positive**: Shields the project from legal and fiduciary red flags; projects institutional maturity to hackathon judges and investors.
- **Negative**: Requires prominent UI disclaimers ("Educational budgeting prototype; not financial advice").
