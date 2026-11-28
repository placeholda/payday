"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Address } from "@solana/kit";
import { toast } from "sonner";
import { useSolanaClient } from "../solana-client-context";
import {
  SALARY_AMOUNT_USDC,
  decodeSplTokenAccountAmount,
  findAssociatedTokenAddress,
  getUsdcMintAddress,
} from "../salary/spl-token";
import {
  DEFAULT_SALARY_SENDER,
  createInitialPaymentIngestionState,
  paymentIngestionReducer,
} from "../salary/payment-ingestion";
import type { SalaryFaucetResponse } from "../../api/faucet/salary/handler";

function decodeBase64ToBytes(encoded: string): Uint8Array {
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function useUsdcPaymentListener(owner?: Address) {
  const client = useSolanaClient();
  const [state, dispatch] = useReducer(
    paymentIngestionReducer,
    undefined,
    createInitialPaymentIngestionState
  );
  const [listeningOwner, setListeningOwner] = useState<Address | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [faucetErrorState, setFaucetErrorState] = useState<{
    owner: Address;
    message: string;
  } | null>(null);
  const ataRef = useRef<Address | null>(null);
  const initialSnapshotRef = useRef<Promise<void> | null>(null);

  const isListening = Boolean(owner && listeningOwner === owner);
  const faucetError =
    owner && faucetErrorState?.owner === owner
      ? faucetErrorState.message
      : null;

  const fetchAtaBalance = useCallback(
    async (ata: Address): Promise<bigint> => {
      try {
        const { value } = await client.rpc.getTokenAccountBalance(ata).send();
        return BigInt(value.amount);
      } catch {
        // Account does not exist yet on Devnet -> balance is 0.
        return 0n;
      }
    },
    [client]
  );

  useEffect(() => {
    dispatch({ type: "WALLET_CHANGED" });
    ataRef.current = null;
    initialSnapshotRef.current = null;

    if (!owner) {
      return;
    }

    let cancelled = false;
    const abortController = new AbortController();

    const loadInitialSnapshot = async (): Promise<Address | null> => {
      const mint = getUsdcMintAddress();
      const ata = await findAssociatedTokenAddress(owner, mint);
      if (cancelled) return null;
      ataRef.current = ata;

      const initialBalance = await fetchAtaBalance(ata);
      if (cancelled) return null;
      dispatch({
        type: "ONCHAIN_BALANCE_OBSERVED",
        balanceRaw: initialBalance,
      });
      return ata;
    };

    const snapshotPromise = loadInitialSnapshot();
    initialSnapshotRef.current = snapshotPromise.then(() => undefined);

    const startListening = async () => {
      const ata = await snapshotPromise;
      if (!ata || cancelled) return;

      try {
        const notifications = await client.rpcSubscriptions
          .accountNotifications(ata, {
            commitment: "confirmed",
            encoding: "base64",
          })
          .subscribe({ abortSignal: abortController.signal });

        if (!cancelled) setListeningOwner(owner);

        for await (const notification of notifications) {
          if (cancelled) break;
          const rawData = notification.value.data;
          const base64 = Array.isArray(rawData) ? rawData[0] : null;
          if (typeof base64 !== "string") continue;

          const amount = decodeSplTokenAccountAmount(
            decodeBase64ToBytes(base64)
          );
          if (amount !== null) {
            dispatch({ type: "ONCHAIN_BALANCE_OBSERVED", balanceRaw: amount });
          }
        }
      } catch {
        if (!cancelled) setListeningOwner(null);
      }
    };

    void startListening();

    // Gentle polling fallback in case the public Devnet WebSocket drops.
    const pollInterval = setInterval(async () => {
      if (cancelled || !ataRef.current) return;
      const balanceRaw = await fetchAtaBalance(ataRef.current);
      if (!cancelled) {
        dispatch({ type: "ONCHAIN_BALANCE_OBSERVED", balanceRaw });
      }
    }, 10_000);

    return () => {
      cancelled = true;
      abortController.abort();
      clearInterval(pollInterval);
      setListeningOwner(null);
    };
  }, [owner, client, fetchAtaBalance]);

  const simulateSalary = useCallback(async () => {
    if (!owner || isSimulating) return;

    setIsSimulating(true);
    setFaucetErrorState(null);

    try {
      // Ensure baseline snapshot is recorded before dispatching so the first
      // transfer is never absorbed as the initial balance.
      if (initialSnapshotRef.current) {
        await initialSnapshotRef.current;
      }

      toast.info(
        `Dispatching $${SALARY_AMOUNT_USDC} Devnet USDC from ${DEFAULT_SALARY_SENDER}...`
      );
      const response = await fetch("/api/faucet/salary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient: owner }),
      });

      const body = (await response.json()) as
        SalaryFaucetResponse | { error?: string };

      if (!response.ok || !("signature" in body)) {
        const message =
          "error" in body && body.error
            ? body.error
            : "Unable to dispatch Devnet USDC transfer.";
        setFaucetErrorState({ owner, message });
        toast.error(message);
        return;
      }

      dispatch({ type: "FAUCET_DISPATCHED", signature: body.signature });

      // Refresh balance immediately in case the ATA was just created before
      // the WebSocket delivered the account notification.
      if (ataRef.current) {
        const latest = await fetchAtaBalance(ataRef.current);
        dispatch({ type: "ONCHAIN_BALANCE_OBSERVED", balanceRaw: latest });
      }
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Network error while requesting simulated salary.";
      setFaucetErrorState({ owner, message });
      toast.error(message);
    } finally {
      setIsSimulating(false);
    }
  }, [owner, isSimulating, fetchAtaBalance]);

  const triggerFallbackPayment = useCallback(() => {
    setFaucetErrorState(null);
    dispatch({ type: "TRIGGER_FALLBACK_PAYMENT" });
  }, []);

  const dismissPayment = useCallback(() => {
    dispatch({ type: "DISMISS_PAYMENT" });
  }, []);

  return {
    usdcBalanceRaw: state.latestBalanceRaw,
    receivedPayment: state.receivedPayment,
    isListening,
    isSimulating,
    faucetError,
    simulateSalary,
    triggerFallbackPayment,
    dismissPayment,
  };
}
