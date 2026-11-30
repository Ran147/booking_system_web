import { z } from "zod";
import { FULL_NAME_RULE } from "../../shared/constants/FullNameRule.constants.js";
import { phoneFieldSchema } from "../../shared/models/PhoneField.schema.js";

// The same rules as the edit form (AS-1), checked again on the server
// (cloud-functions-standards §3). The whole record is sent, not only what
// changed. The email is stored in lowercase: the list searches it that way
// (spec KAN-91 D3).
export const updateCustomerPayloadSchema = z.object({
  businessId: z.string().min(1),
  customerId: z.string().min(1),
  email: z.string().trim().toLowerCase().email().nullable(),
  fullName: z
    .string()
    .trim()
    .min(FULL_NAME_RULE.MIN_LENGTH)
    .max(FULL_NAME_RULE.MAX_LENGTH),
  phone: phoneFieldSchema,
});
