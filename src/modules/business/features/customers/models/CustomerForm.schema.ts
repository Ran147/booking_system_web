import { z } from "zod";
import { fullNameFieldSchema, phoneFieldSchema } from "@/modules/auth";

// The same name and phone rules as every other form (AS-1); the server checks
// them again (functions/src/customers/models/CreateCustomer.schema.ts).
export const customerFormSchema = z.object({
  fullName: fullNameFieldSchema,
  phone: phoneFieldSchema,
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
