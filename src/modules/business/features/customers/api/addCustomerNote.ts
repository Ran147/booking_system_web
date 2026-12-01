import { addDoc, serverTimestamp } from "firebase/firestore";
import { customerNotesCollection } from "./customerNotesCollection";
import type { AddCustomerNotePayload } from "../models";

/**
 * Saves an internal note from the browser (spec KAN-92 D1): firestore.rules
 * checks who writes, the business status, the text and `createdAt`.
 */
export const addCustomerNote = async ({
  businessId,
  createdBy,
  customerId,
  text,
}: AddCustomerNotePayload): Promise<void> => {
  await addDoc(customerNotesCollection(businessId, customerId), {
    createdAt: serverTimestamp(),
    createdBy,
    text,
  });
};
