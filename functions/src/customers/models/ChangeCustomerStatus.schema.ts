import { z } from "zod";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { CUSTOMER_STATUS_NOTE_RULE } from "../constants/CustomerStatusNote.constants.js";

// The same rules as the block dialog, checked again on the server
// (cloud-functions-standards §3). `blocked` (KAN-93) or `active` (KAN-94).
export const changeCustomerStatusPayloadSchema = z.object({
  businessId: z.string().min(1),
  customerId: z.string().min(1),
  note: z
    .string()
    .trim()
    .min(CUSTOMER_STATUS_NOTE_RULE.MIN_LENGTH)
    .max(CUSTOMER_STATUS_NOTE_RULE.MAX_LENGTH),
  status: z.enum([CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.BLOCKED]),
});
