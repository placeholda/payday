# 05: Local Fiat Cash-Out Flow via Pollar Modal (GCash / Bank Rails)

**What to build:** A seamless local off-ramping flow integrated immediately following onchain split execution. Maria can confirm cashing out her $280 allocation into Philippine Peso (PHP) routed directly to her local GCash or bank account through an embedded Pollar checkout/modal interface, fulfilling her immediate daily living expense needs.

**Blocked by:** 04: Non-Custodial Atomic Split Execution (`payday-protocol` Anchor Program)

**Status:** ready-for-agent

- [ ] Successful split execution prompts the user with a "Cash Out Living Expenses" action.
- [ ] Clicking the action launches the `@pollar/react` cash-out modal pre-populated with $280 USDC.
- [ ] User can select Philippine local destination (e.g., GCash / Maya / local bank) and input test recipient details.
- [ ] Modal confirms successful settlement and displays a simulated fiat disbursement receipt.
- [ ] App dashboard updates the cumulative "Cash Out to Date" balance.
