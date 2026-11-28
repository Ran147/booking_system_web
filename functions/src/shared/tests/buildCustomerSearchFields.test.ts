import { describe, expect, it } from "vitest";
import { buildCustomerSearchFields } from "../buildCustomerSearchFields.js";

describe("buildCustomerSearchFields (KAN-89)", () => {
  it("lowercases the name and drops its accents", () => {
    expect(
      buildCustomerSearchFields({ fullName: "  José Ñúñez ", phone: null }),
    ).toEqual({ searchName: "jose nunez", searchPhones: [] });
  });

  it("keeps every ending of the phone digits with at least 7 digits", () => {
    expect(
      buildCustomerSearchFields({ fullName: "Ana", phone: "+506 8888-2222" })
        .searchPhones,
    ).toEqual([
      "50688882222",
      "0688882222",
      "688882222",
      "88882222",
      "8882222",
    ]);
  });

  it("keeps a 7-digit phone as one entry", () => {
    expect(
      buildCustomerSearchFields({ phone: "888-2222" }).searchPhones,
    ).toEqual(["8882222"]);
  });

  it("writes empty fields when the account has no name or phone", () => {
    expect(buildCustomerSearchFields({})).toEqual({
      searchName: "",
      searchPhones: [],
    });
  });
});
