import { describe, expect, it } from "vitest";
import {
  createInitialPaymentIngestionState,
  paymentIngestionReducer,
} from "./payment-ingestion";
import { SALARY_AMOUNT_USDC_RAW } from "./spl-token";

describe("paymentIngestionReducer", () => {
  it("records the initial balance snapshot without triggering a false payment on already-funded wallets", () => {
    const initial = createInitialPaymentIngestionState();
    const afterLoad = paymentIngestionReducer(initial, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 1_200_000_000n,
    });

    expect(afterLoad.latestBalanceRaw).toBe(1_200_000_000n);
    expect(afterLoad.receivedPayment).toBeNull();
  });

  it("attaches the faucet signature if WebSocket confirmation arrives before the HTTP response", () => {
    let state = createInitialPaymentIngestionState();
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 0n,
    });
    // WebSocket notification arrives first
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 400_000_000n,
    });
    expect(state.receivedPayment?.source).toBe("onchain");
    expect(state.receivedPayment?.signature).toBeUndefined();

    // HTTP response arrives second with signature
    state = paymentIngestionReducer(state, {
      type: "FAUCET_DISPATCHED",
      signature: "5LateSig111111111111111111111111111111111111",
    });

    expect(state.receivedPayment?.signature).toBe(
      "5LateSig111111111111111111111111111111111111"
    );
    expect(state.pendingSignature).toBeNull();
  });

  it("transitions to payment received with the incoming delta when onchain balance increases", () => {
    let state = createInitialPaymentIngestionState();
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 0n,
    });
    state = paymentIngestionReducer(state, {
      type: "FAUCET_DISPATCHED",
      signature: "5TxSig11111111111111111111111111111111111111",
    });
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 400_000_000n,
    });

    expect(state.receivedPayment).toEqual({
      amountRaw: 400_000_000n,
      senderLabel: "US Client",
      source: "onchain",
      signature: "5TxSig11111111111111111111111111111111111111",
    });
    expect(state.pendingSignature).toBeNull();
  });

  it("does not re-trigger on duplicate balance notifications after dismissal", () => {
    let state = createInitialPaymentIngestionState();
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 0n,
    });
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 400_000_000n,
    });
    state = paymentIngestionReducer(state, { type: "DISMISS_PAYMENT" });
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 400_000_000n,
    });

    expect(state.receivedPayment).toBeNull();
  });

  it("allows fallback trigger to fire the $400 USDC payment-received state directly", () => {
    let state = createInitialPaymentIngestionState();
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 800_000_000n,
    });
    state = paymentIngestionReducer(state, {
      type: "TRIGGER_FALLBACK_PAYMENT",
    });

    expect(state.receivedPayment).toEqual({
      amountRaw: SALARY_AMOUNT_USDC_RAW,
      senderLabel: "US Client",
      source: "fallback",
    });
  });

  it("resets baseline and active modal when the connected wallet changes", () => {
    let state = createInitialPaymentIngestionState();
    state = paymentIngestionReducer(state, {
      type: "ONCHAIN_BALANCE_OBSERVED",
      balanceRaw: 400_000_000n,
    });
    state = paymentIngestionReducer(state, {
      type: "TRIGGER_FALLBACK_PAYMENT",
    });
    state = paymentIngestionReducer(state, { type: "WALLET_CHANGED" });

    expect(state).toEqual(createInitialPaymentIngestionState());
  });
});
