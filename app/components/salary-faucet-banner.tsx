"use client";

import { SALARY_AMOUNT_USDC } from "../lib/salary/spl-token";

type SalaryFaucetBannerProps = {
  isListening: boolean;
  isSimulating: boolean;
  error: string | null;
  onSimulateSalary: () => void;
  onTriggerFallback: () => void;
};

export function SalaryFaucetBanner({
  isListening,
  isSimulating,
  error,
  onSimulateSalary,
  onTriggerFallback,
}: SalaryFaucetBannerProps) {
  return (
    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Demo Salary Faucet
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border-low bg-card px-2.5 py-0.5 text-[11px] font-medium text-muted">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isListening ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {isListening
                ? "Listening for USDC on Devnet"
                : "Connecting Devnet listener..."}
            </span>
          </div>
          <p className="text-sm text-foreground/80">
            Send real Devnet USDC from a US client test wallet to trigger live
            onchain payment detection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSimulating}
            onClick={onSimulateSalary}
            className="min-h-10 cursor-pointer rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSimulating
              ? `Sending $${SALARY_AMOUNT_USDC} USDC...`
              : `Simulate Incoming Salary ($${SALARY_AMOUNT_USDC} USDC)`}
          </button>

          <button
            type="button"
            onClick={onTriggerFallback}
            className="min-h-10 cursor-pointer rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground/80 transition hover:bg-cream hover:text-foreground"
          >
            Already funded? Trigger modal
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-3 text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
