import {
  AccountRole,
  address,
  getAddressEncoder,
  getProgramDerivedAddress,
  type Address,
  type Instruction,
} from "@solana/kit";
import {
  ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
  SYSTEM_PROGRAM_ADDRESS,
  TOKEN_PROGRAM_ADDRESS,
  findAssociatedTokenAddress,
  getUsdcMintAddress,
} from "../salary/spl-token";

/** Deployed Solana Devnet `payday-protocol` Anchor program address. */
export const PAYDAY_PROTOCOL_PROGRAM_ID = address(
  "D6whDvwDx7kt8CDswi3S5GLwRWUzbZC9hCE4rR7hfe5R"
);

/** Devnet mock SPL mint for Protected Dollar Savings (mTBILL, 6 decimals). */
export const DEFAULT_MTBILL_MINT = address(
  "ASUXDDsNxfAEEyL9FSiz64JAX4aztyobDcWXuP1MUEiE"
);

/** Devnet mock SPL mint for Micro-Investing (mSPY, 6 decimals). */
export const DEFAULT_MSPY_MINT = address(
  "FmjdiK8Yv9t6bW8toZhvGSpUC1FqzcV8FV4Gfqnb1XdT"
);

/** Default Devnet off-ramp recipient PDA (`["offramp_vault"]`) — distinct from user wallets and settlement. */
export const DEFAULT_OFFRAMP_OWNER = address(
  "8Zx6PsjccV7cjZDhRP5ac6JhTasEXQyygL4QSACh1Nzr"
);

/** Default Devnet mock-asset liquidity settlement PDA (`["mint_authority"]`). */
export const DEFAULT_SETTLEMENT_OWNER = address(
  "AooANF8RLfLbDz9onXP9znSeugvKi7QGbPeZ5BhQG2h1"
);

export const TOTAL_SPLIT_BPS = 10_000;

export const DEFAULT_SPLIT_BPS = {
  cashOutBps: 7_000,
  savingsBps: 2_000,
  investBps: 1_000,
} as const;

const SPLIT_CONFIG_SEED = new TextEncoder().encode("split_config");
const MINT_AUTHORITY_SEED = new TextEncoder().encode("mint_authority");

const INITIALIZE_SPLIT_CONFIG_DISCRIMINATOR = new Uint8Array([
  245, 115, 237, 9, 236, 121, 123, 192,
]);

const EXECUTE_SPLIT_DISCRIMINATOR = new Uint8Array([
  6, 45, 171, 40, 49, 129, 23, 89,
]);

const CREATE_ATA_IDEMPOTENT_DISCRIMINATOR = 1;

export type PaydayProtocolConfig = {
  programId: Address;
  usdcMint: Address;
  mtbillMint: Address;
  mspyMint: Address;
  offrampOwner: Address;
  settlementOwner: Address;
};

export function getPaydayProtocolConfig(): PaydayProtocolConfig {
  const programId = process.env.NEXT_PUBLIC_PAYDAY_PROTOCOL_PROGRAM_ID?.trim();
  const mtbillMint = process.env.NEXT_PUBLIC_MTBILL_MINT?.trim();
  const mspyMint = process.env.NEXT_PUBLIC_MSPY_MINT?.trim();
  const offrampOwner = process.env.NEXT_PUBLIC_OFFRAMP_OWNER?.trim();
  const settlementOwner = process.env.NEXT_PUBLIC_SETTLEMENT_OWNER?.trim();

  return {
    programId: programId ? address(programId) : PAYDAY_PROTOCOL_PROGRAM_ID,
    usdcMint: getUsdcMintAddress(),
    mtbillMint: mtbillMint ? address(mtbillMint) : DEFAULT_MTBILL_MINT,
    mspyMint: mspyMint ? address(mspyMint) : DEFAULT_MSPY_MINT,
    offrampOwner: offrampOwner ? address(offrampOwner) : DEFAULT_OFFRAMP_OWNER,
    settlementOwner: settlementOwner
      ? address(settlementOwner)
      : DEFAULT_SETTLEMENT_OWNER,
  };
}

export async function findSplitConfigPda(
  owner: Address,
  programId: Address = PAYDAY_PROTOCOL_PROGRAM_ID
): Promise<Address> {
  const encoder = getAddressEncoder();
  const [pda] = await getProgramDerivedAddress({
    programAddress: programId,
    seeds: [SPLIT_CONFIG_SEED, encoder.encode(owner)],
  });
  return pda;
}

