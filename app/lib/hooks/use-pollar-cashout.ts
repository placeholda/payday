"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { Address } from "@solana/kit";
import {
  createEmptyCashoutLedger,
  loadCashoutLedger,
  recordCashoutReceipt,
  saveCashoutLedger,
  type CashoutLedger,
  type CashoutReceipt,
} from "../cashout/pollar-cashout";

export type CashoutModalDraft = {
  amountUsdc: string;
  splitSignature?: string | null;
};

const EMPTY_LEDGER: CashoutLedger = createEmptyCashoutLedger();
const listeners = new Set<() => void>();

let cachedWallet: string | null = null;
let cachedVersion = -1;
let cachedLedger: CashoutLedger = EMPTY_LEDGER;
let storeVersion = 0;

function subscribeLedger(listener: () => void) {
  listeners.add(listener);
  const onStorage = () => {
    storeVersion += 1;
    listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function emitLedgerChange() {
  storeVersion += 1;
  for (const listener of listeners) {
    listener();
  }
}

function getLedgerSnapshot(walletAddress?: Address): CashoutLedger {
  if (!walletAddress) return EMPTY_LEDGER;
  if (cachedWallet === walletAddress && cachedVersion === storeVersion) {
    return cachedLedger;
  }
  cachedWallet = walletAddress;
  cachedVersion = storeVersion;
  cachedLedger = loadCashoutLedger(walletAddress);
  return cachedLedger;
}

export function usePollarCashout(walletAddress?: Address) {
  const ledger = useSyncExternalStore(
    subscribeLedger,
    () => getLedgerSnapshot(walletAddress),
    () => EMPTY_LEDGER
  );
  const [modalDraft, setModalDraft] = useState<CashoutModalDraft | null>(null);

  const openCashout = useCallback((draft: CashoutModalDraft) => {
    setModalDraft(draft);
  }, []);

  const closeCashout = useCallback(() => {
    setModalDraft(null);
  }, []);

  const recordSettledReceipt = useCallback(
    (receipt: CashoutReceipt) => {
      if (!walletAddress) return;
      const current = loadCashoutLedger(walletAddress);
      const next = recordCashoutReceipt(current, receipt);
      saveCashoutLedger(walletAddress, next);
      emitLedgerChange();
    },
    [walletAddress]
  );

  return {
    ledger,
    latestReceipt: ledger.receipts[0] ?? null,
    modalDraft,
    openCashout,
    closeCashout,
    recordSettledReceipt,
  };
}
