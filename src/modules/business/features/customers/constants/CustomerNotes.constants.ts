import { STRING } from "@/constants";

// Internal notes of a customer (KAN-92, spec 2026-11-29-US-KAN-92 §3).

export const CUSTOMER_NOTE_FIELD = Object.freeze({
  CREATED_AT: "createdAt",
} as const);

export const CUSTOMER_NOTE_FORM = Object.freeze({
  TEXT_ROWS: 3,
} as const);

// A note is rejected by the rules only when the business turned read-only
// with the page open: whoever sees the notes may write them (§3.2).
export const CUSTOMER_NOTE_MESSAGE_KEY = Object.freeze({
  READ_ONLY: "business:errors.readOnly",
} as const);

// AS-7: the same limit as the rule in firestore.rules.
export const CUSTOMER_NOTE_RULE = Object.freeze({
  MAX_LENGTH: 1000,
} as const);

export const DEFAULT_CUSTOMER_NOTE_VALUES = Object.freeze({
  text: STRING.EMPTY,
});
