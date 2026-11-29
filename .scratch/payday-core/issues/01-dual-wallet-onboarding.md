# 01: Dual Wallet Onboarding (Solana Wallet Adapter + Pollar Social Login)

**What to build:** A responsive onboarding view that allows a freelancer to connect using either their existing Solana browser extension wallet (Phantom, Solflare, Backpack) or their Google/Email account via Pollar embedded social login. Once connected, the user sees their active public key, network status (Solana Devnet), and a disconnect option.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] User can connect a Solana browser wallet via standard Solana Wallet Adapter (Phantom, Solflare, Backpack).
- [ ] User can authenticate via Google/Email using the Pollar React SDK (`@pollar/react`) to generate an embedded Solana wallet.
- [ ] Connected wallet public key and Devnet network badge are clearly visible in the UI header.
- [ ] User can disconnect or switch wallets at any time.
- [ ] Layout is fully responsive and testable in mobile wallet in-app browsers.
