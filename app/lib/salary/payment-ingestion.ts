import { SALARY_AMOUNT_USDC_RAW } from "./spl-token";

export const DEFAULT_SALARY_SENDER = "US Client";

export type PaymentSource = "onchain" | "fallback";

export type ReceivedPayment = {
  amountRaw: bigint;
  senderLabel: string;
  source: PaymentSource;
  signature?: string;
};

export type PaymentIngestionState = {
  latestBalanceRaw: bigint | null;
  pendingSignature: string | null;
  receivedPayment: ReceivedPayment | null;
};

export type PaymentIngestionEvent =
  | { type: "WALLET_CHANGED" }
  | { type: "FAUCET_DISPATCHED"; signature: string }
  | { type: "ONCHAIN_BALANCE_OBSERVED"; balanceRaw: bigint }
  | { type: "TRIGGER_FALLBACK_PAYMENT" }
  | { type: "DISMISS_PAYMENT" };

export function createInitialPaymentIngestionState(): PaymentIngestionState {
  return {
    latestBalanceRaw: null,
    pendingSignature: null,
    receivedPayment: null,
  };
}

export function paymentIngestionReducer(
  state: PaymentIngestionState,
  event: PaymentIngestionEvent
): PaymentIngestionState {
  switch (event.type) {
    case "WALLET_CHANGED":
      return createInitialPaymentIngestionState();

    case "FAUCET_DISPATCHED":
      if (
        state.receivedPayment &&
        state.receivedPayment.source === "onchain" &&
        !state.receivedPayment.signature
      ) {
        return {
          ...state,
          pendingSignature: null,
          receivedPayment: {
            ...state.receivedPayment,
            signature: event.signature,
          },
        };
      }
      return {
        ...state,
        pendingSignature: event.signature,
      };

    case "ONCHAIN_BALANCE_OBSERVED": {
      if (state.latestBalanceRaw === null) {
        return {
          ...state,
          latestBalanceRaw: event.balanceRaw,
        };
      }

      if (event.balanceRaw > state.latestBalanceRaw) {
        const delta = event.balanceRaw - state.latestBalanceRaw;
        return {
          ...state,
          latestBalanceRaw: event.balanceRaw,
          pendingSignature: null,
          receivedPayment: {
            amountRaw: delta,
            senderLabel: DEFAULT_SALARY_SENDER,
            source: "onchain",
            ...(state.pendingSignature
              ? { signature: state.pendingSignature }
              : {}),
          },
        };
      }

      return {
        ...state,
        latestBalanceRaw: event.balanceRaw,
      };
    }

    case "TRIGGER_FALLBACK_PAYMENT":
      return {
        ...state,
        receivedPayment: {
          amountRaw: SALARY_AMOUNT_USDC_RAW,
          senderLabel: DEFAULT_SALARY_SENDER,
          source: "fallback",
        },
      };

    case "DISMISS_PAYMENT":
      return {
        ...state,
        receivedPayment: null,
      };
  }
}
