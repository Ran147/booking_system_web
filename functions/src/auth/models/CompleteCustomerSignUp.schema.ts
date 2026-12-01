import { z } from "zod";
import { FULL_NAME_RULE } from "../../shared/constants/FullNameRule.constants.js";
import { LANGUAGE } from "../../shared/constants/Language.constants.js";
import { PASSWORD_RULE } from "../../shared/constants/PasswordRule.constants.js";
import { phoneFieldSchema } from "../../shared/models/PhoneField.schema.js";

// The same field rules as the customer sign-up form, checked again on the
// server (cloud-functions-standards §3, forms-validation-standards §6).

const passwordSchema = z
  .string()
  .min(PASSWORD_RULE.MIN_LENGTH)
  .regex(PASSWORD_RULE.PATTERN.DIGIT)
  .regex(PASSWORD_RULE.PATTERN.LOWERCASE)
  .regex(PASSWORD_RULE.PATTERN.SYMBOL)
  .regex(PASSWORD_RULE.PATTERN.UPPERCASE);

export const completeCustomerSignUpPayloadSchema = z.object({
  // The page to return to after signing in; Firebase itself rejects a domain
  // that is not authorized in the project.
  continueUrl: z.url(),
  // AS-5: stored trimmed and in lowercase.
  email: z.string().trim().toLowerCase().pipe(z.email()),
  fullName: z
    .string()
    .trim()
    .min(FULL_NAME_RULE.MIN_LENGTH)
    .max(FULL_NAME_RULE.MAX_LENGTH),
  // KAN-97: the token of a business invitation; the new account is linked
  // to that business's customer record.
  invitationToken: z.string().trim().min(1).optional(),
  language: z.enum([LANGUAGE.EN, LANGUAGE.ES]),
  password: passwordSchema,
  phone: phoneFieldSchema,
  recaptchaToken: z.string().min(1),
});
