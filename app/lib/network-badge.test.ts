import { describe, expect, it } from "vitest";
import { getNetworkBadge } from "./network-badge";

describe("getNetworkBadge", () => {
  it("shows Solana Devnet as the expected network", () => {
    expect(getNetworkBadge("devnet")).toEqual({
      label: "Solana Devnet",
      tone: "ok",
    });
  });

  it("warns when the app is pointed at any other cluster", () => {
    expect(getNetworkBadge("mainnet")).toEqual({
      label: "Solana Mainnet",
      tone: "warning",
    });
    expect(getNetworkBadge("localnet").tone).toBe("warning");
  });
});
