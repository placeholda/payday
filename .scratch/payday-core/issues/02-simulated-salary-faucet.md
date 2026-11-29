# 02: Simulated Salary Faucet & Payment Ingestion Trigger

**What to build:** An interactive "Simulate Incoming Salary ($400 USDC)" trigger in the app header or onboarding banner. When clicked, a backend service dispatches real Devnet USDC from a pre-funded test keypair to the user's connected wallet. The app's onchain account listener detects the balance increase and transitions the UI into a celebratory "Payment Received: $400 USDC from US Client" state.

**Blocked by:** 01: Dual Wallet Onboarding (Solana Wallet Adapter + Pollar Social Login)

**Status:** ready-for-agent

- [ ] User can click a prominent "Simulate Incoming Salary ($400 USDC)" demo button.
- [ ] Backend edge function dispatches a real 400 Devnet USDC transfer to the connected wallet.
- [ ] Onchain RPC account listener detects the incoming transfer without manual page refresh.
- [ ] Application state transitions immediately to the "Payment Received: $400 USDC" celebration modal.
- [ ] Fallback test trigger allows judges with already-funded wallets to fire the payment-received state directly.
