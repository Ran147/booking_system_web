import { describe, expect, it } from "vitest";
import { CUSTOMER_SEARCH_FIELD } from "../constants";
import { resolveCustomerSearch } from "../utils";

describe("resolveCustomerSearch (AS-3, spec KAN-89 D2)", () => {
  it("does not search when the term is empty or only spaces", () => {
    expect(resolveCustomerSearch("   ")).toEqual({
      field: CUSTOMER_SEARCH_FIELD.NONE,
      value: "",
    });
  });

  it("searches the email, in lowercase, when the term has @", () => {
    expect(resolveCustomerSearch(" Ana@Demo.Test ")).toEqual({
      field: CUSTOMER_SEARCH_FIELD.EMAIL,
      value: "ana@demo.test",
    });
  });

  it("searches the phone digits when the term has only phone characters", () => {
    expect(resolveCustomerSearch("+506 (8888) 0000-1")).toEqual({
      field: CUSTOMER_SEARCH_FIELD.PHONE,
      value: "506888800001",
    });
  });

  it("searches a local number typed without the country code", () => {
    expect(resolveCustomerSearch("8888 2222")).toEqual({
      field: CUSTOMER_SEARCH_FIELD.PHONE,
      value: "88882222",
    });
  });

  it("searches by name when a number has fewer than 7 digits", () => {
    expect(resolveCustomerSearch("123456").field).toBe(
      CUSTOMER_SEARCH_FIELD.NAME,
    );
  });

  it("searches the name prefix without accents or case", () => {
    expect(resolveCustomerSearch("JOSÉ Pé")).toEqual({
      field: CUSTOMER_SEARCH_FIELD.NAME,
      value: "jose pe",
    });
  });

  it("searches by name when letters and digits are mixed", () => {
    expect(resolveCustomerSearch("Ana 2").field).toBe(
      CUSTOMER_SEARCH_FIELD.NAME,
    );
  });
});
