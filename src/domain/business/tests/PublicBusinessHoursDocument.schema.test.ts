import { BUSINESS_STATUS, BusinessPublicProfileDocumentSchema } from "@/domain";

const PROFILE = {
  name: "Business",
  slug: "business",
  status: BUSINESS_STATUS.ACTIVE,
};
const HOURS = {
  monday: [
    { opensAt: "09:00", closesAt: "12:00" },
    { opensAt: "13:00", closesAt: "18:00" },
  ],
  sunday: [],
};

describe("public business schedule projection", () => {
  it("KAN-112: accepts KAN-64 split shifts and a configured IANA timezone", () => {
    const profile = BusinessPublicProfileDocumentSchema.parse({
      ...PROFILE,
      businessHours: HOURS,
      timeZone: "America/Costa_Rica",
    });
    expect(profile.businessHours).toEqual(HOURS);
    expect(profile.timeZone).toBe("America/Costa_Rica");
  });
  it("KAN-112: keeps old profiles compatible without manufacturing schedule data", () => {
    const profile = BusinessPublicProfileDocumentSchema.parse(PROFILE);
    expect(profile.businessHours).toBeUndefined();
    expect(profile.timeZone).toBeUndefined();
  });
  it.each([
    {},
    { monday: [{ opensAt: "24:00", closesAt: "25:00" }] },
    { monday: [{ opensAt: "18:00", closesAt: "09:00" }] },
    { monday: [{ opensAt: "09:00", closesAt: "09:00" }] },
    { monday: [{ opensAt: "9:00", closesAt: "18:00" }] },
    {
      monday: [
        { opensAt: "09:00", closesAt: "13:00" },
        { opensAt: "12:00", closesAt: "18:00" },
      ],
    },
    {
      monday: [
        { opensAt: "09:00", closesAt: "10:00" },
        { opensAt: "11:00", closesAt: "12:00" },
        { opensAt: "13:00", closesAt: "14:00" },
      ],
    },
    { monday: "invalid" },
    { unknownDay: [] },
  ])(
    "KAN-112: ignores invalid optional hours without losing identity %j",
    (businessHours) => {
      const profile = BusinessPublicProfileDocumentSchema.parse({
        ...PROFILE,
        businessHours,
      });
      expect(profile.name).toBe(PROFILE.name);
      expect(profile.businessHours).toBeNull();
    },
  );
  it.each(["", "Unknown/Zone", "+05:00", "-03:00", 123])(
    "KAN-112: rejects invalid or non-IANA zone %s without a device fallback",
    (timeZone) => {
      const profile = BusinessPublicProfileDocumentSchema.parse({
        ...PROFILE,
        timeZone,
        businessHours: HOURS,
      });
      expect(profile.timeZone).toBeNull();
      expect(profile.businessHours).toEqual(HOURS);
    },
  );
  it.each(["America/Mexico_City", "Europe/Madrid", "Asia/Tokyo", "UTC"])(
    "KAN-112: preserves explicitly configured timezone %s",
    (timeZone) => {
      expect(
        BusinessPublicProfileDocumentSchema.parse({ ...PROFILE, timeZone })
          .timeZone,
      ).toBe(timeZone);
    },
  );
  it("KAN-112: strips private business fields and extra range metadata from the projection", () => {
    const profile = BusinessPublicProfileDocumentSchema.parse({
      ...PROFILE,
      ownerUserId: "private-owner",
      planId: "private-plan",
      businessHours: {
        monday: [
          { opensAt: "09:00", closesAt: "12:00", privateNote: "hidden" },
        ],
      },
    });
    expect(profile).not.toHaveProperty("ownerUserId");
    expect(profile).not.toHaveProperty("planId");
    expect(profile.businessHours?.monday?.[0]).not.toHaveProperty(
      "privateNote",
    );
  });
});
