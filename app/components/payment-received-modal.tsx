"use client";

import { useEffect } from "react";
import { useCluster } from "./cluster-context";
import { VoiceSplitPlayer } from "./voice-split-player";
import { useVoiceSplitProposal } from "../lib/hooks/use-voice-split-proposal";
import type { SplitExecutionReceipt } from "../lib/hooks/use-payday-split";
import type { ReceivedPayment } from "../lib/salary/payment-ingestion";
import { PAYDAY_PROTOCOL_PROGRAM_ID } from "../lib/protocol/payday-protocol";
import { ellipsify } from "../lib/explorer";
import { formatUsdcAmount } from "../lib/salary/spl-token";

type PaymentReceivedModalProps = {
  payment: ReceivedPayment | null;
  isExecuting: boolean;
  executionError: string | null;
  receipt: SplitExecutionReceipt | null;
  onConfirmSplit: (amountRaw: bigint) => void;
  onCashOutLivingExpenses: (receipt: SplitExecutionReceipt) => void;
  onDismiss: () => void;
};

export function PaymentReceivedModal({
  payment,
  isExecuting,
  executionError,
  receipt,
  onConfirmSplit,
  onCashOutLivingExpenses,
  onDismiss,
}: PaymentReceivedModalProps) {
  const { getExplorerUrl } = useCluster();
  const voice = useVoiceSplitProposal(payment ? payment.amountRaw : null);

  useEffect(() => {
    if (!payment) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isExecuting) onDismiss();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [payment, isExecuting, onDismiss]);

  if (!payment || !voice.proposal) return null;

  const formattedAmount = formatUsdcAmount(payment.amountRaw);
  const { split } = voice.proposal;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-received-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isExecuting) onDismiss();
      }}
    >
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-emerald-500/30 bg-card p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {receipt
              ? "Atomic Split Confirmed on Solana Devnet"
              : payment.source === "onchain"
                ? "Detected live on Solana Devnet"
                : "Demo fallback trigger"}
          </span>

          <button
            type="button"
            onClick={onDismiss}
            disabled={isExecuting}
            aria-label="Close payment notification"
            className="rounded-lg px-2 py-1 text-xs text-muted transition hover:bg-cream hover:text-foreground disabled:opacity-50"
          >
            Close
          </button>
        </div>

        {receipt ? (
          <div className="mt-5 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Non-Custodial Onchain Settlement
              </p>
              <h2
                id="payment-received-title"
                className="text-2xl font-black tracking-tight sm:text-3xl"
              >
                Split Executed: ${formattedAmount} USDC
              </h2>
              <p className="text-sm text-muted">
                Your transaction settled atomically via{" "}
                <span className="font-mono text-xs text-foreground">
                  payday-protocol ({ellipsify(PAYDAY_PROTOCOL_PROGRAM_ID)})
                </span>{" "}
                and emitted a verified{" "}
                <span className="font-mono text-xs text-foreground">
                  SplitExecuted
                </span>{" "}
                onchain event.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Cash Out (70%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  ${receipt.cashOutUsdc}
                </p>
                <p className="text-[11px] text-muted">USDC</p>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Savings (20%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  {receipt.savingsMtbill}
                </p>
                <p className="text-[11px] text-muted">mTBILL minted</p>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Investing (10%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  {receipt.investMspy}
                </p>
                <p className="text-[11px] text-muted">mSPY minted</p>
              </div>
            </div>

            <div className="rounded-xl border border-border-low bg-cream/50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium text-muted">Transaction</span>
                <span className="font-mono text-foreground">
                  {ellipsify(receipt.signature, 8)}
                </span>
              </div>
              <a
                href={getExplorerUrl(`/tx/${receipt.signature}`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex w-full items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                View Transaction on Solana Explorer (Devnet)
              </a>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-10 cursor-pointer rounded-xl border border-border-low px-4 py-2 text-sm font-medium text-foreground transition hover:bg-cream"
              >
                Later
              </button>
              <button
                type="button"
                onClick={() => onCashOutLivingExpenses(receipt)}
                className="min-h-10 cursor-pointer rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
              >
                Cash Out Living Expenses (${receipt.cashOutUsdc})
              </button>
            </div>
          </div>
        ) : (
          <>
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
                {" \u2014 "}ready to split atomically into Instant Cash Out,
                Protected Dollar Savings (mTBILL), and Micro-Investing (mSPY).
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border-low bg-cream/50 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Instant Cash Out (70%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  ${split.cashOutUsdc}
                </p>
              </div>
              <div className="rounded-xl border border-border-low bg-cream/50 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Protected Savings (20%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  ${split.savingsUsdc}
                </p>
              </div>
              <div className="rounded-xl border border-border-low bg-cream/50 p-3">
                <p className="text-[11px] font-medium text-muted">
                  Micro-Investing (10%)
                </p>
                <p className="mt-1 font-mono text-base font-bold tabular-nums">
                  ${split.investUsdc}
                </p>
              </div>
            </div>

            <VoiceSplitPlayer
              locale={voice.locale}
              proposal={voice.proposal}
              isLoading={voice.isLoading}
              source={voice.source}
              playbackStatus={voice.playbackStatus}
              progress={voice.progress}
              playbackNotice={voice.playbackNotice}
              onLocaleChange={voice.setLocale}
              onTogglePlayPause={voice.togglePlayPause}
              onReplay={voice.replay}
            />

            {executionError && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400"
              >
                {executionError}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              {payment.signature ? (
                <a
                  href={getExplorerUrl(`/tx/${payment.signature}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-muted underline underline-offset-4 transition hover:text-foreground"
                >
                  View Deposit on Solana Explorer
                </a>
              ) : (
                <span className="text-xs text-muted">
                  {payment.source === "onchain"
                    ? "Confirmed on Solana Devnet"
                    : "Fallback preview — signs live on Solana Devnet"}
                </span>
              )}

              <button
                type="button"
                disabled={isExecuting}
                onClick={() => onConfirmSplit(payment.amountRaw)}
                className="min-h-10 cursor-pointer rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isExecuting ? "Signing & Executing..." : "Confirm Split"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
