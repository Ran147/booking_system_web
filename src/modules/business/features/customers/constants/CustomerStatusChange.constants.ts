import { STRING } from "@/constants";

// Block a customer with an internal reason (KAN-93, spec 2026-11-29-US-KAN-93).

// Mirror of CHANGE_CUSTOMER_STATUS_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const CHANGE_CUSTOMER_STATUS_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  INVALID_TRANSITION: "invalidTransition",
} as const);

export type ChangeCustomerStatusErrorReason =
  (typeof CHANGE_CUSTOMER_STATUS_ERROR_REASON)[keyof typeof CHANGE_CUSTOMER_STATUS_ERROR_REASON];

export const CUSTOMER_BLOCK_DIALOG = Object.freeze({
  NOTE_ROWS: 4,
} as const);

export const CUSTOMER_BLOCK_MESSAGE_KEY = Object.freeze({
  ALREADY_BLOCKED: "business:customers.block.alreadyBlockedError",
  READ_ONLY: "business:errors.readOnly",
} as const);

// Mirror of CUSTOMER_STATUS_NOTE_RULE (functions/src/customers/constants) —
// keep in sync. The same limit as an internal note (AS-7, spec KAN-93 D3).
export const CUSTOMER_STATUS_NOTE_RULE = Object.freeze({
  MAX_LENGTH: 1000,
} as const);

export const DEFAULT_CUSTOMER_STATUS_NOTE_VALUES = Object.freeze({
  note: STRING.EMPTY,
} as const);
