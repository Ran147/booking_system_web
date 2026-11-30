// The same number with or without its country code: one ends with the other
// (spec KAN-88 D2). Both have at least PHONE_RULE.MIN_DIGITS digits.
export const isSamePhone = (
  existingDigits: string,
  newDigits: string,
): boolean =>
  existingDigits.length > 0 &&
  (existingDigits.endsWith(newDigits) || newDigits.endsWith(existingDigits));
