import { describe, expect, it, vi } from "vitest";
import { address } from "@solana/kit";
import { DEFAULT_DEVNET_USDC_MINT } from "../../../lib/salary/spl-token";
import { handleSalaryFaucetRequest } from "./handler";

const VALID_RECIPIENT = address("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");

function makeRequest(body: unknown): Request {
  return new Request("http://localhost:3000/api/faucet/salary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("handleSalaryFaucetRequest", () => {
  it("dispatches 400 Devnet USDC and returns the transaction contract", async () => {
    const dispatchTransfer = vi.fn().mockResolvedValue({
      signature: "5FakeSig111111111111111111111111111111111111",
    });

    const response = await handleSalaryFaucetRequest(
      makeRequest({ recipient: VALID_RECIPIENT }),
      { mint: DEFAULT_DEVNET_USDC_MINT, dispatchTransfer }
    );

    expect(response.status).toBe(200);
    expect(dispatchTransfer).toHaveBeenCalledWith(VALID_RECIPIENT);
    await expect(response.json()).resolves.toEqual({
      signature: "5FakeSig111111111111111111111111111111111111",
      amountUsdc: 400,
      amountRaw: "400000000",
      recipient: VALID_RECIPIENT,
      mint: DEFAULT_DEVNET_USDC_MINT,
    });
  });

  it("rejects missing or invalid Solana recipient addresses with 400", async () => {
    const dispatchTransfer = vi.fn();

    const invalidRes = await handleSalaryFaucetRequest(
      makeRequest({ recipient: "not-a-solana-address" }),
      { mint: DEFAULT_DEVNET_USDC_MINT, dispatchTransfer }
    );
    expect(invalidRes.status).toBe(400);
    expect(dispatchTransfer).not.toHaveBeenCalled();

    const malformedRes = await handleSalaryFaucetRequest(
      makeRequest("{bad json"),
      { mint: DEFAULT_DEVNET_USDC_MINT, dispatchTransfer }
    );
    expect(malformedRes.status).toBe(400);
  });

  it("returns 503 when the faucet keypair is not configured", async () => {
    const response = await handleSalaryFaucetRequest(
      makeRequest({ recipient: VALID_RECIPIENT }),
      { mint: DEFAULT_DEVNET_USDC_MINT, dispatchTransfer: null }
    );

    expect(response.status).toBe(503);
    const body = (await response.json()) as { error: string };
    expect(body.error).toMatch(/FAUCET_KEYPAIR_SECRET/i);
  });

  it("returns 502 with an error message when the onchain transfer fails", async () => {
    const dispatchTransfer = vi
      .fn()
      .mockRejectedValue(new Error("Insufficient faucet USDC balance"));

    const response = await handleSalaryFaucetRequest(
      makeRequest({ recipient: VALID_RECIPIENT }),
      { mint: DEFAULT_DEVNET_USDC_MINT, dispatchTransfer }
    );

    expect(response.status).toBe(502);
    const body = (await response.json()) as { error: string };
    expect(body.error).toContain("Insufficient faucet USDC balance");
  });
});
