import { z } from "zod";

export const deleteCustomerPayloadSchema = z.object({
  businessId: z.string().min(1),
  customerId: z.string().min(1),
});
