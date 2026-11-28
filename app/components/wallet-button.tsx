"use client";

import { useState, useRef, useEffect } from "react";
import { useActiveWallet } from "../lib/wallet/use-active-wallet";
import { formatWalletOrigin } from "../lib/wallet/active-wallet";
import { useBalance } from "../lib/hooks/use-balance";
import { lamportsToSolString } from "../lib/lamports";
import { ellipsify } from "../lib/explorer";
import { useCluster } from "./cluster-context";
import { WalletOptions } from "./wallet-options";

export function WalletButton() {
  const { active, disconnect } = useActiveWallet();
  const { getExplorerUrl } = useCluster();
  const [isOpen, setIsOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [copied, setCopied] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const address = active?.address;
  const balance = useBalance(address);

  const close = () => {
    setIsOpen(false);
    setSwitching(false);
  };

  useEffect(() => {
    function handleClickOutside(e: PointerEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () =>
      document.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const handleCopy = async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const panelClass =
    "absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-border-low bg-card p-4 shadow-lg";

  if (!active) {
    return (
      <div className="relative" ref={ref}>
        <button
          type="button"
          onClick={() => (isOpen ? close() : setIsOpen(true))}
          className="min-h-9 cursor-pointer rounded-lg bg-primary px-4 py-2 text-xs font-medium text-primary-foreground shadow-xs transition hover:bg-primary/90"
        >
          Connect
        </button>
        {isOpen && (
          <div className={panelClass}>
            <WalletOptions onDone={close} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => (isOpen ? close() : setIsOpen(true))}
        aria-label={`Connected wallet ${active.address}`}
        className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-border-low bg-card px-3 py-2 text-xs font-medium transition hover:bg-cream"
      >
        <span className="h-2 w-2 rounded-full bg-green-500" />
        <span className="font-mono" data-testid="active-address">
          {ellipsify(active.address, 4)}
        </span>
        <span className="hidden text-muted sm:inline">
          &middot; {active.label}
        </span>
      </button>

      {isOpen && (
        <div className={panelClass}>
          {switching ? (
            <>
              <button
                type="button"
                onClick={() => setSwitching(false)}
                className="mb-3 cursor-pointer text-xs text-muted hover:text-foreground"
              >
                &larr; Back
              </button>
              <WalletOptions onDone={close} />
            </>
          ) : (
            <>
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <div>
                  <p className="text-xs text-muted">Balance</p>
                  <p className="text-lg font-bold tabular-nums">
                    {balance.lamports != null
                      ? lamportsToSolString(balance.lamports)
                      : "\u2014"}{" "}
                    <span className="text-sm font-normal text-muted">SOL</span>
                  </p>
                </div>
                <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] text-muted">
                  {formatWalletOrigin(active)}
                </span>
              </div>

              <div className="mb-3 rounded-lg border border-border-low bg-cream/50 px-3 py-2">
                <p className="break-all font-mono text-xs">{active.address}</p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="min-h-9 flex-1 cursor-pointer rounded-lg border border-border-low bg-card px-3 py-2 text-xs font-medium transition hover:bg-cream"
                >
                  {copied ? "Copied!" : "Copy address"}
                </button>
                <a
                  href={getExplorerUrl(`/address/${active.address}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-9 flex-1 rounded-lg border border-border-low bg-card px-3 py-2 text-center text-xs font-medium transition hover:bg-cream"
                >
                  Explorer
                </a>
              </div>

              <button
                type="button"
                onClick={() => setSwitching(true)}
                className="mt-2 min-h-9 w-full cursor-pointer rounded-lg border border-border-low bg-card px-3 py-2 text-xs font-medium transition hover:bg-cream"
              >
                Switch wallet
              </button>
              <button
                type="button"
                onClick={async () => {
                  close();
                  await disconnect();
                }}
                className="mt-2 min-h-9 w-full cursor-pointer rounded-lg border border-border-low bg-card px-3 py-2 text-xs font-medium text-destructive transition hover:bg-destructive/10"
              >
                Disconnect
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
