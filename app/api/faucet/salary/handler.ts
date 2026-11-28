import { isAddress, type Address } from "@solana/kit";
import {
  SALARY_AMOUNT_USDC,
  SALARY_AMOUNT_USDC_RAW,
} from "../../../lib/salary/spl-token";

export type SalaryFaucetResponse = {
  signature: string;
  amountUsdc: number;
  amountRaw: string;
  recipient: Address;
  mint: Address;
};

export type SalaryFaucetDeps = {
  mint: Address;
  dispatchTransfer:
    ((recipient: Address) => Promise<{ signature: string }>) | null;
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function handleSalaryFaucetRequest(
  request: Request,
  deps: SalaryFaucetDeps
): Promise<Response> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON request body." }, 400);
  }

  const recipient =
    typeof payload === "object" && payload !== null && "recipient" in payload
      ? (payload as { recipient: unknown }).recipient
      : undefined;

  if (typeof recipient !== "string" || !isAddress(recipient)) {
    return jsonResponse({ error: "Invalid recipient Solana address." }, 400);
  }

  if (!deps.dispatchTransfer) {
    return jsonResponse(
      {
        error:
          "Salary faucet is not configured on the server. Set FAUCET_KEYPAIR_SECRET or use the fallback trigger.",
      },
      503
    );
  }

  try {
    const { signature } = await deps.dispatchTransfer(recipient);
    const body: SalaryFaucetResponse = {
      signature,
      amountUsdc: SALARY_AMOUNT_USDC,
      amountRaw: SALARY_AMOUNT_USDC_RAW.toString(),
      recipient,
      mint: deps.mint,
    };
    return jsonResponse(body, 200);
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Failed to dispatch Devnet USDC transfer.";
    return jsonResponse({ error: message }, 502);
  }
}
