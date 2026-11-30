// Delete a customer without bookings (KAN-95, spec 2026-11-29-US-KAN-95).

// Mirror of DELETE_CUSTOMER_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const DELETE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  HAS_BOOKINGS: "hasBookings",
} as const);

export type DeleteCustomerErrorReason =
  (typeof DELETE_CUSTOMER_ERROR_REASON)[keyof typeof DELETE_CUSTOMER_ERROR_REASON];

export const CUSTOMER_DELETE_MESSAGE_KEY = Object.freeze({
  HAS_BOOKINGS: "business:customers.delete.hasBookingsError",
  READ_ONLY: "business:errors.readOnly",
} as const);
