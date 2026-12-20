import { describe, expect, it } from "vitest";
import { findAccountMark } from "./account-providers";

describe("findAccountMark", () => {
  it("matches exact recognized providers and aliases", () => {
    expect(findAccountMark("GCash")?.mark).toBe("gcash.svg");
    expect(findAccountMark("PayMaya")?.mark).toBe("maya.svg");
    expect(findAccountMark("UnionBank")?.mark).toBe("unionbank.svg");
    expect(findAccountMark("MariBank")?.mark).toBe("maribank.png");
  });

  it("matches provider prefixes for labeled accounts", () => {
    expect(findAccountMark("BDO Savings")?.mark).toBe("bdo.svg");
    expect(findAccountMark("BPI Payroll")?.mark).toBe("bpi.svg");
  });

  it("returns null for unrecognized custom banks/e-wallets", () => {
    expect(findAccountMark("GoTyme")).toBeNull();
    expect(findAccountMark("Landbank")).toBeNull();
  });
});
