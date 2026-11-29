# ADR 0010: Simulated Salary Payout Trigger UX

## Status

Accepted

## Context

The core value proposition of Payday activates at the exact moment a freelancer receives an incoming USDC payment. In a live hackathon judging scenario, judges evaluating dozens of projects cannot be expected to configure a secondary wallet or execute manual off-platform devnet transfers. Passive listening on an empty wallet creates high user friction and demo abandonment.

## Decision

1. Implement a prominent **"Simulate Incoming Salary ($400 USDC)"** interactive trigger in the web demo banner.
2. Back the trigger with a secure Supabase Edge Function that transfers real devnet USDC from a pre-funded backend test keypair to the user's connected wallet.
3. Automatically activate the web app's onchain RPC transfer listener upon completion, seamlessly launching the "Payment Received" modal and triggering the ElevenLabs bilingual voice explanation.

## Consequences

- **Positive**: Enables judges to experience the live onchain detection and voice split within 5 seconds of connecting their wallet; guarantees a flawless, self-contained evaluation path.
- **Negative**: Requires setting up and funding a backend devnet keypair with test SOL and devnet USDC.
