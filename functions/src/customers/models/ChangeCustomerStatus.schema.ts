import { z } from "zod";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { CUSTOMER_STATUS_NOTE_RULE } from "../constants/CustomerStatusNote.constants.js";

// The same rules as the block dialog, checked again on the server
// (cloud-functions-standards §3). Only `blocked` until KAN-94 (spec KAN-93 D2).
export const changeCustomerStatusPayloadSchema = z.object({
  businessId: z.string().min(1),
  customerId: z.string().min(1),
  note: z
    .string()
    .trim()
    .min(CUSTOMER_STATUS_NOTE_RULE.MIN_LENGTH)
    .max(CUSTOMER_STATUS_NOTE_RULE.MAX_LENGTH),
  status: z.literal(CUSTOMER_STATUS.BLOCKED),
});
