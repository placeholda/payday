import {
  createKeyPairSignerFromBytes,
  type Address,
  type KeyPairSigner,
} from "@solana/kit";
import { createClient } from "@solana/kit-client-rpc";
import { getClusterUrl } from "../../../lib/solana-client";
import {
  SALARY_AMOUNT_USDC_RAW,
  USDC_DECIMALS,
  buildUsdcTransferInstructions,
  getUsdcMintAddress,
} from "../../../lib/salary/spl-token";
import { handleSalaryFaucetRequest } from "./handler";

export const runtime = "nodejs";

function parseFaucetSecretBytes(raw: string): Uint8Array | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (
      Array.isArray(parsed) &&
      parsed.length === 64 &&
      parsed.every(
        (n) =>
          typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 255
      )
    ) {
      return new Uint8Array(parsed);
    }
  } catch {
    // Fall through to base64 decoding.
  }

  const decoded = Buffer.from(trimmed, "base64");
  return decoded.length === 64 ? new Uint8Array(decoded) : null;
}

async function loadFaucetSigner(): Promise<KeyPairSigner | null> {
  const secret = process.env.FAUCET_KEYPAIR_SECRET;
  if (!secret) return null;

  const bytes = parseFaucetSecretBytes(secret);
  if (!bytes) {
    throw new Error(
      "FAUCET_KEYPAIR_SECRET must be a 64-byte JSON array or base64 string."
    );
  }
  return createKeyPairSignerFromBytes(bytes);
}

export async function POST(request: Request): Promise<Response> {
  const mint = getUsdcMintAddress();
  const rpcUrl =
    process.env.SOLANA_DEVNET_RPC_URL?.trim() || getClusterUrl("devnet");

  let signer: KeyPairSigner | null;
  try {
    signer = await loadFaucetSigner();
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Invalid faucet keypair configuration.";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const dispatchTransfer = signer
    ? async (recipient: Address) => {
        const instructions = await buildUsdcTransferInstructions({
          payer: signer.address,
          sourceOwner: signer.address,
          recipientOwner: recipient,
          mint,
          amountRaw: SALARY_AMOUNT_USDC_RAW,
          decimals: USDC_DECIMALS,
        });

        const client = createClient({
          url: rpcUrl,
          payer: signer,
        });
        const result = await client.sendTransaction([...instructions]);
        return { signature: String(result.context.signature) };
      }
    : null;

  return handleSalaryFaucetRequest(request, { mint, dispatchTransfer });
}
