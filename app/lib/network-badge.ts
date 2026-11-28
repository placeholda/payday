import type { ClusterMoniker } from "./solana-client";

export type NetworkBadge = {
  label: string;
  tone: "ok" | "warning";
};

const CLUSTER_NAMES: Record<ClusterMoniker, string> = {
  devnet: "Devnet",
  testnet: "Testnet",
  mainnet: "Mainnet",
  localnet: "Localnet",
};

/** Payday runs on Solana Devnet (ADR 0004); any other cluster is flagged. */
export function getNetworkBadge(cluster: ClusterMoniker): NetworkBadge {
  return {
    label: `Solana ${CLUSTER_NAMES[cluster]}`,
    tone: cluster === "devnet" ? "ok" : "warning",
  };
}
