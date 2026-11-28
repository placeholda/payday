"use client";

import { useState } from "react";
import { lamports as sol } from "@solana/kit";
import { toast } from "sonner";
import { useActiveWallet } from "./lib/wallet/use-active-wallet";
import { formatWalletOrigin } from "./lib/wallet/active-wallet";
import { useBalance } from "./lib/hooks/use-balance";
import { useUsdcPaymentListener } from "./lib/hooks/use-usdc-payment-listener";
import { usePaydaySplit } from "./lib/hooks/use-payday-split";
import { usePollarCashout } from "./lib/hooks/use-pollar-cashout";
import { formatCurrencyDisplay } from "./lib/cashout/pollar-cashout";
import { ellipsify } from "./lib/explorer";
import { lamportsToSolString } from "./lib/lamports";
import { formatTokenAmount, formatUsdcAmount } from "./lib/salary/spl-token";
import { useSolanaClient } from "./lib/solana-client-context";
import { GridBackground } from "./components/grid-background";
import { ThemeToggle } from "./components/theme-toggle";
import { NetworkBadge } from "./components/network-badge";
import { WalletButton } from "./components/wallet-button";
import { WalletOptions } from "./components/wallet-options";
import { SalaryFaucetBanner } from "./components/salary-faucet-banner";
import { PaymentReceivedModal } from "./components/payment-received-modal";
import { PollarCashoutModal } from "./components/pollar-cashout-modal";
import { useCluster } from "./components/cluster-context";

export default function Home() {
  const { active } = useActiveWallet();

  return (
    <div className="relative min-h-dvh bg-background text-foreground">
      <GridBackground />

      <div className="relative z-10">
        <header className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <span className="text-base font-black tracking-tight">Payday</span>
          <div className="flex items-center gap-2 sm:gap-3">
            <NetworkBadge />
            <ThemeToggle />
            <WalletButton />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          {active ? <ConnectedPanel /> : <Onboarding />}
        </main>
      </div>
    </div>
  );
}

function Onboarding() {
  return (
    <section className="grid gap-10 pt-6 md:grid-cols-2 md:items-center md:pt-16">
      <div className="space-y-4">
        <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
          Get paid.
          <span className="block text-foreground/50">Split it smart.</span>
        </h1>
        <p className="max-w-md text-base leading-relaxed text-foreground/60">
          Payday splits every incoming USDC payment into cash out, protected
          savings and micro-investing, non-custodially on Solana. Connect your
          wallet or sign in with Google or email to start.
        </p>
      </div>

      <div className="w-full rounded-2xl border border-border-low bg-card p-5 shadow-sm sm:p-6 md:max-w-md md:justify-self-end">
        <h2 className="mb-4 text-lg font-semibold">Connect to Payday</h2>
        <WalletOptions />
      </div>
    </section>
  );
}

