// Edit a customer's basic data (KAN-91, spec 2026-11-29-US-KAN-91).

// The i18n group of the shared customer form's labels (KAN-88 / KAN-91).
export const CUSTOMER_FORM_MODE = Object.freeze({
  CREATE: "create",
  EDIT: "edit",
} as const);

export const CUSTOMER_EDIT_MESSAGE_KEY = Object.freeze({
  ANONYMIZED: "business:customers.edit.anonymizedError",
  READ_ONLY: "business:errors.readOnly",
} as const);

// Mirror of UPDATE_CUSTOMER_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const UPDATE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  CUSTOMER_ANONYMIZED: "customerAnonymized",
  DUPLICATE_PHONE: "duplicatePhone",
} as const);

export type UpdateCustomerErrorReason =
  (typeof UPDATE_CUSTOMER_ERROR_REASON)[keyof typeof UPDATE_CUSTOMER_ERROR_REASON];
