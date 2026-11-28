"use client";

import { createContext, useContext, useCallback, type ReactNode } from "react";
import type { ClusterMoniker } from "../lib/solana-client";
import { getExplorerUrl } from "../lib/explorer";

/** Payday is pinned to Solana Devnet (ADR 0004). */
export const APP_CLUSTER: ClusterMoniker = "devnet";

type ClusterContextValue = {
  cluster: ClusterMoniker;
  getExplorerUrl: (path: string) => string;
};

const ClusterContext = createContext<ClusterContextValue | null>(null);

export function ClusterProvider({ children }: { children: ReactNode }) {
  const cluster = APP_CLUSTER;

  const explorerUrl = useCallback(
    (path: string) => getExplorerUrl(path, cluster),
    [cluster]
  );

  return (
    <ClusterContext.Provider value={{ cluster, getExplorerUrl: explorerUrl }}>
      {children}
    </ClusterContext.Provider>
  );
}

export function useCluster() {
  const ctx = useContext(ClusterContext);
  if (!ctx) throw new Error("useCluster must be used within ClusterProvider");
  return ctx;
}
