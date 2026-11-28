"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTheme } from "next-themes";
import { RampWidgetTemplate, type RampStep } from "@pollar/react";
import type { RampOrder, RampQuote } from "@pollar/core";
import { toast } from "sonner";
import { useCluster } from "./cluster-context";
import { ellipsify } from "../lib/explorer";
import {
  PH_CASHOUT_DESTINATIONS,
  buildPollarCashoutQuotes,
  formatCurrencyDisplay,
  getCashoutDestination,
  getDestinationByFiatKey,
  getDestinationIdFromQuote,
  getUsdcSolanaAsset,
  type CashoutDestinationId,
  type CashoutReceipt,
} from "../lib/cashout/pollar-cashout";

type PollarCashoutModalProps = {
  open: boolean;
  walletAddress: string;
  initialAmountUsdc: string;
  splitSignature?: string | null;
  availableUsdc?: string | null;
  onSettled: (receipt: CashoutReceipt) => void;
  onClose: () => void;
};

const FLOW_STEPS = ["Amount", "Route", "Details", "Status"];

const TEST_RECIPIENT_PRESETS: Record<
  CashoutDestinationId,
  Record<string, string>
> = {
  gcash: {
    recipientName: "Maria Santos",
    mobileNumber: "09171234567",
  },
  maya: {
    recipientName: "Maria Santos",
    mobileNumber: "09189876543",
  },
  local_bank: {
    bankName: "BPI",
    recipientName: "Maria Santos",
    accountNumber: "123456789012",
  },
};

export function PollarCashoutModal(props: PollarCashoutModalProps) {
  if (!props.open) return null;
  return (
    <PollarCashoutModalContent
      key={`${props.walletAddress}:${props.initialAmountUsdc}:${props.splitSignature ?? ""}`}
      {...props}
    />
  );
}

