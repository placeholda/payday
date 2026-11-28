import type { Address } from "@solana/kit";
import type { WalletInfo } from "@pollar/core";
import type { WalletSession } from "./types";

export type WalletSource = "extension" | "pollar";

/** The single wallet the app acts on, whichever login path produced it. */
export type ActiveWallet = {
  source: WalletSource;
  address: Address;
  /** Human-readable origin: the extension's name, or the social login method. */
  label: string;
};

export function formatWalletOrigin(wallet: ActiveWallet): string {
  return wallet.source === "pollar" ? `Pollar · ${wallet.label}` : wallet.label;
}

/**
 * Pollar provisions one wallet per chain (Stellar, Polygon, Solana). Payday
 * only talks to Solana, so pick the user's Solana embedded wallet.
 */
export function selectPollarSolanaWallet(
  wallets: readonly WalletInfo[]
): WalletInfo | null {
  return wallets.find((w) => w.chain === "SOLANA") ?? null;
}

const POLLAR_PROVIDER_LABELS: Record<string, string> = {
  google: "Google",
  github: "GitHub",
  email: "Email",
  passkey: "Passkey",
};

function pollarLabel(provider: string | null): string {
  if (!provider) return "Pollar";
  return POLLAR_PROVIDER_LABELS[provider] ?? provider;
}

/**
 * Normalises both onboarding paths into one active wallet. Connecting one path
 * signs the other out, but while both are briefly live (e.g. during session
 * restore) the browser extension wins so the result is deterministic.
 */
export function resolveActiveWallet(
  extensionSession: WalletSession | undefined,
  pollarWallet: WalletInfo | null
): ActiveWallet | null {
  if (extensionSession) {
    return {
      source: "extension",
      address: extensionSession.account.address,
      label: extensionSession.connector.name,
    };
  }
  if (pollarWallet) {
    return {
      source: "pollar",
      address: pollarWallet.address as Address,
      label: pollarLabel(pollarWallet.provider),
    };
  }
  return null;
}
