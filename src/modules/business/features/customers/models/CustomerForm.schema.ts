import { z } from "zod";
import { STRING, VALIDATION_MESSAGE_KEY } from "@/constants";
import { fullNameFieldSchema, phoneFieldSchema } from "@/modules/auth";

const isEmptyOrEmail = (email: string): boolean =>
  email === STRING.EMPTY || z.email().safeParse(email).success;

// The same name and phone rules as every other form (AS-1); the server checks
// them again (functions/src/customers/models/{Create,Update}Customer.schema.ts).
// The email is optional and only shown when editing (KAN-91); empty is saved
// as null.
export const customerFormSchema = z.object({
  email: z
    .string()
    .trim()
    .refine(isEmptyOrEmail, VALIDATION_MESSAGE_KEY.EMAIL_INVALID),
  fullName: fullNameFieldSchema,
  phone: phoneFieldSchema,
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
