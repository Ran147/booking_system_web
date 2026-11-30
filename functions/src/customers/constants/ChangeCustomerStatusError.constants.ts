// Messages and reasons of changeCustomerStatus (KAN-93). The client maps the
// reason to its translated message; the message is for logs.
export const CHANGE_CUSTOMER_STATUS_ERROR = Object.freeze({
  BUSINESS_NOT_FOUND: "business_not_found",
  BUSINESS_READ_ONLY: "business_read_only",
  CUSTOMER_NOT_FOUND: "customer_not_found",
  INVALID_PAYLOAD: "invalid_payload",
  INVALID_TRANSITION: "invalid_transition",
  UNAUTHENTICATED: "unauthenticated",
} as const);

export const CHANGE_CUSTOMER_STATUS_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  INVALID_TRANSITION: "invalidTransition",
} as const);
