"use client";

import { useCallback, useState } from "react";
import useSWR from "swr";
import type { Address } from "@solana/kit";
import { toast } from "sonner";
import { useSolanaClient } from "../solana-client-context";
import { useWallet } from "../wallet/context";
import { useSendTransaction } from "./use-send-transaction";
import { parseTransactionError } from "../errors";
import {
  buildAtomicSplitTransactionInstructions,
  findSplitConfigPda,
  getPaydayProtocolConfig,
} from "../protocol/payday-protocol";
import { findAssociatedTokenAddress } from "../salary/spl-token";
import { computeSplitAllocation } from "../voice/split-proposal";

export type SplitExecutionReceipt = {
  signature: string;
  amountRaw: bigint;
  cashOutUsdc: string;
  savingsMtbill: string;
  investMspy: string;
  splitConfigPda: Address;
  savingsAta: Address;
  investAta: Address;
  executedAt: number;
};

export type SplitAssetBalances = {
  mtbillRaw: bigint;
  mspyRaw: bigint;
};

export function usePaydaySplit(owner?: Address) {
  const client = useSolanaClient();
  const { signer } = useWallet();
  const { send, isSending } = useSendTransaction();
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [modalReceipt, setModalReceipt] =
    useState<SplitExecutionReceipt | null>(null);
  const [latestReceipt, setLatestReceipt] =
    useState<SplitExecutionReceipt | null>(null);

  const fetchTokenAmount = useCallback(
    async (ata: Address): Promise<bigint> => {
      try {
        const { value } = await client.rpc.getTokenAccountBalance(ata).send();
        return BigInt(value.amount);
      } catch {
        return 0n;
      }
    },
    [client]
  );

  const assetBalances = useSWR<SplitAssetBalances>(
    owner ? ["payday-assets", owner] : null,
    async () => {
      if (!owner) return { mtbillRaw: 0n, mspyRaw: 0n };
      const config = getPaydayProtocolConfig();
      const [mtbillAta, mspyAta] = await Promise.all([
        findAssociatedTokenAddress(owner, config.mtbillMint),
        findAssociatedTokenAddress(owner, config.mspyMint),
      ]);
      const [mtbillRaw, mspyRaw] = await Promise.all([
        fetchTokenAmount(mtbillAta),
        fetchTokenAmount(mspyAta),
      ]);
      return { mtbillRaw, mspyRaw };
    },
    { refreshInterval: 15_000 }
  );

  const executeSplit = useCallback(
    async (amountRaw: bigint): Promise<SplitExecutionReceipt | null> => {
      if (!owner) {
        setExecutionError("Connect a wallet before confirming a split.");
        return null;
      }
      if (!signer) {
        setExecutionError(
          "Connect a Solana browser wallet (Phantom, Solflare, or Backpack) to sign the non-custodial split transaction."
        );
        return null;
      }

      setExecutionError(null);

      try {
        const config = getPaydayProtocolConfig();
        const splitConfigPda = await findSplitConfigPda(
          owner,
          config.programId
        );
        const existingConfig = await client.rpc
          .getAccountInfo(splitConfigPda, { encoding: "base64" })
          .send();

        const { instructions, accounts } =
          await buildAtomicSplitTransactionInstructions({
            owner,
            amountRaw,
            splitConfigExists: existingConfig.value !== null,
          });

        const signature = await send({ instructions });
        const allocation = computeSplitAllocation(amountRaw);
        const nextReceipt: SplitExecutionReceipt = {
          signature,
          amountRaw,
          cashOutUsdc: allocation.cashOutUsdc,
          savingsMtbill: allocation.savingsUsdc,
          investMspy: allocation.investUsdc,
          splitConfigPda: accounts.splitConfigPda,
          savingsAta: accounts.savingsMtbillAta,
          investAta: accounts.investMspyAta,
          executedAt: Date.now(),
        };

        setModalReceipt(nextReceipt);
        setLatestReceipt(nextReceipt);
        void assetBalances.mutate();
        toast.success("Atomic split confirmed on Solana Devnet!");
        return nextReceipt;
      } catch (err) {
        const message = parseTransactionError(err);
        setExecutionError(message);
        toast.error(message);
        return null;
      }
    },
    [owner, signer, client, send, assetBalances]
  );

  const dismissModalReceipt = useCallback(() => {
    setModalReceipt(null);
    setExecutionError(null);
  }, []);

  return {
    executeSplit,
    isExecuting: isSending,
    executionError,
    modalReceipt,
    latestReceipt,
    dismissModalReceipt,
    mtbillBalanceRaw: assetBalances.data?.mtbillRaw ?? null,
    mspyBalanceRaw: assetBalances.data?.mspyRaw ?? null,
    refreshAssetBalances: assetBalances.mutate,
  };
}