function PollarCashoutModalContent({
  walletAddress,
  initialAmountUsdc,
  splitSignature,
  availableUsdc,
  onSettled,
  onClose,
}: PollarCashoutModalProps) {
  const { resolvedTheme } = useTheme();
  const { getExplorerUrl } = useCluster();

  const [step, setStep] = useState<RampStep>("input");
  const [destinationId, setDestinationId] =
    useState<CashoutDestinationId>("gcash");
  const [amount, setAmount] = useState(initialAmountUsdc);
  const [quotes, setQuotes] = useState<RampQuote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<RampQuote | null>(null);
  const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
  const [order, setOrder] = useState<RampOrder | null>(null);
  const [receipt, setReceipt] = useState<CashoutReceipt | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const asset = useMemo(() => getUsdcSolanaAsset(), []);
  const fiats = useMemo(() => PH_CASHOUT_DESTINATIONS.map((d) => d.fiat), []);
  const countries = useMemo(() => [{ country: "PH", fiats }], [fiats]);
  const activeDestination = useMemo(
    () => getCashoutDestination(destinationId),
    [destinationId]
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isLoading, onClose]);

  const handleFindRoute = useCallback(() => {
    setErrorMsg(null);
    try {
      const nextQuotes = buildPollarCashoutQuotes({
        amountUsdc: amount,
        walletAddress,
        destinationId,
      });
      setQuotes(nextQuotes);
      setStep("select_route");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Enter a valid USDC amount."
      );
    }
  }, [amount, walletAddress, destinationId]);

  const handleSelectQuote = useCallback((quote: RampQuote) => {
    setErrorMsg(null);
    setSelectedQuote(quote);
    const destId = getDestinationIdFromQuote(quote);
    setDestinationId(destId);
    setStep("contact");
  }, []);

  const handleFillTestRecipient = useCallback(() => {
    setFieldValues(TEST_RECIPIENT_PRESETS[destinationId]);
    setErrorMsg(null);
  }, [destinationId]);

  const handleContactContinue = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch("/api/pollar/cashout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          walletAddress,
          amountUsdc: selectedQuote?.amountIn ?? amount,
          destinationId,
          recipient: fieldValues,
          splitSignature: splitSignature ?? undefined,
        }),
      });

      const payload = (await response.json()) as {
        order?: RampOrder;
        receipt?: CashoutReceipt;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.order || !payload.receipt) {
        const detail = payload.fieldErrors
          ? Object.values(payload.fieldErrors).join(" ")
          : null;
        setErrorMsg(
          detail ||
            payload.error ||
            "Unable to settle Pollar cash-out. Please try again."
        );
        return;
      }

      setOrder(payload.order);
      setReceipt(payload.receipt);
      setStep("status");
      onSettled(payload.receipt);
      toast.success(
        `Disbursed ₱${formatCurrencyDisplay(payload.receipt.amountPhp)} PHP via ${payload.receipt.destinationLabel}`
      );
    } catch {
      setErrorMsg("Network error while settling Pollar cash-out.");
    } finally {
      setIsLoading(false);
    }
  }, [
    walletAddress,
    selectedQuote,
    amount,
    destinationId,
    fieldValues,
    splitSignature,
    onSettled,
  ]);

  const handleBack = useCallback(() => {
    setErrorMsg(null);
    if (step === "contact") {
      setStep("select_route");
    } else if (step === "select_route" || step === "error") {
      setStep("input");
    }
  }, [step]);

  const handleStepSelect = useCallback(
    (label: string) => {
      setErrorMsg(null);
      if (label === FLOW_STEPS[0]) setStep("input");
      if (label === FLOW_STEPS[1] && quotes.length > 0) setStep("select_route");
    },
    [quotes.length]
  );

  const handleNewOrder = useCallback(() => {
    setStep("input");
    setOrder(null);
    setReceipt(null);
    setSelectedQuote(null);
    setErrorMsg(null);
  }, []);

  const flowStepIndex =
    step === "input"
      ? 0
      : step === "loading_quote" || step === "select_route"
        ? 1
        : step === "contact"
          ? 2
          : step === "status"
            ? 3
            : -1;

  const pollarTheme = resolvedTheme === "light" ? "light" : "dark";
  const fields =
    selectedQuote?.legs[0]?.requiredFields ?? activeDestination.requiredFields;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pollar Local Fiat Cash-Out"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLoading) onClose();
      }}
    >
      <div className="relative max-h-[92dvh] w-full max-w-md space-y-3 overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-card/95 px-3.5 py-2 text-xs shadow-lg">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Settled via Pollar · PH Off-Ramp
          </span>
          <span className="font-mono text-[11px] text-muted">USDC → PHP</span>
        </div>

        {step === "input" && (
          <div className="rounded-xl border border-border-low bg-card/95 p-3 shadow-lg">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Philippine Local Destination
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {PH_CASHOUT_DESTINATIONS.map((dest) => {
                const active = dest.id === destinationId;
                return (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => {
                      setDestinationId(dest.id);
                      setFieldValues({});
                      setErrorMsg(null);
                    }}
                    className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      active
                        ? "border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300"
                        : "border-border-low bg-cream/40 text-foreground/80 hover:bg-cream"
                    }`}
                  >
                    <span className="block truncate">{dest.label}</span>
                    <span className="block truncate text-[10px] font-normal text-muted">
                      ~{dest.etaSeconds}s
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === "contact" && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border-low bg-card/95 px-3.5 py-2.5 text-xs shadow-lg">
            <span className="text-muted">
              Destination:{" "}
              <strong className="text-foreground">
                {activeDestination.label}
              </strong>
            </span>
            <button
              type="button"
              onClick={handleFillTestRecipient}
              className="cursor-pointer rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              Fill Maria&apos;s Test Details
            </button>
          </div>
        )}

        <RampWidgetTemplate
          theme={pollarTheme}
          accentColor="#10b981"
          network="testnet"
          step={step}
          flowSteps={FLOW_STEPS}
          flowStepIndex={flowStepIndex}
          direction="OFFRAMP"
          routesLoading={false}
          countries={countries}
          country="PH"
          fiats={fiats}
          fiat={activeDestination.fiat}
          assets={[asset]}
          asset={asset}
          amount={amount}
          sellAvailable={availableUsdc ?? undefined}
          quotes={quotes}
          rejected={[]}
          startingQuoteId={null}
          fields={fields}
          fieldValues={fieldValues}
          order={order}
          pendingOrders={[]}
          isLoading={isLoading}
          refreshing={false}
          signing={false}
          errorMsg={errorMsg}
          onDirectionChange={() => {}}
          onCountryChange={() => {}}
          onFiatChange={(fiatKey) => {
            const matched = getDestinationByFiatKey(fiatKey);
            setDestinationId(matched.id);
            setFieldValues({});
          }}
          onAssetChange={() => {}}
          onAmountChange={(value) => {
            setAmount(value);
            setErrorMsg(null);
          }}
          onFindRoute={handleFindRoute}
          onSelectQuote={handleSelectQuote}
          onFieldChange={(key, value) => {
            setFieldValues((prev) => ({ ...prev, [key]: value }));
            setErrorMsg(null);
          }}
          onContactContinue={() => {
            void handleContactContinue();
          }}
          onSign={() => {}}
          onApprove={() => {}}
          onResumeOrder={() => {}}
          onNewOrder={handleNewOrder}
          onBack={handleBack}
          onStepSelect={handleStepSelect}
          onRetry={handleFindRoute}
          onRefresh={() => {}}
          onClose={onClose}
        />

        {step === "status" && receipt && (
          <div className="space-y-3 rounded-2xl border border-emerald-500/30 bg-card p-4 text-xs shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Simulated Fiat Disbursement Receipt
              </span>
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                SETTLED
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-y-2 border-y border-border-low py-3">
              <dt className="text-muted">Reference</dt>
              <dd className="text-right font-mono font-semibold">
                {receipt.referenceNumber}
              </dd>
              <dt className="text-muted">Destination</dt>
              <dd className="text-right font-medium">
                {receipt.destinationLabel}
              </dd>
              <dt className="text-muted">Recipient</dt>
              <dd className="text-right font-medium">
                {receipt.recipientName}
              </dd>
              <dt className="text-muted">Account</dt>
              <dd className="text-right font-mono">
                {receipt.recipientAccount}
              </dd>
              <dt className="text-muted">USDC Debited</dt>
              <dd className="text-right font-mono">
                ${formatCurrencyDisplay(receipt.amountUsdc)} USDC
              </dd>
              <dt className="text-muted">Pollar Fee</dt>
              <dd className="text-right font-mono">${receipt.feeUsdc} USDC</dd>
              <dt className="text-muted">FX Rate</dt>
              <dd className="text-right font-mono">
                1 USDC = ₱{receipt.fxRate} PHP
              </dd>
              <dt className="font-semibold text-foreground">PHP Disbursed</dt>
              <dd className="text-right font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                ₱{formatCurrencyDisplay(receipt.amountPhp)} PHP
              </dd>
            </dl>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {receipt.splitSignature ? (
                <a
                  href={getExplorerUrl(`/tx/${receipt.splitSignature}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] text-muted underline underline-offset-4 hover:text-foreground"
                >
                  Split Tx: {ellipsify(receipt.splitSignature, 6)}
                </a>
              ) : (
                <span className="text-[11px] text-muted">
                  Settled via Pollar Sandbox Rails
                </span>
              )}

              <button
                type="button"
                onClick={onClose}
                className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
