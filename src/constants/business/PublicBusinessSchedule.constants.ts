/** Public projection of KAN-64. Keep the range limit in sync with Schedule.constants.ts. */
export const PUBLIC_BUSINESS_SCHEDULE = Object.freeze({
  DAY_MILLISECONDS: 86_400_000,
  MAX_RANGES_PER_DAY: 2,
  REFERENCE_MONDAY: "2024-01-01",
  TIME_PATTERN: /^([01]\d|2[0-3]):([0-5]\d)$/,
  UTC_TIME_ZONE: "UTC",
});
