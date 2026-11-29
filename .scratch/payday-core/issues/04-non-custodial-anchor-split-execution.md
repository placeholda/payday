# 04: Non-Custodial Atomic Split Execution (`payday-protocol` Anchor Program)

**What to build:** An onchain Anchor smart contract deployed to Solana Devnet that manages user split preferences via Program Derived Addresses (PDAs) and executes non-custodial atomic token distribution. When the user clicks "Confirm Split", the transaction distributes the 400 incoming USDC into target token accounts (off-ramp USDC, `mTBILL` for savings, `mSPY` for micro-investing), emits a verified onchain `SplitExecuted` event, and provides a clickable Solana Explorer transaction receipt link.

**Blocked by:** 03: Bilingual Voice Split Proposal (ElevenLabs + Language Toggle)

**Status:** ready-for-agent

- [ ] Custom `payday-protocol` Anchor program is deployed to Solana Devnet.
- [ ] Program initializes a Split Config PDA storing target basis points (7,000 cash-out, 2,000 savings, 1,000 investing) and destination addresses.
- [ ] `execute_split` instruction validates basis-point sums and atomically distributes tokens to destination accounts.
- [ ] Devnet mock assets (`mTBILL` and `mSPY`) are minted and credited to the user's token accounts.
- [ ] Program emits a verifiable `SplitExecuted` onchain event containing timestamp, amounts, and destination accounts.
- [ ] UI displays transaction confirmation with a direct clickable link to the Solana Explorer (Devnet).
