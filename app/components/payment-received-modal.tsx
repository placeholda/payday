"use client";

import { useEffect } from "react";
import { useCluster } from "./cluster-context";
import type { ReceivedPayment } from "../lib/salary/payment-ingestion";
import { formatUsdcAmount } from "../lib/salary/spl-token";

type PaymentReceivedModalProps = {
  payment: ReceivedPayment | null;
  onDismiss: () => void;
};

export function PaymentReceivedModal({
  payment,
  onDismiss,
}: PaymentReceivedModalProps) {
  const { getExplorerUrl } = useCluster();

  useEffect(() => {
    if (!payment) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [payment, onDismiss]);

  if (!payment) return null;

  const formattedAmount = formatUsdcAmount(payment.amountRaw);
  const cashOutRaw = (payment.amountRaw * 70n) / 100n;
  const savingsRaw = (payment.amountRaw * 20n) / 100n;
  const investRaw = payment.amountRaw - cashOutRaw - savingsRaw;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-received-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {payment.source === "onchain"
              ? "Detected live on Solana Devnet"
              : "Demo fallback trigger"}
          </span>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close payment notification"
            className="rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-cream hover:text-foreground"
          >
            Close
          </button>
        </div>

        <div className="mt-5 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Payday Incoming Transfer
          </p>
          <h2
            id="payment-received-title"
            className="text-2xl font-black tracking-tight sm:text-3xl"
          >
            Payment Received: ${formattedAmount} USDC
          </h2>
          <p className="text-sm text-muted">
            from{" "}
            <span className="font-medium text-foreground">
              {payment.senderLabel}
            </span>
            {" \u2014 "}ready to split automatically into Cash Out, Protected
            Savings, and Micro-Investing.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl border border-border-low bg-cream/50 p-3">
            <p className="text-[11px] font-medium text-muted">Cash Out (70%)</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums">
              ${formatUsdcAmount(cashOutRaw)}
            </p>
          </div>
          <div className="rounded-xl border border-border-low bg-cream/50 p-3">
            <p className="text-[11px] font-medium text-muted">Savings (20%)</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums">
              ${formatUsdcAmount(savingsRaw)}
            </p>
          </div>
          <div className="rounded-xl border border-border-low bg-cream/50 p-3">
            <p className="text-[11px] font-medium text-muted">Grow (10%)</p>
            <p className="mt-1 font-mono text-base font-bold tabular-nums">
              ${formatUsdcAmount(investRaw)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {payment.signature ? (
            <a
              href={getExplorerUrl(`/tx/${payment.signature}`)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-medium text-muted underline underline-offset-4 transition hover:text-foreground"
            >
              View on Solana Explorer
            </a>
          ) : (
            <span className="text-xs text-muted">
              {payment.source === "onchain"
                ? "Confirmed on Solana Devnet"
                : "No onchain transfer required for fallback preview"}
            </span>
          )}

          <button
            type="button"
            onClick={onDismiss}
            className="min-h-10 cursor-pointer rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Continue to Split
          </button>
        </div>
      </div>
    </div>
  );
}
