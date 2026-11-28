"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useWallet } from "./context";
import { usePollarAuth } from "./pollar";
import {
  resolveActiveWallet,
  type ActiveWallet,
  type WalletSource,
} from "./active-wallet";

/**
 * Single entry point for "who is connected" across both onboarding paths
 * (browser extension via wallet-standard, or Pollar social login). The two
 * paths are mutually exclusive: completing a new login signs the previous
 * path out, while cancelling leaves the existing session intact.
 */
export function useActiveWallet() {
  const extension = useWallet();
  const pollar = usePollarAuth();
  const preferredSourceRef = useRef<WalletSource>("extension");

  const active: ActiveWallet | null = useMemo(
    () => resolveActiveWallet(extension.wallet, pollar.solanaWallet),
    [extension.wallet, pollar.solanaWallet]
  );

  const { wallet: extensionWallet, disconnect: disconnectExtension } =
    extension;
  const { isAuthenticated: pollarAuthenticated, logout: logoutPollar } = pollar;

  // When both paths are live (either after switching wallets or on reload),
  // drop the non-preferred session to keep a single source of truth.
  useEffect(() => {
    if (!extensionWallet || !pollarAuthenticated) return;
    if (preferredSourceRef.current === "pollar") {
      void disconnectExtension();
    } else {
      logoutPollar();
    }
  }, [extensionWallet, pollarAuthenticated, disconnectExtension, logoutPollar]);

  const connectExtension = useCallback(
    async (connectorId: string) => {
      preferredSourceRef.current = "extension";
      const ok = await extension.connect(connectorId);
      if (ok && pollarAuthenticated) logoutPollar();
      return ok;
    },
    [extension, pollarAuthenticated, logoutPollar]
  );

  const loginWithGoogle = useCallback(() => {
    preferredSourceRef.current = "pollar";
    pollar.loginWithGoogle();
  }, [pollar]);

  const loginWithEmail = useCallback(() => {
    preferredSourceRef.current = "pollar";
    pollar.openLoginModal();
  }, [pollar]);

  const disconnect = useCallback(async () => {
    if (extensionWallet) await disconnectExtension();
    if (pollarAuthenticated) logoutPollar();
  }, [extensionWallet, disconnectExtension, pollarAuthenticated, logoutPollar]);

  return {
    active,
    /** Browser extensions discovered through wallet-standard. */
    connectors: extension.connectors,
    extensionStatus: extension.status,
    extensionError: extension.error,
    pollarEnabled: pollar.enabled,
    /** Signed in with Pollar but no Solana wallet was provisioned. */
    pollarMissingSolana: pollar.isAuthenticated && !pollar.solanaWallet,
    connectExtension,
    loginWithGoogle,
    loginWithEmail,
    disconnect,
  };
}
