import {
  formatPublicBusinessHour,
  formatPublicBusinessWeekday,
} from "../utils/formatPublicBusinessHours";

describe("public business wall-clock formatting", () => {
  afterEach(() => vi.unstubAllEnvs());
  it.each(["Asia/Tokyo", "America/Los_Angeles", "Pacific/Honolulu"])(
    "KAN-112: preserves local opening times on a device configured for %s",
    (timeZone) => {
      vi.stubEnv("TZ", timeZone);
      expect(formatPublicBusinessHour("09:30", "es-ES")).toBe("9:30");
      expect(formatPublicBusinessHour("17:00", "es-ES")).toBe("17:00");
      expect(formatPublicBusinessWeekday(0, "es-ES")).toBe("lunes");
      expect(formatPublicBusinessWeekday(6, "es-ES")).toBe("domingo");
    },
  );
  it("KAN-112: localizes times and weekday names in English", () => {
    expect(formatPublicBusinessHour("09:30", "en-US")).toMatch(/9:30.*AM/);
    expect(formatPublicBusinessHour("17:00", "en-US")).toMatch(/5:00.*PM/);
    expect(formatPublicBusinessWeekday(0, "en-US")).toBe("Monday");
  });
});
