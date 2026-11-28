import type {
  RampAsset,
  RampFiat,
  RampField,
  RampOrder,
  RampQuote,
} from "@pollar/core";
import { DEFAULT_DEVNET_USDC_MINT } from "../salary/spl-token";

export type CashoutDestinationId = "gcash" | "maya" | "local_bank";

export type CashoutDestination = {
  id: CashoutDestinationId;
  label: string;
  subtitle: string;
  fiat: RampFiat;
  /** Exchange rate expressed in PHP cents per 1.00 USDC (e.g. 5750 = 57.50 PHP). */
  fxRatePhpCents: number;
  /** Provider fee in basis points (e.g. 50 = 0.50%). */
  feeBps: number;
  etaSeconds: number;
  requiredFields: RampField[];
};

const PH_MOBILE_PATTERN = "^(?:09\\d{9}|\\+639\\d{9})$";
const PH_BANK_ACCOUNT_PATTERN = "^\\d{10,16}$";

export const PH_CASHOUT_DESTINATIONS: readonly CashoutDestination[] = [
  {
    id: "gcash",
    label: "GCash",
    subtitle: "Instant PHP e-wallet disbursement",
    fiat: {
      kind: "fiat",
      currency: "PHP",
      rail: "QR",
      country: "PH",
    },
    fxRatePhpCents: 5750,
    feeBps: 50,
    etaSeconds: 15,
    requiredFields: [
      {
        key: "recipientName",
        label: "Recipient full name",
        type: "text",
        placeholder: "Maria Santos",
        hint: "Matches your GCash verified profile",
      },
      {
        key: "mobileNumber",
        label: "GCash mobile number",
        type: "tel",
        placeholder: "09171234567",
        hint: "11-digit PH mobile (09XXXXXXXXX or +639XXXXXXXXX)",
        pattern: PH_MOBILE_PATTERN,
      },
    ],
  },
  {
    id: "maya",
    label: "Maya",
    subtitle: "Instant PHP e-wallet transfer",
    fiat: {
      kind: "fiat",
      currency: "PHP",
      rail: "CASH",
      country: "PH",
    },
    fxRatePhpCents: 5745,
    feeBps: 50,
    etaSeconds: 20,
    requiredFields: [
      {
        key: "recipientName",
        label: "Recipient full name",
        type: "text",
        placeholder: "Maria Santos",
        hint: "Matches your Maya account name",
      },
      {
        key: "mobileNumber",
        label: "Maya mobile number",
        type: "tel",
        placeholder: "09171234567",
        hint: "11-digit PH mobile (09XXXXXXXXX or +639XXXXXXXXX)",
        pattern: PH_MOBILE_PATTERN,
      },
    ],
  },
  {
    id: "local_bank",
    label: "Local Bank (InstaPay)",
    subtitle: "Direct to BPI, BDO, UnionBank, or Metrobank",
    fiat: {
      kind: "fiat",
      currency: "PHP",
      rail: "BANK_TRANSFER",
      country: "PH",
    },
    fxRatePhpCents: 5750,
    feeBps: 75,
    etaSeconds: 60,
    requiredFields: [
      {
        key: "bankName",
        label: "Philippine bank",
        type: "select",
        options: [
          { value: "BPI", label: "Bank of the Philippine Islands (BPI)" },
          { value: "BDO", label: "BDO Unibank" },
          { value: "UnionBank", label: "UnionBank of the Philippines" },
          { value: "Metrobank", label: "Metrobank" },
        ],
      },
      {
        key: "recipientName",
        label: "Account holder name",
        type: "text",
        placeholder: "Maria Santos",
      },
      {
        key: "accountNumber",
        label: "Account number",
        type: "text",
        placeholder: "123456789012",
        hint: "10 to 16 digits",
        pattern: PH_BANK_ACCOUNT_PATTERN,
      },
    ],
  },
] as const;

export function getUsdcSolanaAsset(
  mint: string = process.env.NEXT_PUBLIC_USDC_MINT || DEFAULT_DEVNET_USDC_MINT
): RampAsset {
  return {
    kind: "asset",
    code: "USDC",
    identifier: mint,
    chain: "SOLANA",
  };
}

export function getCashoutDestination(
  id: CashoutDestinationId
): CashoutDestination {
  const found = PH_CASHOUT_DESTINATIONS.find((d) => d.id === id);
  if (!found) {
    throw new Error(`Unsupported Philippine cash-out destination: ${id}`);
  }
  return found;
}

export function getDestinationByFiatKey(key: string): CashoutDestination {
  const found = PH_CASHOUT_DESTINATIONS.find(
    (d) => `${d.fiat.currency}:${d.fiat.rail}` === key
  );
  return found ?? PH_CASHOUT_DESTINATIONS[0];
}

