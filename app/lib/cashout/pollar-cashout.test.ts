import { describe, expect, it } from "vitest";
import {
  PH_CASHOUT_DESTINATIONS,
  buildPollarCashoutQuotes,
  buildSettledRampOrder,
  createEmptyCashoutLedger,
  loadCashoutLedger,
  recordCashoutReceipt,
  saveCashoutLedger,
  validateCashoutRecipient,
  type CashoutReceipt,
} from "./pollar-cashout";

const WALLET_A = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";
const WALLET_B = "9xQeWvG816bUx9EPjHmaT23yvVM2ZWbrrpZb9PusVFin";

describe("Pollar PH cash-out quotes", () => {
  it("builds pre-populated $280 USDC -> PHP quotes for GCash, Maya, and Local Bank", () => {
    const quotes = buildPollarCashoutQuotes({
      amountUsdc: "280.00",
      walletAddress: WALLET_A,
      nowMs: Date.UTC(2026, 10, 28, 12, 0, 0),
    });

    expect(quotes).toHaveLength(3);
    expect(PH_CASHOUT_DESTINATIONS.map((d) => d.id)).toEqual([
      "gcash",
      "maya",
      "local_bank",
    ]);

    // GCash: $280.00 * (1 - 0.005) = $278.60 * 57.50 PHP = 16019.50 PHP
    const gcashQuote = quotes[0];
    expect(gcashQuote.amountIn).toBe("280.00");
    expect(gcashQuote.amountOut).toBe("16019.50");
    expect(gcashQuote.legs).toHaveLength(1);
    expect(gcashQuote.legs[0].kind).toBe("PROVIDER_OFFRAMP");
    expect(gcashQuote.legs[0].from).toMatchObject({
      kind: "asset",
      code: "USDC",
      chain: "SOLANA",
    });
    expect(gcashQuote.legs[0].to).toMatchObject({
      kind: "fiat",
      currency: "PHP",
      country: "PH",
    });
    expect(gcashQuote.legs[0].providerFees[0].amount).toBe("1.40");

    // Local bank: $280.00 * (1 - 0.0075) = $277.90 * 57.50 PHP = 15979.25 PHP
    const bankQuote = quotes[2];
    expect(bankQuote.amountOut).toBe("15979.25");
    expect(bankQuote.legs[0].providerFees[0].amount).toBe("2.10");
  });

  it("filters quotes to a specific destination rail when requested", () => {
    const quotes = buildPollarCashoutQuotes({
      amountUsdc: "280.00",
      walletAddress: WALLET_A,
      destinationId: "maya",
    });

    expect(quotes).toHaveLength(1);
    expect(quotes[0].quoteId).toContain("maya");
    // Maya: $280.00 * (1 - 0.005) = $278.60 * 57.45 PHP = 16005.57 PHP
    expect(quotes[0].amountOut).toBe("16005.57");
  });

  it("rejects zero or non-numeric USDC amounts", () => {
    expect(() =>
      buildPollarCashoutQuotes({
        amountUsdc: "0",
        walletAddress: WALLET_A,
      })
    ).toThrow(/positive/i);

    expect(() =>
      buildPollarCashoutQuotes({
        amountUsdc: "not-a-number",
        walletAddress: WALLET_A,
      })
    ).toThrow(/valid/i);
  });
});

