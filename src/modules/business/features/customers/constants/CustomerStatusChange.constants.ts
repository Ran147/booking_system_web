import { STRING } from "@/constants";
import { CUSTOMER_STATUS } from "@/domain";

// Block (KAN-93) or unblock (KAN-94) a customer with an internal note.

// Mirror of CHANGE_CUSTOMER_STATUS_ERROR_REASON
// (functions/src/customers/constants) — keep in sync.
export const CHANGE_CUSTOMER_STATUS_ERROR_REASON = Object.freeze({
  BUSINESS_READ_ONLY: "businessReadOnly",
  INVALID_TRANSITION: "invalidTransition",
} as const);

export type ChangeCustomerStatusErrorReason =
  (typeof CHANGE_CUSTOMER_STATUS_ERROR_REASON)[keyof typeof CHANGE_CUSTOMER_STATUS_ERROR_REASON];

export const CUSTOMER_STATUS_CHANGE_MESSAGE_KEY = Object.freeze({
  READ_ONLY: "business:errors.readOnly",
} as const);

// The texts of the dialog for each target status: `blocked` blocks,
// `active` unblocks (spec KAN-94 D2).
export const CUSTOMER_STATUS_CHANGE_TEXT = Object.freeze({
  [CUSTOMER_STATUS.ACTIVE]: Object.freeze({
    ACTION: "business:customers.unblock.action",
    ALREADY_DONE_ERROR: "business:customers.unblock.alreadyActiveError",
    CONFIRM_ACTION: "business:customers.unblock.confirmAction",
    DESCRIPTION: "business:customers.unblock.description",
    NOTE_LABEL: "business:customers.unblock.noteLabel",
    SUCCESS: "business:customers.unblock.success",
    TITLE: "business:customers.unblock.title",
  } as const),
  [CUSTOMER_STATUS.BLOCKED]: Object.freeze({
    ACTION: "business:customers.block.action",
    ALREADY_DONE_ERROR: "business:customers.block.alreadyBlockedError",
    CONFIRM_ACTION: "business:customers.block.confirmAction",
    DESCRIPTION: "business:customers.block.description",
    NOTE_LABEL: "business:customers.block.noteLabel",
    SUCCESS: "business:customers.block.success",
    TITLE: "business:customers.block.title",
  } as const),
} as const);

export type CustomerStatusChangeText =
  (typeof CUSTOMER_STATUS_CHANGE_TEXT)[keyof typeof CUSTOMER_STATUS_CHANGE_TEXT];

// The status each status changes to from the profile (glossary §4.5).
export const CUSTOMER_STATUS_TARGET = Object.freeze({
  [CUSTOMER_STATUS.ACTIVE]: CUSTOMER_STATUS.BLOCKED,
  [CUSTOMER_STATUS.BLOCKED]: CUSTOMER_STATUS.ACTIVE,
} as const);

export const CUSTOMER_STATUS_DIALOG = Object.freeze({
  NOTE_ROWS: 4,
} as const);

// Mirror of CUSTOMER_STATUS_NOTE_RULE (functions/src/customers/constants) —
// keep in sync. The same limit as an internal note (AS-7, spec KAN-93 D3).
export const CUSTOMER_STATUS_NOTE_RULE = Object.freeze({
  MAX_LENGTH: 1000,
} as const);

export const DEFAULT_CUSTOMER_STATUS_NOTE_VALUES = Object.freeze({
  note: STRING.EMPTY,
} as const);
