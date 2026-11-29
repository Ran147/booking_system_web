import { BOOKING_STATUS } from "@/domain";

// The customer's profile (KAN-90, spec 2026-11-29-US-KAN-90 §3.1).

// Booking fields the profile queries. Booking.customerId is the id of the
// business's Customer record (KAN-148).
export const CUSTOMER_BOOKING_FIELD = Object.freeze({
  CUSTOMER_ID: "customerId",
  STARTS_AT: "startsAt",
  STATUS: "status",
} as const);

// AS-4: "last visit" is the latest completed booking.
export const CUSTOMER_LAST_VISIT_STATUS = BOOKING_STATUS.COMPLETED;

export const CUSTOMER_PROFILE_ROUTE_PARAM = Object.freeze({
  CUSTOMER_ID: "customerId",
} as const);
