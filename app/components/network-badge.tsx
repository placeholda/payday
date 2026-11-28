"use client";

import { useCluster } from "./cluster-context";
import { getNetworkBadge } from "../lib/network-badge";

export function NetworkBadge() {
  const { cluster } = useCluster();
  const { label, tone } = getNetworkBadge(cluster);

  return (
    <span
      data-testid="network-badge"
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${
        tone === "ok"
          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400"
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${
          tone === "ok" ? "bg-emerald-500" : "bg-amber-500"
        }`}
      />
      {label}
    </span>
  );
}
