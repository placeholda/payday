import { randomBytes } from "node:crypto";
import type { RampOrder } from "@pollar/core";
import {
  PH_CASHOUT_DESTINATIONS,
  buildPollarCashoutQuotes,
  buildSettledRampOrder,
  formatCents,
  getCashoutDestination,
  validateCashoutRecipient,
  type CashoutDestinationId,
  type CashoutReceipt,
} from "../../../lib/cashout/pollar-cashout";

export type CashoutApiRequest = {
  walletAddress?: unknown;
  amountUsdc?: unknown;
  destinationId?: unknown;
  recipient?: unknown;
  splitSignature?: unknown;
};

export type CashoutApiSuccess = {
  status: 200;
  body: {
    order: RampOrder;
    receipt: CashoutReceipt;
  };
};

export type CashoutApiError = {
  status: 400;
  body: {
    error: string;
    fieldErrors?: Record<string, string>;
  };
};

export type CashoutApiResult = CashoutApiSuccess | CashoutApiError;

export type LivePollarSettlementResult = {
  orderId: string;
  referenceNumber?: string;
};

export type CashoutHandlerDeps = {
  nowMs?: number;
  liveTimeoutMs?: number;
  generateId?: () => string;
  settleLive?: (params: {
    walletAddress: string;
    amountUsdc: string;
    destinationId: CashoutDestinationId;
    recipient: Record<string, string>;
  }) => Promise<LivePollarSettlementResult | null>;
};

const VALID_DESTINATION_IDS = new Set<string>(
  PH_CASHOUT_DESTINATIONS.map((d) => d.id)
);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function defaultGenerateId(): string {
  return randomBytes(4).toString("hex");
}

async function raceWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race<T | null>([
      promise.catch(() => null),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

export async function handlePollarCashoutRequest(
  rawBody: unknown,
  deps: CashoutHandlerDeps = {}
): Promise<CashoutApiResult> {
  if (!isPlainRecord(rawBody)) {
    return {
      status: 400,
      body: { error: "Invalid JSON request body." },
    };
  }

  const walletAddress =
    typeof rawBody.walletAddress === "string"
      ? rawBody.walletAddress.trim()
      : "";
  if (!walletAddress) {
    return {
      status: 400,
      body: { error: "walletAddress is required." },
    };
  }

  const destinationIdRaw =
    typeof rawBody.destinationId === "string"
      ? rawBody.destinationId.trim()
      : "";
  if (!VALID_DESTINATION_IDS.has(destinationIdRaw)) {
    return {
      status: 400,
      body: {
        error: "destinationId must be one of: gcash, maya, or local_bank.",
      },
    };
  }
  const destinationId = destinationIdRaw as CashoutDestinationId;

  const amountUsdcRaw =
    typeof rawBody.amountUsdc === "string" ? rawBody.amountUsdc.trim() : "";

  const recipientMap: Record<string, string> = {};
  if (isPlainRecord(rawBody.recipient)) {
    for (const [k, v] of Object.entries(rawBody.recipient)) {
      if (typeof v === "string") {
        recipientMap[k] = v;
      }
    }
  }

  const recipientValidation = validateCashoutRecipient(
    destinationId,
    recipientMap
  );
  if (!recipientValidation.valid) {
    return {
      status: 400,
      body: {
        error: "Please check your recipient details.",
        fieldErrors: recipientValidation.errors,
      },
    };
  }

  const nowMs = deps.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();

  let quote;
  try {
    [quote] = buildPollarCashoutQuotes({
      amountUsdc: amountUsdcRaw,
      walletAddress,
      destinationId,
      nowMs,
    });
  } catch (err) {
    return {
      status: 400,
      body: {
        error: err instanceof Error ? err.message : "Invalid cash-out amount.",
      },
    };
  }

  const destination = getCashoutDestination(destinationId);
  const timeoutMs = deps.liveTimeoutMs ?? 1500;

  let liveSettlement: LivePollarSettlementResult | null = null;
  if (deps.settleLive) {
    liveSettlement = await raceWithTimeout(
      deps.settleLive({
        walletAddress,
        amountUsdc: quote.amountIn,
        destinationId,
        recipient: recipientMap,
      }),
      timeoutMs
    );
  }

  const suffix = (deps.generateId ?? defaultGenerateId)();
  const orderId = liveSettlement?.orderId ?? `pollar_ord_${suffix}`;
  const referenceNumber =
    liveSettlement?.referenceNumber ?? `PLR-PH-${suffix.toUpperCase()}`;
  const settlementMode = liveSettlement ? "pollar-live" : "pollar-sandbox";
  const splitSignature =
    typeof rawBody.splitSignature === "string" && rawBody.splitSignature.trim()
      ? rawBody.splitSignature.trim()
      : null;

  const order = buildSettledRampOrder({
    orderId,
    quote,
    splitSignature,
    nowIso,
  });

  const feeUsdc = quote.legs[0]?.providerFees[0]?.amount ?? "0.00";
  const receipt: CashoutReceipt = {
    orderId,
    referenceNumber,
    destinationId,
    destinationLabel: destination.label,
    recipientName: recipientValidation.recipient.recipientName,
    recipientAccount: recipientValidation.recipient.recipientAccount,
    amountUsdc: quote.amountIn,
    feeUsdc,
    amountPhp: quote.amountOut,
    fxRate: formatCents(destination.fxRatePhpCents),
    settledAt: nowIso,
    settlementMode,
    splitSignature,
  };

  return {
    status: 200,
    body: { order, receipt },
  };
}