export function getDestinationIdFromQuote(
  quote: RampQuote
): CashoutDestinationId {
  for (const dest of PH_CASHOUT_DESTINATIONS) {
    if (quote.quoteId.includes(`:${dest.id}:`)) {
      return dest.id;
    }
  }
  const lastTo = quote.legs[quote.legs.length - 1]?.to;
  if (lastTo && lastTo.kind === "fiat") {
    const byRail = PH_CASHOUT_DESTINATIONS.find(
      (d) => d.fiat.rail === lastTo.rail
    );
    if (byRail) return byRail.id;
  }
  return "gcash";
}

export function parseMoneyToCents(raw: string): number {
  const normalized = raw.trim().replaceAll(",", "");
  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    throw new Error("Enter a valid USDC amount (e.g. 280.00).");
  }
  const [whole, frac = ""] = normalized.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0) {
    throw new Error("Cash-out amount must be a positive USDC value.");
  }
  return cents;
}

export function formatCents(cents: number): string {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  return `${negative ? "-" : ""}${whole}.${String(frac).padStart(2, "0")}`;
}

export function formatCurrencyDisplay(amount: string): string {
  const [whole, frac = "00"] = amount.split(".");
  const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${withCommas}.${frac.padEnd(2, "0").slice(0, 2)}`;
}

export type BuildPollarCashoutQuotesInput = {
  amountUsdc: string;
  walletAddress: string;
  destinationId?: CashoutDestinationId;
  usdcMint?: string;
  nowMs?: number;
};

export function buildPollarCashoutQuotes(
  input: BuildPollarCashoutQuotesInput
): RampQuote[] {
  const amountCents = parseMoneyToCents(input.amountUsdc);
  const amountIn = formatCents(amountCents);
  const nowMs = input.nowMs ?? Date.now();
  const expiresAt = new Date(nowMs + 5 * 60_000).toISOString();
  const asset = getUsdcSolanaAsset(input.usdcMint);

  const targets = input.destinationId
    ? [getCashoutDestination(input.destinationId)]
    : PH_CASHOUT_DESTINATIONS;

  return targets.map((dest) => {
    const feeCents = Math.round((amountCents * dest.feeBps) / 10_000);
    const netUsdcCents = amountCents - feeCents;
    const phpOutCents = Math.round((netUsdcCents * dest.fxRatePhpCents) / 100);
    const feeUsdc = formatCents(feeCents);
    const amountOut = formatCents(phpOutCents);
    const quoteId = `pollar_ph:${dest.id}:${amountCents}:${nowMs}`;

    return {
      quoteId,
      expiresAt,
      amountIn,
      amountOut,
      etaSeconds: dest.etaSeconds,
      legs: [
        {
          index: 0,
          kind: "PROVIDER_OFFRAMP",
          from: asset,
          to: dest.fiat,
          amountIn,
          amountOut,
          providerFees: [
            {
              beneficiary: "Pollar PH Off-Ramp",
              payer: "USER",
              settlement: "DEDUCTED",
              basis: "BPS",
              basisAmount: String(dest.feeBps),
              basisCurrency: "USDC",
              amount: feeUsdc,
              currency: "USDC",
              usdValue: feeUsdc,
            },
          ],
          fees: [],
          etaSeconds: dest.etaSeconds,
          expiresAt,
          wallet: {
            chain: "SOLANA",
            address: input.walletAddress,
            mode: "EXTERNAL",
            signs: false,
          },
          requiredFields: dest.requiredFields,
        },
      ],
    };
  });
}

export type RecipientValidationResult =
  | {
      valid: true;
      recipient: {
        recipientName: string;
        recipientAccount: string;
        bankName?: string;
      };
    }
  | {
      valid: false;
      errors: Record<string, string>;
    };

export function validateCashoutRecipient(
  destinationId: CashoutDestinationId,
  values: Record<string, string>
): RecipientValidationResult {
  const dest = getCashoutDestination(destinationId);
  const errors: Record<string, string> = {};

  for (const field of dest.requiredFields) {
    const raw = (values[field.key] ?? "").trim();
    if (!raw && !field.optional) {
      errors[field.key] = `${field.label} is required.`;
      continue;
    }
    if (field.type === "select" && field.options?.length) {
      const allowed = field.options.some((o) => o.value === raw);
      if (!allowed) {
        errors[field.key] = `Select a valid ${field.label.toLowerCase()}.`;
        continue;
      }
    }
    if (field.pattern && raw) {
      const regex = new RegExp(field.pattern);
      if (!regex.test(raw)) {
        errors[field.key] = field.hint
          ? `Invalid ${field.label.toLowerCase()} (${field.hint}).`
          : `Invalid ${field.label.toLowerCase()}.`;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  const recipientName = (values.recipientName ?? "").trim();
  const bankName = (values.bankName ?? "").trim() || undefined;
  const recipientAccount =
    destinationId === "local_bank"
      ? `${bankName} • ${(values.accountNumber ?? "").trim()}`
      : (values.mobileNumber ?? "").trim();

  return {
    valid: true,
    recipient: {
      recipientName,
      recipientAccount,
      bankName,
    },
  };
}

export type BuildSettledRampOrderInput = {
  orderId: string;
  quote: RampQuote;
  splitSignature?: string | null;
  nowIso?: string;
};

export function buildSettledRampOrder(
  input: BuildSettledRampOrderInput
): RampOrder {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const leg = input.quote.legs[0];

  return {
    id: input.orderId,
    direction: "OFFRAMP",
    state: "completed",
    createdAt: nowIso,
    updatedAt: nowIso,
    legs: [
      {
        index: 0,
        kind: "PROVIDER_OFFRAMP",
        status: "COMPLETED",
        from: leg.from,
        to: leg.to,
        amountInPlanned: leg.amountIn,
        amountOutPlanned: leg.amountOut,
        amountInActual: leg.amountIn,
        amountOutActual: leg.amountOut,
        onchainTxHash: input.splitSignature ?? null,
        signingMode: null,
        fundsLocation: null,
        failure: null,
        steps: [],
        etaSeconds: 0,
        startedAt: nowIso,
      },
    ],
    pendingAction: null,
    failure: null,
    nextPollAfter: null,
  };
}

export type CashoutReceipt = {
  orderId: string;
  referenceNumber: string;
  destinationId: CashoutDestinationId;
  destinationLabel: string;
  recipientName: string;
  recipientAccount: string;
  amountUsdc: string;
  feeUsdc: string;
  amountPhp: string;
  fxRate: string;
  settledAt: string;
  settlementMode: "pollar-live" | "pollar-sandbox";
  splitSignature?: string | null;
};

export type CashoutLedger = {
  totalUsdcCents: number;
  totalPhpCents: number;
  totalUsdc: string;
  totalPhp: string;
  receipts: CashoutReceipt[];
};

export function createEmptyCashoutLedger(): CashoutLedger {
  return {
    totalUsdcCents: 0,
    totalPhpCents: 0,
    totalUsdc: "0.00",
    totalPhp: "0.00",
    receipts: [],
  };
}

export function recordCashoutReceipt(
  ledger: CashoutLedger,
  receipt: CashoutReceipt
): CashoutLedger {
  if (
    ledger.receipts.some(
      (r) =>
        r.orderId === receipt.orderId ||
        (Boolean(receipt.splitSignature) &&
          r.splitSignature === receipt.splitSignature)
    )
  ) {
    return ledger;
  }

  const nextReceipts = [receipt, ...ledger.receipts];
  const totalUsdcCents =
    ledger.totalUsdcCents + parseMoneyToCents(receipt.amountUsdc);
  const totalPhpCents =
    ledger.totalPhpCents + parseMoneyToCents(receipt.amountPhp);

  return {
    totalUsdcCents,
    totalPhpCents,
    totalUsdc: formatCents(totalUsdcCents),
    totalPhp: formatCents(totalPhpCents),
    receipts: nextReceipts,
  };
}

export type StorageLike = Pick<Storage, "getItem" | "setItem">;

const LEDGER_STORAGE_PREFIX = "payday:cashout-ledger:v1:";

export function loadCashoutLedger(
  walletAddress: string,
  storage?: StorageLike | null
): CashoutLedger {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store || !walletAddress) return createEmptyCashoutLedger();

  try {
    const raw = store.getItem(`${LEDGER_STORAGE_PREFIX}${walletAddress}`);
    if (!raw) return createEmptyCashoutLedger();
    const parsed = JSON.parse(raw) as { receipts?: unknown };
    if (!Array.isArray(parsed.receipts)) return createEmptyCashoutLedger();

    // Recompute totals from receipts so persisted state cannot drift.
    let ledger = createEmptyCashoutLedger();
    for (let i = parsed.receipts.length - 1; i >= 0; i -= 1) {
      const item = parsed.receipts[i] as Partial<CashoutReceipt> | null;
      if (
        item &&
        typeof item.orderId === "string" &&
        typeof item.amountUsdc === "string" &&
        typeof item.amountPhp === "string"
      ) {
        ledger = recordCashoutReceipt(ledger, item as CashoutReceipt);
      }
    }
    return ledger;
  } catch {
    return createEmptyCashoutLedger();
  }
}

export function saveCashoutLedger(
  walletAddress: string,
  ledger: CashoutLedger,
  storage?: StorageLike | null
): void {
  const store =
    storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  if (!store || !walletAddress) return;
  try {
    store.setItem(
      `${LEDGER_STORAGE_PREFIX}${walletAddress}`,
      JSON.stringify({ receipts: ledger.receipts })
    );
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}
