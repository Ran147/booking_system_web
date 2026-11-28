import { TONE, type Tone } from "@/constants";

import {
  CUSTOMER_STATUS,
  type CustomerStatus,
} from "./CustomerStatus.constants";

export const CUSTOMER_STATUS_TONE = Object.freeze({
  [CUSTOMER_STATUS.ACTIVE]: TONE.SUCCESS,
  [CUSTOMER_STATUS.BLOCKED]: TONE.DANGER,
} as const satisfies Record<CustomerStatus, Tone>);