function ConnectedPanel() {
  const { active } = useActiveWallet();
  const { cluster, getExplorerUrl } = useCluster();
  const client = useSolanaClient();
  const address = active?.address;
  const balance = useBalance(address);
  const salary = useUsdcPaymentListener(address);
  const paydaySplit = usePaydaySplit(address);
  const cashout = usePollarCashout(address);
  const [copied, setCopied] = useState(false);

  if (!active || !address) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAirdrop = async () => {
    try {
      toast.info("Requesting airdrop...");
      const sig = await client.airdrop(address, sol(1_000_000_000n));
      toast.success("Airdrop received!", {
        description: sig ? (
          <a
            href={getExplorerUrl(`/tx/${sig}`)}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            View transaction
          </a>
        ) : undefined,
      });
      await balance.mutate();
    } catch (err) {
      console.error("Airdrop failed:", err);
      toast.error("Devnet faucet rate-limited or unavailable.", {
        description: (
          <a
            href="https://faucet.solana.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Open faucet.solana.com
          </a>
        ),
      });
    }
  };

  return (
    <section className="space-y-6 pt-6 md:pt-12">
      <div>
        <p className="text-sm text-muted">
          Connected via {formatWalletOrigin(active)}
        </p>
        <h1 className="text-3xl font-black tracking-tight sm:text-5xl">
          Welcome to Payday
        </h1>
      </div>

      <SalaryFaucetBanner
        isListening={salary.isListening}
        isSimulating={salary.isSimulating}
        error={salary.faucetError}
        onSimulateSalary={salary.simulateSalary}
        onTriggerFallback={salary.triggerFallbackPayment}
      />

      <div className="rounded-2xl border border-border-low bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-medium">Wallet</span>
          {cluster !== "mainnet" && (
            <button
              type="button"
              onClick={handleAirdrop}
              className="min-h-9 cursor-pointer rounded-lg border border-border-low px-3 py-1.5 text-xs font-medium transition hover:bg-cream"
            >
              Airdrop 1 SOL
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="mt-3 block w-full cursor-pointer break-all rounded-lg bg-cream/50 px-3 py-2 text-left font-mono text-xs transition hover:bg-cream"
          aria-label="Copy wallet address"
        >
          {address}
          <span className="ml-2 text-muted">{copied ? "Copied!" : "Copy"}</span>
        </button>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-8 gap-y-2">
          <p className="font-mono text-3xl font-bold tabular-nums tracking-tight sm:text-4xl">
            {salary.usdcBalanceRaw != null
              ? `$${formatUsdcAmount(salary.usdcBalanceRaw)}`
              : "\u2014"}
            <span className="ml-1.5 text-lg font-normal text-muted">USDC</span>
          </p>
          <p className="font-mono text-xl font-semibold tabular-nums tracking-tight text-muted">
            {balance.lamports != null
              ? lamportsToSolString(balance.lamports)
              : "\u2014"}
            <span className="ml-1 text-sm font-normal">SOL</span>
          </p>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border-low pt-4 sm:grid-cols-3">
          <div className="rounded-xl bg-cream/50 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted">
              Cash Out to Date
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
              ${formatCurrencyDisplay(cashout.ledger.totalUsdc)}
              <span className="ml-1 text-xs font-normal text-muted">USDC</span>
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
              ₱{formatCurrencyDisplay(cashout.ledger.totalPhp)} PHP · Settled
              via Pollar
            </p>
          </div>
          <div className="rounded-xl bg-cream/50 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted">
              Protected Savings (mTBILL)
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
              {paydaySplit.mtbillBalanceRaw != null
                ? formatTokenAmount(paydaySplit.mtbillBalanceRaw)
                : "\u2014"}
              <span className="ml-1 text-xs font-normal text-muted">
                mTBILL
              </span>
            </p>
          </div>
          <div className="rounded-xl bg-cream/50 px-3.5 py-2.5">
            <p className="text-[11px] font-medium text-muted">
              Micro-Investing (mSPY)
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">
              {paydaySplit.mspyBalanceRaw != null
                ? formatTokenAmount(paydaySplit.mspyBalanceRaw)
                : "\u2014"}
              <span className="ml-1 text-xs font-normal text-muted">mSPY</span>
            </p>
          </div>
        </div>
      </div>

      {paydaySplit.latestReceipt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 px-5 py-4 text-sm">
          <div>
            <p className="font-semibold text-emerald-700 dark:text-emerald-300">
              Latest Atomic Split Confirmed
            </p>
            <p className="text-xs text-muted">
              ${paydaySplit.latestReceipt.cashOutUsdc} USDC cash-out ·{" "}
              {paydaySplit.latestReceipt.savingsMtbill} mTBILL ·{" "}
              {paydaySplit.latestReceipt.investMspy} mSPY (
              {ellipsify(paydaySplit.latestReceipt.signature, 6)})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {cashout.ledger.receipts.some(
              (r) => r.splitSignature === paydaySplit.latestReceipt?.signature
            ) ? (
              <span className="rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Cashed Out via Pollar
              </span>
            ) : (
              <button
                type="button"
                onClick={() =>
                  cashout.openCashout({
                    amountUsdc: paydaySplit.latestReceipt!.cashOutUsdc,
                    splitSignature: paydaySplit.latestReceipt!.signature,
                  })
                }
                className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500"
              >
                Cash Out Living Expenses ($
                {paydaySplit.latestReceipt.cashOutUsdc})
              </button>
            )}
            <a
              href={getExplorerUrl(
                `/tx/${paydaySplit.latestReceipt.signature}`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              View on Solana Explorer
            </a>
          </div>
        </div>
      )}

      {cashout.latestReceipt && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-low bg-card px-5 py-4 text-sm">
          <div>
            <p className="font-semibold">
              Latest Fiat Disbursement ({cashout.latestReceipt.destinationLabel}
              )
            </p>
            <p className="text-xs text-muted">
              ₱{formatCurrencyDisplay(cashout.latestReceipt.amountPhp)} PHP to{" "}
              {cashout.latestReceipt.recipientName} (
              {cashout.latestReceipt.recipientAccount}) · Ref{" "}
              <span className="font-mono">
                {cashout.latestReceipt.referenceNumber}
              </span>
            </p>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
            Settled via Pollar
          </span>
        </div>
      )}

      <PaymentReceivedModal
        payment={salary.receivedPayment}
        isExecuting={paydaySplit.isExecuting}
        executionError={paydaySplit.executionError}
        receipt={paydaySplit.modalReceipt}
        onConfirmSplit={(amountRaw) => {
          void paydaySplit.executeSplit(amountRaw);
        }}
        onCashOutLivingExpenses={(splitReceipt) => {
          paydaySplit.dismissModalReceipt();
          salary.dismissPayment();
          cashout.openCashout({
            amountUsdc: splitReceipt.cashOutUsdc,
            splitSignature: splitReceipt.signature,
          });
        }}
        onDismiss={() => {
          paydaySplit.dismissModalReceipt();
          salary.dismissPayment();
        }}
      />

      <PollarCashoutModal
        open={cashout.modalDraft !== null}
        walletAddress={address}
        initialAmountUsdc={cashout.modalDraft?.amountUsdc ?? "280.00"}
        splitSignature={cashout.modalDraft?.splitSignature ?? null}
        availableUsdc={
          salary.usdcBalanceRaw != null
            ? formatUsdcAmount(salary.usdcBalanceRaw)
            : null
        }
        onSettled={cashout.recordSettledReceipt}
        onClose={cashout.closeCashout}
      />
    </section>
  );
}
