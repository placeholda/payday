import {
  AccountRole,
  address,
  getAddressEncoder,
  getProgramDerivedAddress,
  type Address,
  type Instruction,
} from "@solana/kit";

export const SYSTEM_PROGRAM_ADDRESS = address(
  "11111111111111111111111111111111"
);
export const TOKEN_PROGRAM_ADDRESS = address(
  "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
);
export const ASSOCIATED_TOKEN_PROGRAM_ADDRESS = address(
  "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
);

/** Circle's canonical Devnet USDC mint (6 decimals). */
export const DEFAULT_DEVNET_USDC_MINT = address(
  "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
);

export const USDC_DECIMALS = 6;
export const SALARY_AMOUNT_USDC = 400;
export const SALARY_AMOUNT_USDC_RAW =
  BigInt(SALARY_AMOUNT_USDC) * 10n ** BigInt(USDC_DECIMALS);

const CREATE_ATA_IDEMPOTENT_DISCRIMINATOR = 1;
const TRANSFER_CHECKED_DISCRIMINATOR = 12;

export function getUsdcMintAddress(): Address {
  const configured = process.env.NEXT_PUBLIC_USDC_MINT?.trim();
  return configured ? address(configured) : DEFAULT_DEVNET_USDC_MINT;
}

export async function findAssociatedTokenAddress(
  owner: Address,
  mint: Address,
  tokenProgram: Address = TOKEN_PROGRAM_ADDRESS
): Promise<Address> {
  const encoder = getAddressEncoder();
  const [ata] = await getProgramDerivedAddress({
    programAddress: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
    seeds: [
      encoder.encode(owner),
      encoder.encode(tokenProgram),
      encoder.encode(mint),
    ],
  });
  return ata;
}

export type BuildUsdcTransferParams = {
  payer: Address;
  sourceOwner: Address;
  recipientOwner: Address;
  mint: Address;
  amountRaw: bigint;
  decimals: number;
};

export async function buildUsdcTransferInstructions(
  params: BuildUsdcTransferParams
): Promise<readonly Instruction[]> {
  const [sourceAta, destinationAta] = await Promise.all([
    findAssociatedTokenAddress(params.sourceOwner, params.mint),
    findAssociatedTokenAddress(params.recipientOwner, params.mint),
  ]);

  const createAtaInstruction: Instruction = {
    programAddress: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
    accounts: [
      { address: params.payer, role: AccountRole.WRITABLE_SIGNER },
      { address: destinationAta, role: AccountRole.WRITABLE },
      { address: params.recipientOwner, role: AccountRole.READONLY },
      { address: params.mint, role: AccountRole.READONLY },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
      { address: TOKEN_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ],
    data: new Uint8Array([CREATE_ATA_IDEMPOTENT_DISCRIMINATOR]),
  };

  const transferData = new Uint8Array(10);
  const view = new DataView(transferData.buffer);
  view.setUint8(0, TRANSFER_CHECKED_DISCRIMINATOR);
  view.setBigUint64(1, params.amountRaw, true);
  view.setUint8(9, params.decimals);

  const transferInstruction: Instruction = {
    programAddress: TOKEN_PROGRAM_ADDRESS,
    accounts: [
      { address: sourceAta, role: AccountRole.WRITABLE },
      { address: params.mint, role: AccountRole.READONLY },
      { address: destinationAta, role: AccountRole.WRITABLE },
      { address: params.sourceOwner, role: AccountRole.READONLY_SIGNER },
    ],
    data: transferData,
  };

  return [createAtaInstruction, transferInstruction];
}

const SPL_TOKEN_AMOUNT_OFFSET = 64;
const SPL_TOKEN_AMOUNT_END = 72;

export function decodeSplTokenAccountAmount(data: Uint8Array): bigint | null {
  if (data.byteLength < SPL_TOKEN_AMOUNT_END) {
    return null;
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  return view.getBigUint64(SPL_TOKEN_AMOUNT_OFFSET, true);
}

const USDC_SCALE = 10n ** BigInt(USDC_DECIMALS);

export function formatTokenAmount(amountRaw: bigint): string {
  const whole = amountRaw / USDC_SCALE;
  const remainder = amountRaw % USDC_SCALE;
  if (remainder === 0n) {
    return whole.toString();
  }
  const cents = (remainder / 10_000n).toString().padStart(2, "0");
  return `${whole.toString()}.${cents}`;
}

export const formatUsdcAmount = formatTokenAmount;
