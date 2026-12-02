import { z } from "zod";
import { PHONE_RULE } from "../constants/PhoneRule.constants.js";

// The phone rule of every form, checked again on the server
// (cloud-functions-standards §3, forms-validation-standards §6). Mirror of
// phoneFieldSchema (src/modules/auth) — keep in sync.

const countDigits = (phone: string): number =>
  phone.match(PHONE_RULE.PATTERN.DIGIT)?.length ?? 0;

export const phoneFieldSchema = z
  .string()
  .trim()
  .max(PHONE_RULE.MAX_LENGTH)
  .regex(PHONE_RULE.PATTERN.ALLOWED_CHARACTERS)
  .refine(
    (phone) =>
      countDigits(phone) >= PHONE_RULE.MIN_DIGITS &&
      countDigits(phone) <= PHONE_RULE.MAX_DIGITS,
  );
