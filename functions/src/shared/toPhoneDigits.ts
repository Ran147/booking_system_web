import { STRING } from "./constants/String.constants.js";

const NON_DIGIT_PATTERN = /\D/g;

// Only the digits of a phone: the id of its lock in customerPhones (KAN-88).
export const toPhoneDigits = (phone: unknown): string =>
  typeof phone === "string"
    ? phone.replace(NON_DIGIT_PATTERN, STRING.EMPTY)
    : STRING.EMPTY;
