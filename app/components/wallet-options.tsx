"use client";

import { useActiveWallet } from "../lib/wallet/use-active-wallet";

/** Wallets we point people to when no Solana extension is detected. */
const SUGGESTED_WALLETS = [
  { name: "Phantom", url: "https://phantom.app/download" },
  { name: "Solflare", url: "https://solflare.com/download" },
  { name: "Backpack", url: "https://backpack.app/download" },
];

/**
 * Both onboarding paths side by side: browser extension wallets discovered via
 * wallet-standard, and Pollar social login. Used by the onboarding view and the
 * header's connect/switch dropdown.
 */
export function WalletOptions({ onDone }: { onDone?: () => void }) {
  const {
    connectors,
    extensionStatus,
    extensionError,
    pollarEnabled,
    pollarMissingSolana,
    connectExtension,
    loginWithGoogle,
    loginWithEmail,
  } = useActiveWallet();

  const connecting = extensionStatus === "connecting";

  return (
    <div className="space-y-5">
      <section aria-labelledby="wallet-options-extension">
        <h3
          id="wallet-options-extension"
          className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted"
        >
          Solana wallet
        </h3>
        {connectors.length > 0 ? (
          <div className="space-y-1.5">
            {connectors.map((connector) => (
              <button
                key={connector.id}
                type="button"
                onClick={async () => {
                  const ok = await connectExtension(connector.id);
                  if (ok) onDone?.();
                }}
                disabled={connecting}
                className="flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border border-border-low bg-card px-3 py-2.5 text-left text-sm font-medium transition hover:bg-cream disabled:pointer-events-none disabled:opacity-50"
              >
                {connector.icon && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={connector.icon}
                    alt=""
                    className="h-6 w-6 rounded"
                  />
                )}
                <span>{connector.name}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border-low p-3 text-sm text-muted">
            <p>
              No Solana wallet detected. Install one, or open this page in your
              wallet app&apos;s browser:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGGESTED_WALLETS.map((w) => (
                <a
                  key={w.name}
                  href={w.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center rounded-lg border border-border-low bg-card px-3 text-xs font-medium text-foreground transition hover:bg-cream"
                >
                  {w.name}
                </a>
              ))}
            </div>
          </div>
        )}
        {connecting && <p className="mt-2 text-xs text-muted">Connecting...</p>}
        {extensionError != null && (
          <p className="mt-2 text-xs text-destructive">
            {extensionError instanceof Error
              ? extensionError.message
              : String(extensionError)}
          </p>
        )}
      </section>

      <div className="flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        or
        <span className="h-px flex-1 bg-border" />
      </div>

      <section aria-labelledby="wallet-options-social">
        <h3
          id="wallet-options-social"
          className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted"
        >
          No wallet? Sign in
        </h3>
        {pollarEnabled ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                loginWithGoogle();
                onDone?.();
              }}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition hover:bg-primary/90"
            >
              Continue with Google
            </button>
            <button
              type="button"
              onClick={() => {
                loginWithEmail();
                onDone?.();
              }}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border-low bg-card px-3 py-2.5 text-sm font-medium transition hover:bg-cream"
            >
              Continue with Email
            </button>
            <p className="pt-1 text-center text-[11px] text-muted">
              Creates an embedded Solana wallet &middot; Powered by Pollar
            </p>
            {pollarMissingSolana && (
              <p className="text-xs text-destructive">
                Signed in, but no Solana wallet was provisioned. Enable Solana
                for this app in the Pollar dashboard.
              </p>
            )}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-border-low p-3 text-xs text-muted">
            Social login is unavailable: set{" "}
            <code className="font-mono">
              NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY
            </code>
            .
          </p>
        )}
      </section>
    </div>
  );
}
