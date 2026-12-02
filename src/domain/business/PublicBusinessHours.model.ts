/** Weekday keys persisted by KAN-64; their order is the business week. */
export const BUSINESS_WEEKDAYS = Object.freeze([
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const);

export type BusinessWeekday = (typeof BUSINESS_WEEKDAYS)[number];

/**
 * Public business information contract.
 * @typedef {Object} PublicBusinessTimeRange
 * @property {string} closesAt - Business-local closing time in HH:mm.
 * @property {string} opensAt - Business-local opening time in HH:mm.
 */
export interface PublicBusinessTimeRange {
  readonly closesAt: string;
  readonly opensAt: string;
}

/** Read-only projection of the existing businessHours field; omitted days are closed. */
export type PublicBusinessHours = Readonly<
  Partial<Record<BusinessWeekday, readonly PublicBusinessTimeRange[]>>
>;
