import { describe, expect, it } from "vitest";
import { resolveCatalogCurrency } from "../utils/resolveCatalogCurrency";

describe("KAN-113: configured catalog currency", () => {
  it.each([null, undefined, "", "   ", "not-a-currency", "$", "123"])(
    "shows no assumed currency for %s",
    (currency) => {
      expect(resolveCatalogCurrency(currency)).toBeNull();
    },
  );
  it.each(["USD", "CRC", "MXN", "EUR"])(
    "keeps the actual configured %s",
    (currency) => {
      expect(resolveCatalogCurrency(currency)).toBe(currency);
    },
  );
  it("normalizes a usable configured currency", () => {
    expect(resolveCatalogCurrency(" usd ")).toBe("USD");
  });
});
