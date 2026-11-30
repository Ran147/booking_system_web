import type { QueryDocumentSnapshot } from "firebase/firestore";
import { z } from "zod";
import type { CustomerNoteItem } from "../models";

// Shared with CustomerDocument.schema (KAN-97): a Firestore Timestamp.
export const timestampSchema = z.custom<{ toDate: () => Date }>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    typeof Reflect.get(value, "toDate") === "function",
);

// Only the fields the profile shows; `createdBy` stays in the document.
const customerNoteDocumentSchema = z.object({
  createdAt: timestampSchema,
  text: z.string(),
});

export const mapCustomerNoteItem = (
  noteDocument: QueryDocumentSnapshot,
): CustomerNoteItem => {
  const noteData = customerNoteDocumentSchema.parse(noteDocument.data());

  return {
    createdAt: noteData.createdAt.toDate(),
    id: noteDocument.id,
    text: noteData.text,
  };
};
