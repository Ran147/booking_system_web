import type {
  DocumentSnapshot,
  QueryDocumentSnapshot,
} from "firebase/firestore";
import { z } from "zod";
import { CUSTOMER_STATUS } from "@/domain";
import type { CustomerDetail, CustomerListItem } from "../models";
import { timestampSchema } from "./CustomerNoteDocument.schema";

// Only the fields the list shows. A Customer created by a booking may lack
// any contact field the account did not have, so they are all optional.
const customerDocumentSchema = z.object({
  // Set by KAN-98; only whether it exists matters here.
  anonymizedAt: z.unknown().optional(),
  email: z.string().nullish(),
  fullName: z.string().nullish(),
  phone: z.string().nullish(),
  status: z.enum([CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.BLOCKED]),
  // Each block and unblock (KAN-93, KAN-94); written only by the server.
  statusHistory: z
    .array(
      z.object({
        changedAt: timestampSchema,
        note: z.string(),
        status: z.enum([CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.BLOCKED]),
      }),
    )
    .optional(),
  userId: z.string().nullish(),
});

export const mapCustomerListItem = (
  customerDocument: QueryDocumentSnapshot,
): CustomerListItem => {
  const customerData = customerDocumentSchema.parse(customerDocument.data());

  return {
    email: customerData.email ?? null,
    fullName: customerData.fullName ?? null,
    id: customerDocument.id,
    phone: customerData.phone ?? null,
    status: customerData.status,
  };
};

/**
 * The profile's customer (KAN-90): the list fields plus whether the record is
 * linked to an account (`userId`).
 */
export const mapCustomerDetail = (
  customerDocument: DocumentSnapshot,
): CustomerDetail => {
  const customerData = customerDocumentSchema.parse(customerDocument.data());

  return {
    email: customerData.email ?? null,
    fullName: customerData.fullName ?? null,
    hasAccount: Boolean(customerData.userId),
    id: customerDocument.id,
    isAnonymized: Boolean(customerData.anonymizedAt),
    phone: customerData.phone ?? null,
    status: customerData.status,
    // Each block and unblock, oldest first (KAN-94).
    statusHistory: (customerData.statusHistory ?? []).map((change) => ({
      changedAt: change.changedAt.toDate(),
      note: change.note,
      status: change.status,
    })),
  };
};
