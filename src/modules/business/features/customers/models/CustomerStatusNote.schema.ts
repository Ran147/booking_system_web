import { z } from "zod";
import { VALIDATION_MESSAGE_KEY } from "@/constants";
import { CUSTOMER_STATUS_NOTE_RULE } from "../constants";

// The internal reason of a block (AC-KAN-93-03); the server checks it again
// (functions/src/customers/models/ChangeCustomerStatus.schema.ts).
export const customerStatusNoteSchema = z.object({
  note: z
    .string({ message: VALIDATION_MESSAGE_KEY.REQUIRED })
    .trim()
    .min(1, VALIDATION_MESSAGE_KEY.REQUIRED)
    .max(CUSTOMER_STATUS_NOTE_RULE.MAX_LENGTH, VALIDATION_MESSAGE_KEY.TOO_LONG),
});

export type CustomerStatusNoteValues = z.infer<typeof customerStatusNoteSchema>;
