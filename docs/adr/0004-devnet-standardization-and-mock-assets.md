# ADR 0004: Network Deployment and Asset Execution Architecture

## Status

Accepted

## Context

Executing live swaps against real tokenized equities on Solana mainnet introduces severe failure risks: Jupiter API is not designed for custom devnet tokens; mainnet tokenized equities (e.g., Ondo, Backed) require strict KYC whitelisting and have high minimum trade amounts; and judges cannot be expected to spend real mainnet crypto during evaluation. The Solana track qualification requires the Anchor program to be deployed "at least to devnet".

## Decision

1. Deploy the `payday-protocol` Anchor program to **Solana Devnet**.
2. Standardize on dedicated devnet SPL tokens:
   - Devnet USDC (payment currency)
   - `mTBILL` (Protected Savings / capital preservation asset)
   - `mSPY` (Micro-Investing / tokenized global index asset)
3. Implement an in-app **"Seed Demo / Faucet" button** in the UI that airdrops test devnet USDC to connected judge wallets, ensuring an instant, repeatable 30-second golden path.
4. Record a clean, high-resolution mainnet explorer transaction snippet for the demo video narrative to illustrate real-world production intent.

## Consequences

- **Positive**: Zero financial friction for judges; eliminates Jupiter routing breaks on devnet; protects against KYC/geofencing failures; ensures 100% test reliability.
- **Negative**: Relies on mock asset representations (`mTBILL`, `mSPY`) rather than live liquidity pools on devnet.
