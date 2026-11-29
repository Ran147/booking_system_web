import type { QueryDocumentSnapshot } from "firebase/firestore";
import { z } from "zod";
import { CUSTOMER_STATUS } from "@/domain";
import type { CustomerListItem } from "../models";

// Only the fields the list shows. A Customer created by a booking may lack
// any contact field the account did not have, so they are all optional.
const customerDocumentSchema = z.object({
  email: z.string().nullish(),
  fullName: z.string().nullish(),
  phone: z.string().nullish(),
  status: z.enum([CUSTOMER_STATUS.ACTIVE, CUSTOMER_STATUS.BLOCKED]),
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
