import { describe, expect, it } from "vitest";
import { AccountRole, address } from "@solana/kit";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  DEFAULT_DEVNET_USDC_MINT,
  SALARY_AMOUNT_USDC_RAW,
  SYSTEM_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
  USDC_DECIMALS,
  buildUsdcTransferInstructions,
  decodeSplTokenAccountAmount,
  findAssociatedTokenAddress,
  formatUsdcAmount,
} from "./spl-token";

const FAUCET_OWNER = address("9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM");
const RECIPIENT_OWNER = address("7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU");

describe("buildUsdcTransferInstructions", () => {
  it("builds idempotent create-ATA and TransferChecked instructions for 400 USDC", async () => {
    const [sourceAta, destinationAta] = await Promise.all([
      findAssociatedTokenAddress(FAUCET_OWNER, DEFAULT_DEVNET_USDC_MINT),
      findAssociatedTokenAddress(RECIPIENT_OWNER, DEFAULT_DEVNET_USDC_MINT),
    ]);

    const instructions = await buildUsdcTransferInstructions({
      payer: FAUCET_OWNER,
      sourceOwner: FAUCET_OWNER,
      recipientOwner: RECIPIENT_OWNER,
      mint: DEFAULT_DEVNET_USDC_MINT,
      amountRaw: SALARY_AMOUNT_USDC_RAW,
      decimals: USDC_DECIMALS,
    });

    expect(instructions).toHaveLength(2);

    // 1. CreateAssociatedTokenIdempotent (discriminator = 1)
    const createAta = instructions[0];
    expect(createAta.programAddress).toBe(ASSOCIATED_TOKEN_PROGRAM_ADDRESS);
    expect(createAta.data).toEqual(new Uint8Array([1]));
    expect(createAta.accounts).toEqual([
      { address: FAUCET_OWNER, role: AccountRole.WRITABLE_SIGNER },
      { address: destinationAta, role: AccountRole.WRITABLE },
      { address: RECIPIENT_OWNER, role: AccountRole.READONLY },
      { address: DEFAULT_DEVNET_USDC_MINT, role: AccountRole.READONLY },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
      { address: TOKEN_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ]);

    // 2. SPL Token TransferChecked (discriminator = 12, amount = 400_000_000n LE, decimals = 6)
    // 400_000_000 = 0x17d78400 -> LE bytes [0x00, 0x84, 0xd7, 0x17, 0x00, 0x00, 0x00, 0x00]
    const transfer = instructions[1];
    expect(transfer.programAddress).toBe(TOKEN_PROGRAM_ADDRESS);
    expect(transfer.data).toEqual(
      new Uint8Array([12, 0x00, 0x84, 0xd7, 0x17, 0x00, 0x00, 0x00, 0x00, 6])
    );
    expect(transfer.accounts).toEqual([
      { address: sourceAta, role: AccountRole.WRITABLE },
      { address: DEFAULT_DEVNET_USDC_MINT, role: AccountRole.READONLY },
      { address: destinationAta, role: AccountRole.WRITABLE },
      { address: FAUCET_OWNER, role: AccountRole.READONLY_SIGNER },
    ]);
  });
});

describe("decodeSplTokenAccountAmount", () => {
  it("reads the u64 little-endian token balance at byte offset 64", () => {
    const rawAccount = new Uint8Array(165);
    // 400_000_000 = 0x17d78400 in little-endian at offset 64
    rawAccount.set([0x00, 0x84, 0xd7, 0x17, 0x00, 0x00, 0x00, 0x00], 64);

    expect(decodeSplTokenAccountAmount(rawAccount)).toBe(400_000_000n);
  });

  it("returns null for truncated account buffers", () => {
    expect(decodeSplTokenAccountAmount(new Uint8Array(64))).toBeNull();
  });
});

describe("formatUsdcAmount", () => {
  it("formats raw 6-decimal USDC base units into currency strings", () => {
    expect(formatUsdcAmount(400_000_000n)).toBe("400");
    expect(formatUsdcAmount(400_500_000n)).toBe("400.50");
    expect(formatUsdcAmount(0n)).toBe("0");
  });
});
