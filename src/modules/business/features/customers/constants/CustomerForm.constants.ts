import { STRING } from "@/constants";

// Register a customer (KAN-88, spec 2026-11-28-US-KAN-88).

export const DEFAULT_CUSTOMER_FORM_VALUES = Object.freeze({
  email: STRING.EMPTY,
  fullName: STRING.EMPTY,
  phone: STRING.EMPTY,
} as const);

// Mirror of CREATE_CUSTOMER_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const CREATE_CUSTOMER_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  DUPLICATE_PHONE: "duplicatePhone",
} as const);

export type CreateCustomerErrorReason =
  (typeof CREATE_CUSTOMER_ERROR_REASON)[keyof typeof CREATE_CUSTOMER_ERROR_REASON];

export const CUSTOMER_FORM_MESSAGE_KEY = Object.freeze({
  READ_ONLY: "business:errors.readOnly",
} as const);
