import type { BusinessWeekday } from "@/domain";
import type { Nullable } from "@/types";

/**
 * Public business information contract.
 * @typedef {Object} PublicOpeningHoursDay
 * @property {BusinessWeekday} day - Canonical weekday key.
 * @property {string} label - Localized weekday name.
 * @property {ReadonlyArray<string>} ranges - Localized split-shift ranges; empty means closed.
 */
export interface PublicOpeningHoursDay {
  readonly day: BusinessWeekday;
  readonly label: string;
  readonly ranges: readonly string[];
}

/**
 * Public business information contract.
 * @typedef {Object} BusinessHoursSectionProps
 * @property {ReadonlyArray<PublicOpeningHoursDay>} openingHours - Validated schedule rows, empty when configuration is unavailable.
 * @property {Nullable<string>} timeZone - Explicit configured IANA zone, never inferred.
 */
export interface BusinessHoursSectionProps {
  readonly openingHours: readonly PublicOpeningHoursDay[];
  readonly timeZone: Nullable<string>;
}