describe("recipient validation per Philippine rail", () => {
  it("accepts valid GCash mobile numbers and rejects malformed ones", () => {
    const ok = validateCashoutRecipient("gcash", {
      recipientName: "Maria Santos",
      mobileNumber: "09171234567",
    });
    expect(ok.valid).toBe(true);

    const okIntl = validateCashoutRecipient("gcash", {
      recipientName: "Maria Santos",
      mobileNumber: "+639171234567",
    });
    expect(okIntl.valid).toBe(true);

    const bad = validateCashoutRecipient("gcash", {
      recipientName: "Maria Santos",
      mobileNumber: "12345",
    });
    expect(bad.valid).toBe(false);
    if (!bad.valid) {
      expect(bad.errors.mobileNumber).toBeTruthy();
    }
  });

  it("requires bank selection and 10-16 digit account number for local bank transfers", () => {
    const missingBank = validateCashoutRecipient("local_bank", {
      recipientName: "Maria Santos",
      bankName: "",
      accountNumber: "1234567890",
    });
    expect(missingBank.valid).toBe(false);

    const validBank = validateCashoutRecipient("local_bank", {
      recipientName: "Maria Santos",
      bankName: "BPI",
      accountNumber: "123456789012",
    });
    expect(validBank.valid).toBe(true);
  });
});

describe("settled RampOrder builder and cumulative Cash Out to Date ledger", () => {
  it("builds a completed @pollar/core RampOrder with actual PHP amount and tx hash", () => {
    const [quote] = buildPollarCashoutQuotes({
      amountUsdc: "280.00",
      walletAddress: WALLET_A,
      destinationId: "gcash",
    });

    const order = buildSettledRampOrder({
      orderId: "pollar_ord_123456",
      quote,
      splitSignature: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
      nowIso: "2026-11-28T12:00:00.000Z",
    });

    expect(order.id).toBe("pollar_ord_123456");
    expect(order.direction).toBe("OFFRAMP");
    expect(order.state).toBe("completed");
    expect(order.pendingAction).toBeNull();
    expect(order.failure).toBeNull();
    expect(order.legs[0].status).toBe("COMPLETED");
    expect(order.legs[0].amountOutActual).toBe("16019.50");
    expect(order.legs[0].onchainTxHash).toBe(
      "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d"
    );
  });

  it("accumulates Cash Out to Date idempotently and isolates per wallet in storage", () => {
    const receipt1: CashoutReceipt = {
      orderId: "ord_1",
      referenceNumber: "PLR-PH-0001",
      destinationId: "gcash",
      destinationLabel: "GCash",
      recipientName: "Maria Santos",
      recipientAccount: "09171234567",
      amountUsdc: "280.00",
      feeUsdc: "1.40",
      amountPhp: "16019.50",
      fxRate: "57.50",
      settledAt: "2026-11-28T12:00:00.000Z",
      settlementMode: "pollar-sandbox",
      splitSignature: "sig_1",
    };
    const receipt2: CashoutReceipt = {
      ...receipt1,
      orderId: "ord_2",
      referenceNumber: "PLR-PH-0002",
      amountUsdc: "280.00",
      amountPhp: "16019.50",
      settledAt: "2026-11-28T13:00:00.000Z",
      splitSignature: "sig_2",
    };

    let ledger = createEmptyCashoutLedger();
    ledger = recordCashoutReceipt(ledger, receipt1);
    // Recording the same orderId or same splitSignature again must not double-count.
    ledger = recordCashoutReceipt(ledger, receipt1);
    ledger = recordCashoutReceipt(ledger, {
      ...receipt1,
      orderId: "ord_1_duplicate_split",
    });
    expect(ledger.totalUsdc).toBe("280.00");
    expect(ledger.totalPhp).toBe("16019.50");
    expect(ledger.receipts).toHaveLength(1);

    ledger = recordCashoutReceipt(ledger, receipt2);
    expect(ledger.totalUsdc).toBe("560.00");
    expect(ledger.totalPhp).toBe("32039.00");
    expect(ledger.receipts).toHaveLength(2);
    expect(ledger.receipts[0].orderId).toBe("ord_2");

    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => {
        map.set(k, v);
      },
    };

    saveCashoutLedger(WALLET_A, ledger, storage);
    expect(loadCashoutLedger(WALLET_A, storage).totalUsdc).toBe("560.00");
    expect(loadCashoutLedger(WALLET_B, storage).totalUsdc).toBe("0.00");
  });
});
