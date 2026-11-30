import { z } from "zod";
import { FULL_NAME_RULE } from "../../shared/constants/FullNameRule.constants.js";
import { phoneFieldSchema } from "../../shared/models/PhoneField.schema.js";

// The same rules as the customer form (AS-1), checked again on the server
// (cloud-functions-standards §3).
export const createCustomerPayloadSchema = z.object({
  businessId: z.string().min(1),
  fullName: z
    .string()
    .trim()
    .min(FULL_NAME_RULE.MIN_LENGTH)
    .max(FULL_NAME_RULE.MAX_LENGTH),
  phone: phoneFieldSchema,
});
