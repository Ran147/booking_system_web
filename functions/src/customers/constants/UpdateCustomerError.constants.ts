// Messages and reasons of updateCustomer (KAN-91). The client maps the reason
// to its translated message; the message is for logs.
export const UPDATE_CUSTOMER_ERROR = Object.freeze({
  BUSINESS_NOT_FOUND: "business_not_found",
  BUSINESS_READ_ONLY: "business_read_only",
  CUSTOMER_ANONYMIZED: "customer_anonymized",
  CUSTOMER_NOT_FOUND: "customer_not_found",
  DUPLICATE_PHONE: "duplicate_phone",
  INVALID_PAYLOAD: "invalid_payload",
  UNAUTHENTICATED: "unauthenticated",
} as const);

export const UPDATE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  CUSTOMER_ANONYMIZED: "customerAnonymized",
  DUPLICATE_PHONE: "duplicatePhone",
} as const);

// Fields of the Customer document this function reads or writes.
export const UPDATE_CUSTOMER_FIELD = Object.freeze({
  ANONYMIZED_AT: "anonymizedAt",
  SEARCH_PHONES: "searchPhones",
} as const);
