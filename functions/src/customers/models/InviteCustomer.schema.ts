import { z } from "zod";

// inviteCustomer (KAN-97): which customer of which business. Everything else
// is read from the stored records.
export const inviteCustomerPayloadSchema = z.object({
  businessId: z.string().min(1),
  customerId: z.string().min(1),
});
