import { describe, expect, it } from "vitest";
import type { WalletInfo } from "@pollar/core";
import type { Address } from "@solana/kit";
import type { WalletSession } from "./types";
import { resolveActiveWallet, selectPollarSolanaWallet } from "./active-wallet";

const stellar: WalletInfo = {
  custody: "internal",
  address: "GDSTELLARADDRESSXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  provider: "google",
  chain: "STELLAR",
};
const solana: WalletInfo = {
  custody: "internal",
  address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  provider: "google",
  chain: "SOLANA",
};

describe("selectPollarSolanaWallet", () => {
  it("picks the Solana wallet out of a multichain Pollar wallet list", () => {
    expect(selectPollarSolanaWallet([stellar, solana])).toEqual(solana);
  });

  it("returns null when the user holds no Solana wallet", () => {
    expect(selectPollarSolanaWallet([stellar])).toBeNull();
    expect(selectPollarSolanaWallet([])).toBeNull();
  });
});

const phantomSession = {
  account: {
    address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM" as Address,
    publicKey: new Uint8Array(32),
  },
  connector: { id: "Phantom", name: "Phantom" },
  disconnect: async () => {},
} satisfies WalletSession;

describe("resolveActiveWallet", () => {
  it("is null when neither path is connected", () => {
    expect(resolveActiveWallet(undefined, null)).toBeNull();
  });

  it("exposes a browser extension wallet with its wallet name", () => {
    expect(resolveActiveWallet(phantomSession, null)).toEqual({
      source: "extension",
      address: "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM",
      label: "Phantom",
    });
  });

  it("exposes a Pollar embedded wallet labelled by its login method", () => {
    expect(resolveActiveWallet(undefined, solana)).toEqual({
      source: "pollar",
      address: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
      label: "Google",
    });
    expect(
      resolveActiveWallet(undefined, { ...solana, provider: "email" })?.label
    ).toBe("Email");
  });

  it("prefers the browser extension wallet if both paths are briefly connected", () => {
    expect(resolveActiveWallet(phantomSession, solana)?.source).toBe(
      "extension"
    );
  });
});
