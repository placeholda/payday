"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";
import { PollarProvider, usePollar } from "@pollar/react";
import "@pollar/react/styles.css";
import type { WalletInfo } from "@pollar/core";
import { selectPollarSolanaWallet } from "./active-wallet";

/**
 * Thin bridge over `@pollar/react` so the rest of the app never calls
 * `usePollar()` directly. When no publishable key is configured the Pollar
 * path is reported as disabled instead of crashing the whole tree.
 */
type PollarAuthValue = {
  enabled: boolean;
  isAuthenticated: boolean;
  /** The user's Solana embedded wallet, or null. */
  solanaWallet: WalletInfo | null;
  loginWithGoogle: () => void;
  /** Opens Pollar's login modal, which handles the email OTP flow. */
  openLoginModal: () => void;
  logout: () => void;
};

const noop = () => {};

const DISABLED: PollarAuthValue = {
  enabled: false,
  isAuthenticated: false,
  solanaWallet: null,
  loginWithGoogle: noop,
  openLoginModal: noop,
  logout: noop,
};

const PollarAuthContext = createContext<PollarAuthValue>(DISABLED);

const POLLAR_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY;

function PollarBridge({ children }: PropsWithChildren) {
  const { isAuthenticated, wallets, login, logout, openLoginModal } =
    usePollar();

  const value = useMemo<PollarAuthValue>(
    () => ({
      enabled: true,
      isAuthenticated,
      solanaWallet: selectPollarSolanaWallet(wallets),
      loginWithGoogle: () => login({ provider: "google" }),
      openLoginModal,
      logout,
    }),
    [isAuthenticated, wallets, login, logout, openLoginModal]
  );

  return (
    <PollarAuthContext.Provider value={value}>
      {children}
    </PollarAuthContext.Provider>
  );
}

const emptySubscribe = () => () => {};

export function PollarAuthProvider({ children }: PropsWithChildren) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!POLLAR_PUBLISHABLE_KEY || !isClient) {
    return (
      <PollarAuthContext.Provider
        value={
          POLLAR_PUBLISHABLE_KEY ? { ...DISABLED, enabled: true } : DISABLED
        }
      >
        {children}
      </PollarAuthContext.Provider>
    );
  }
  return (
    <PollarProvider client={{ apiKey: POLLAR_PUBLISHABLE_KEY }}>
      <PollarBridge>{children}</PollarBridge>
    </PollarProvider>
  );
}

export function usePollarAuth() {
  return useContext(PollarAuthContext);
}
