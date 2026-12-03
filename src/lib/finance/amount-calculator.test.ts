import { describe, expect, it } from "vitest";
import { calculateAmount } from "./amount-calculator";

describe("calculateAmount", () => {
  it.each([
    ["55 + 2 × 3", 6100],
    ["24 ÷ 3 × 2 − 1", 1500],
    [".10 + .20", 30],
    ["1.005", 101],
    ["10 / 3", 333],
    ["999999999.99", 99_999_999_999],
  ])("converts %s to %i centavos", (expression, centavos) => {
    expect(calculateAmount(expression)).toBe(centavos);
  });

  it.each(["", "1+", "1 2", "2**3", "1/0", "1-2", "0.001", "1000000000"])(
    "rejects %j",
    (expression) => {
      expect(calculateAmount(expression)).toBeNull();
    },
  );
});