export async function findMintAuthorityPda(
  programId: Address = PAYDAY_PROTOCOL_PROGRAM_ID
): Promise<Address> {
  const [pda] = await getProgramDerivedAddress({
    programAddress: programId,
    seeds: [MINT_AUTHORITY_SEED],
  });
  return pda;
}

export function buildCreateAtaIdempotentInstruction(params: {
  payer: Address;
  ata: Address;
  owner: Address;
  mint: Address;
}): Instruction {
  return {
    programAddress: ASSOCIATED_TOKEN_PROGRAM_ADDRESS,
    accounts: [
      { address: params.payer, role: AccountRole.WRITABLE_SIGNER },
      { address: params.ata, role: AccountRole.WRITABLE },
      { address: params.owner, role: AccountRole.READONLY },
      { address: params.mint, role: AccountRole.READONLY },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
      { address: TOKEN_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ],
    data: new Uint8Array([CREATE_ATA_IDEMPOTENT_DISCRIMINATOR]),
  };
}

export type BuildInitializeSplitConfigParams = {
  owner: Address;
  splitConfigPda: Address;
  cashOutBps: number;
  savingsBps: number;
  investBps: number;
  cashOutDestination: Address;
  savingsDestination: Address;
  investDestination: Address;
  programId?: Address;
};

export function buildInitializeSplitConfigInstruction(
  params: BuildInitializeSplitConfigParams
): Instruction {
  const totalBps = params.cashOutBps + params.savingsBps + params.investBps;
  if (totalBps !== TOTAL_SPLIT_BPS) {
    throw new Error(
      `Split basis points must sum to exactly 10,000 (got ${totalBps})`
    );
  }

  const encoder = getAddressEncoder();
  const data = new Uint8Array(8 + 6 + 32 * 3);
  data.set(INITIALIZE_SPLIT_CONFIG_DISCRIMINATOR, 0);

  const view = new DataView(data.buffer);
  view.setUint16(8, params.cashOutBps, true);
  view.setUint16(10, params.savingsBps, true);
  view.setUint16(12, params.investBps, true);

  data.set(encoder.encode(params.cashOutDestination), 14);
  data.set(encoder.encode(params.savingsDestination), 46);
  data.set(encoder.encode(params.investDestination), 78);

  return {
    programAddress: params.programId ?? PAYDAY_PROTOCOL_PROGRAM_ID,
    accounts: [
      { address: params.owner, role: AccountRole.WRITABLE_SIGNER },
      { address: params.splitConfigPda, role: AccountRole.WRITABLE },
      { address: SYSTEM_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ],
    data,
  };
}

export type BuildExecuteSplitParams = {
  owner: Address;
  splitConfigPda: Address;
  userUsdcAccount: Address;
  cashOutTokenAccount: Address;
  settlementUsdcAccount: Address;
  mtbillMint: Address;
  savingsTokenAccount: Address;
  mspyMint: Address;
  investTokenAccount: Address;
  mintAuthorityPda: Address;
  amountRaw: bigint;
  programId?: Address;
};

export function buildExecuteSplitInstruction(
  params: BuildExecuteSplitParams
): Instruction {
  if (params.amountRaw <= 0n) {
    throw new Error("Split amount must be greater than zero");
  }

  const data = new Uint8Array(16);
  data.set(EXECUTE_SPLIT_DISCRIMINATOR, 0);
  const view = new DataView(data.buffer);
  view.setBigUint64(8, params.amountRaw, true);

  return {
    programAddress: params.programId ?? PAYDAY_PROTOCOL_PROGRAM_ID,
    accounts: [
      { address: params.owner, role: AccountRole.WRITABLE_SIGNER },
      { address: params.splitConfigPda, role: AccountRole.READONLY },
      { address: params.userUsdcAccount, role: AccountRole.WRITABLE },
      { address: params.cashOutTokenAccount, role: AccountRole.WRITABLE },
      { address: params.settlementUsdcAccount, role: AccountRole.WRITABLE },
      { address: params.mtbillMint, role: AccountRole.WRITABLE },
      { address: params.savingsTokenAccount, role: AccountRole.WRITABLE },
      { address: params.mspyMint, role: AccountRole.WRITABLE },
      { address: params.investTokenAccount, role: AccountRole.WRITABLE },
      { address: params.mintAuthorityPda, role: AccountRole.READONLY },
      { address: TOKEN_PROGRAM_ADDRESS, role: AccountRole.READONLY },
    ],
    data,
  };
}

export type ResolvedSplitAccounts = {
  splitConfigPda: Address;
  mintAuthorityPda: Address;
  userUsdcAta: Address;
  cashOutUsdcAta: Address;
  settlementUsdcAta: Address;
  savingsMtbillAta: Address;
  investMspyAta: Address;
};

export type BuildAtomicSplitParams = {
  owner: Address;
  amountRaw: bigint;
  splitConfigExists: boolean;
  programId?: Address;
  usdcMint?: Address;
  mtbillMint?: Address;
  mspyMint?: Address;
  offrampOwner?: Address;
  settlementOwner?: Address;
  cashOutBps?: number;
  savingsBps?: number;
  investBps?: number;
};

export async function buildAtomicSplitTransactionInstructions(
  params: BuildAtomicSplitParams
): Promise<{
  instructions: readonly Instruction[];
  accounts: ResolvedSplitAccounts;
}> {
  const defaults = getPaydayProtocolConfig();
  const programId = params.programId ?? defaults.programId;
  const usdcMint = params.usdcMint ?? defaults.usdcMint;
  const mtbillMint = params.mtbillMint ?? defaults.mtbillMint;
  const mspyMint = params.mspyMint ?? defaults.mspyMint;
  const offrampOwner = params.offrampOwner ?? defaults.offrampOwner;
  const settlementOwner = params.settlementOwner ?? defaults.settlementOwner;

  const [
    splitConfigPda,
    mintAuthorityPda,
    userUsdcAta,
    cashOutUsdcAta,
    settlementUsdcAta,
    savingsMtbillAta,
    investMspyAta,
  ] = await Promise.all([
    findSplitConfigPda(params.owner, programId),
    findMintAuthorityPda(programId),
    findAssociatedTokenAddress(params.owner, usdcMint),
    findAssociatedTokenAddress(offrampOwner, usdcMint),
    findAssociatedTokenAddress(settlementOwner, usdcMint),
    findAssociatedTokenAddress(params.owner, mtbillMint),
    findAssociatedTokenAddress(params.owner, mspyMint),
  ]);

  const instructions: Instruction[] = [];
  const seenAtas = new Set<Address>();

  const ensureAta = (ata: Address, owner: Address, mint: Address) => {
    if (seenAtas.has(ata)) return;
    seenAtas.add(ata);
    instructions.push(
      buildCreateAtaIdempotentInstruction({
        payer: params.owner,
        ata,
        owner,
        mint,
      })
    );
  };

  ensureAta(cashOutUsdcAta, offrampOwner, usdcMint);
  ensureAta(settlementUsdcAta, settlementOwner, usdcMint);
  ensureAta(savingsMtbillAta, params.owner, mtbillMint);
  ensureAta(investMspyAta, params.owner, mspyMint);

  if (!params.splitConfigExists) {
    instructions.push(
      buildInitializeSplitConfigInstruction({
        owner: params.owner,
        splitConfigPda,
        cashOutBps: params.cashOutBps ?? DEFAULT_SPLIT_BPS.cashOutBps,
        savingsBps: params.savingsBps ?? DEFAULT_SPLIT_BPS.savingsBps,
        investBps: params.investBps ?? DEFAULT_SPLIT_BPS.investBps,
        cashOutDestination: cashOutUsdcAta,
        savingsDestination: savingsMtbillAta,
        investDestination: investMspyAta,
        programId,
      })
    );
  }

  instructions.push(
    buildExecuteSplitInstruction({
      owner: params.owner,
      splitConfigPda,
      userUsdcAccount: userUsdcAta,
      cashOutTokenAccount: cashOutUsdcAta,
      settlementUsdcAccount: settlementUsdcAta,
      mtbillMint,
      savingsTokenAccount: savingsMtbillAta,
      mspyMint,
      investTokenAccount: investMspyAta,
      mintAuthorityPda,
      amountRaw: params.amountRaw,
      programId,
    })
  );

  return {
    instructions,
    accounts: {
      splitConfigPda,
      mintAuthorityPda,
      userUsdcAta,
      cashOutUsdcAta,
      settlementUsdcAta,
      savingsMtbillAta,
      investMspyAta,
    },
  };
}
