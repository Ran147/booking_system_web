// The internal reason of a status change: the same limit as an internal note
// (AS-7, spec KAN-93 D3).
export const CUSTOMER_STATUS_NOTE_RULE = Object.freeze({
  MAX_LENGTH: 1000,
  MIN_LENGTH: 1,
} as const);
