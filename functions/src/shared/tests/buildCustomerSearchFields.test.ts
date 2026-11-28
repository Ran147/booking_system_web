import { describe, expect, it } from "vitest";
import { buildCustomerSearchFields } from "../buildCustomerSearchFields.js";

describe("buildCustomerSearchFields (KAN-89)", () => {
  it("lowercases the name and drops its accents", () => {
    expect(
      buildCustomerSearchFields({ fullName: "  José Ñúñez ", phone: null }),
    ).toEqual({ searchName: "jose nunez", searchPhone: "" });
  });

  it("keeps only the digits of the phone", () => {
    expect(
      buildCustomerSearchFields({
        fullName: "Ana",
        phone: "+506 (8888) 0000-1",
      }).searchPhone,
    ).toBe("506888800001");
  });

  it("writes empty fields when the account has no name or phone", () => {
    expect(buildCustomerSearchFields({})).toEqual({
      searchName: "",
      searchPhone: "",
    });
  });
});
