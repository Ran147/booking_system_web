import { z } from "zod";
import { VALIDATION_MESSAGE_KEY } from "@/constants";
import { CUSTOMER_NOTE_RULE } from "../constants";

// An internal note (AC-KAN-92-03, AS-7); firestore.rules checks it again.
export const customerNoteSchema = z.object({
  text: z
    .string({ message: VALIDATION_MESSAGE_KEY.REQUIRED })
    .trim()
    .min(1, VALIDATION_MESSAGE_KEY.REQUIRED)
    .max(CUSTOMER_NOTE_RULE.MAX_LENGTH, VALIDATION_MESSAGE_KEY.TOO_LONG),
});

export type CustomerNoteValues = z.infer<typeof customerNoteSchema>;
