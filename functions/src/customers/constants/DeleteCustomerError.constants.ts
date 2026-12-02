// Messages and reasons of deleteCustomer (KAN-95). The client maps the reason
// to its translated message; the message is for logs.
export const DELETE_CUSTOMER_ERROR = Object.freeze({
  BUSINESS_NOT_FOUND: "business_not_found",
  BUSINESS_READ_ONLY: "business_read_only",
  CUSTOMER_NOT_FOUND: "customer_not_found",
  HAS_BOOKINGS: "has_bookings",
  INVALID_PAYLOAD: "invalid_payload",
  UNAUTHENTICATED: "unauthenticated",
} as const);

export const DELETE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  HAS_BOOKINGS: "hasBookings",
} as const);
