import { describe, expect, it } from "vitest";
import { handlePollarCashoutRequest } from "./handler";

const VALID_WALLET = "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU";

describe("POST /api/pollar/cashout handler", () => {
  it("settles a valid $280 GCash cash-out and returns a RampOrder + disbursement receipt", async () => {
    const result = await handlePollarCashoutRequest(
      {
        walletAddress: VALID_WALLET,
        amountUsdc: "280.00",
        destinationId: "gcash",
        recipient: {
          recipientName: "Maria Santos",
          mobileNumber: "09171234567",
        },
        splitSignature: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
      },
      {
        nowMs: Date.UTC(2026, 10, 28, 12, 0, 0),
        generateId: () => "abcd1234",
      }
    );

    expect(result.status).toBe(200);
    if (result.status !== 200) return;

    expect(result.body.order.state).toBe("completed");
    expect(result.body.order.direction).toBe("OFFRAMP");
    expect(result.body.order.legs[0].amountOutActual).toBe("16019.50");
    expect(result.body.receipt).toMatchObject({
      orderId: "pollar_ord_abcd1234",
      referenceNumber: "PLR-PH-ABCD1234",
      destinationId: "gcash",
      destinationLabel: "GCash",
      recipientName: "Maria Santos",
      recipientAccount: "09171234567",
      amountUsdc: "280.00",
      feeUsdc: "1.40",
      amountPhp: "16019.50",
      fxRate: "57.50",
      settlementMode: "pollar-sandbox",
      splitSignature: "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d",
    });
  });

  it("rejects invalid recipient fields with 400 and fieldErrors", async () => {
    const result = await handlePollarCashoutRequest({
      walletAddress: VALID_WALLET,
      amountUsdc: "280.00",
      destinationId: "local_bank",
      recipient: {
        recipientName: "Maria Santos",
        bankName: "BPI",
        accountNumber: "123",
      },
    });

    expect(result.status).toBe(400);
    if (result.status !== 400) return;
    expect(result.body.fieldErrors?.accountNumber).toBeTruthy();
  });

  it("rejects missing walletAddress or unsupported destinationId with 400", async () => {
    const badWallet = await handlePollarCashoutRequest({
      walletAddress: "",
      amountUsdc: "280.00",
      destinationId: "gcash",
      recipient: { recipientName: "Maria Santos", mobileNumber: "09171234567" },
    });
    expect(badWallet.status).toBe(400);

    const badDest = await handlePollarCashoutRequest({
      walletAddress: VALID_WALLET,
      amountUsdc: "280.00",
      destinationId: "wire_transfer",
      recipient: { recipientName: "Maria Santos", mobileNumber: "09171234567" },
    });
    expect(badDest.status).toBe(400);
  });

  it("falls back to pollar-sandbox within timeout if live Pollar settlement lags or errors", async () => {
    const result = await handlePollarCashoutRequest(
      {
        walletAddress: VALID_WALLET,
        amountUsdc: "280.00",
        destinationId: "maya",
        recipient: {
          recipientName: "Maria Santos",
          mobileNumber: "+639171234567",
        },
      },
      {
        liveTimeoutMs: 25,
        generateId: () => "fallback1",
        settleLive: () =>
          new Promise((resolve) =>
            setTimeout(() => resolve({ orderId: "never" }), 200)
          ),
      }
    );

    expect(result.status).toBe(200);
    if (result.status !== 200) return;
    expect(result.body.receipt.settlementMode).toBe("pollar-sandbox");
    expect(result.body.receipt.amountPhp).toBe("16005.57");
  });
});
