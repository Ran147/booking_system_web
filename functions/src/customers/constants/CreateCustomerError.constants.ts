// Messages and reasons of createCustomer (KAN-88). The client maps the
// reason to its translated message; the message is for logs.
export const CREATE_CUSTOMER_ERROR = Object.freeze({
  BUSINESS_NOT_FOUND: "business_not_found",
  BUSINESS_READ_ONLY: "business_read_only",
  DUPLICATE_PHONE: "duplicate_phone",
  INVALID_PAYLOAD: "invalid_payload",
  PERMISSION_DENIED: "permission_denied",
  UNAUTHENTICATED: "unauthenticated",
} as const);

export const CREATE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  DUPLICATE_PHONE: "duplicatePhone",
} as const);
