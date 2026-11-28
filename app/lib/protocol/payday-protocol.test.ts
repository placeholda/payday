import { describe, expect, it } from "vitest";
import { AccountRole, address, getAddressDecoder } from "@solana/kit";
import {
  DEFAULT_MSPY_MINT,
  DEFAULT_MTBILL_MINT,
  DEFAULT_SPLIT_BPS,
  PAYDAY_PROTOCOL_PROGRAM_ID,
  buildAtomicSplitTransactionInstructions,
  buildExecuteSplitInstruction,
  buildInitializeSplitConfigInstruction,
  findMintAuthorityPda,
  findSplitConfigPda,
} from "./payday-protocol";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  SALARY_AMOUNT_USDC_RAW,
  SYSTEM_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
} from "../salary/spl-token";

const OWNER = address("4kDSX6pUkSMDXgKLMFVm1itSFfVDDcMQCSUb7cXsEFjP");
const OFFRAMP_OWNER = address("11111111111111111111111111111112");
const SETTLEMENT_OWNER = address("11111111111111111111111111111113");

describe("payday-protocol client builder", () => {
  it("derives the canonical mint_authority PDA matching the deployed Devnet mint authority", async () => {
    const mintAuth = await findMintAuthorityPda();
    expect(mintAuth).toBe("AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1");
  });

  it("derives a deterministic split_config PDA per owner", async () => {
    const pda1 = await findSplitConfigPda(OWNER);
    const pda2 = await findSplitConfigPda(OWNER);
    const otherPda = await findSplitConfigPda(OFFRAMP_OWNER);
    expect(pda1).toBe(pda2);
    expect(pda1).not.toBe(otherPda);
  });

  it("encodes initialize_split_config with Anchor discriminator, bps, and destination pubkeys", async () => {
    const splitConfigPda = await findSplitConfigPda(OWNER);
    const ix = buildInitializeSplitConfigInstruction({
      owner: OWNER,
      splitConfigPda,
      cashOutBps: 7_000,
      savingsBps: 2_000,
      investBps: 1_000,
      cashOutDestination: OFFRAMP_OWNER,
      savingsDestination: DEFAULT_MTBILL_MINT,
      investDestination: DEFAULT_MSPY_MINT,
    });

    expect(ix.programAddress).toBe(PAYDAY_PROTOCOL_PROGRAM_ID);
    expect(ix.accounts).toEqual([
      { address: OWNER, role: AccountRole.WRITABLE_SIGNER },
      { address: splitConfigPda, role: AccountRole.WRITABLE },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ]);

    const data = ix.data!;
    // 8-byte discriminator + 3 * u16 (6 bytes) + 3 * pubkey (96 bytes) = 110 bytes
    expect(data.byteLength).toBe(110);
    expect(Array.from(data.slice(0, 8))).toEqual([
      245, 115, 237, 9, 236, 121, 123, 192,
    ]);

    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    expect(view.getUint16(8, true)).toBe(7_000);
    expect(view.getUint16(10, true)).toBe(2_000);
    expect(view.getUint16(12, true)).toBe(1_000);

    const decoder = getAddressDecoder();
    expect(decoder.decode(data.slice(14, 46))).toBe(OFFRAMP_OWNER);
    expect(decoder.decode(data.slice(46, 78))).toBe(DEFAULT_MTBILL_MINT);
    expect(decoder.decode(data.slice(78, 110))).toBe(DEFAULT_MSPY_MINT);
  });

  it("rejects initialize_split_config when basis points do not sum to 10,000", async () => {
    const splitConfigPda = await findSplitConfigPda(OWNER);
    expect(() =>
      buildInitializeSplitConfigInstruction({
        owner: OWNER,
        splitConfigPda,
        cashOutBps: 7_000,
        savingsBps: 2_000,
        investBps: 500,
        cashOutDestination: OFFRAMP_OWNER,
        savingsDestination: DEFAULT_MTBILL_MINT,
        investDestination: DEFAULT_MSPY_MINT,
      })
    ).toThrow(/10,000/);
  });

  it("encodes execute_split with Anchor discriminator, u64 amount, and 11 account metas", async () => {
    const splitConfigPda = await findSplitConfigPda(OWNER);
    const mintAuthorityPda = await findMintAuthorityPda();
    const ix = buildExecuteSplitInstruction({
      owner: OWNER,
      splitConfigPda,
      userUsdcAccount: OWNER,
      cashOutTokenAccount: OFFRAMP_OWNER,
      settlementUsdcAccount: SETTLEMENT_OWNER,
      mtbillMint: DEFAULT_MTBILL_MINT,
      savingsTokenAccount: DEFAULT_MTBILL_MINT,
      mspyMint: DEFAULT_MSPY_MINT,
      investTokenAccount: DEFAULT_MSPY_MINT,
      mintAuthorityPda,
      amountRaw: SALARY_AMOUNT_USDC_RAW,
    });

    expect(ix.programAddress).toBe(PAYDAY_PROTOCOL_PROGRAM_ID);
    expect(ix.accounts).toHaveLength(11);
    expect(ix.accounts![10]).toEqual({
      address: TOKEN_PROGRAM_ADDRESS,
      role: AccountRole.READONLY,
    });

    const data = ix.data!;
    expect(data.byteLength).toBe(16);
    expect(Array.from(data.slice(0, 8))).toEqual([
      6, 45, 171, 40, 49, 129, 23, 89,
    ]);
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    expect(view.getBigUint64(8, true)).toBe(400_000_000n);
  });

  it("assembles an atomic split transaction with ATA creation, optional init, and execute_split", async () => {
    const firstRun = await buildAtomicSplitTransactionInstructions({
      owner: OWNER,
      amountRaw: SALARY_AMOUNT_USDC_RAW,
      splitConfigExists: false,
      offrampOwner: OFFRAMP_OWNER,
      settlementOwner: SETTLEMENT_OWNER,
    });

    // 4 destination ATAs (cashOut, settlement, savings mTBILL, invest mSPY) + init + execute = 6
    expect(firstRun.instructions).toHaveLength(6);
    expect(firstRun.instructions[0].programAddress).toBe(
      ASSOCIATED_TOKEN_PROGRAM_ADDRESS
    );
    expect(firstRun.instructions[4].programAddress).toBe(
      PAYDAY_PROTOCOL_PROGRAM_ID
    );
    expect(Array.from(firstRun.instructions[4].data!.slice(0, 8))).toEqual([
      245, 115, 237, 9, 236, 121, 123, 192,
    ]);
    expect(Array.from(firstRun.instructions[5].data!.slice(0, 8))).toEqual([
      6, 45, 171, 40, 49, 129, 23, 89,
    ]);

    const secondRun = await buildAtomicSplitTransactionInstructions({
      owner: OWNER,
      amountRaw: SALARY_AMOUNT_USDC_RAW,
      splitConfigExists: true,
      offrampOwner: OFFRAMP_OWNER,
      settlementOwner: OFFRAMP_OWNER, // deduplicates cashOut & settlement ATA creation
    });

    // 3 unique destination ATAs + execute_split (no init) = 4
    expect(secondRun.instructions).toHaveLength(4);
    expect(DEFAULT_SPLIT_BPS.cashOutBps).toBe(7_000);
  });

  it("uses distinct default off-ramp and settlement accounts that never collide with each other or the user wallet", async () => {
    const defaultRun = await buildAtomicSplitTransactionInstructions({
      owner: OWNER,
      amountRaw: SALARY_AMOUNT_USDC_RAW,
      splitConfigExists: false,
    });

    expect(defaultRun.accounts.cashOutUsdcAta).not.toBe(
      defaultRun.accounts.settlementUsdcAta
    );
    expect(defaultRun.accounts.cashOutUsdcAta).not.toBe(
      defaultRun.accounts.userUsdcAta
    );
    expect(defaultRun.accounts.settlementUsdcAta).not.toBe(
      defaultRun.accounts.userUsdcAta
    );
  });
});
