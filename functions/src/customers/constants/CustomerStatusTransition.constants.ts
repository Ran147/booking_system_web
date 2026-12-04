import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";

// The status a customer must have to move to each target status (glossary
// §4.5): `active → blocked` (KAN-93) and `blocked → active` (KAN-94).
export const CUSTOMER_STATUS_PREVIOUS = Object.freeze({
  [CUSTOMER_STATUS.ACTIVE]: CUSTOMER_STATUS.BLOCKED,
  [CUSTOMER_STATUS.BLOCKED]: CUSTOMER_STATUS.ACTIVE,
} as const);
