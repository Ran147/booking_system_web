import { STRING } from "@/constants";
import { normalizeSearchTerm } from "@/utils";
import { CUSTOMER_SEARCH_FIELD, CUSTOMER_SEARCH_RULE } from "../constants";
import type { CustomerSearch } from "../models";

// Only the digits of a phone, so "8888-8888" and "+506 8888 8888" compare
// the same (D7). Mirror of buildCustomerSearchFields in
// functions/src/shared — keep in sync.
export const toPhoneDigits = (phone: string): string =>
  phone.replace(CUSTOMER_SEARCH_RULE.NON_DIGIT_PATTERN, STRING.EMPTY);

const isPhoneSearch = (trimmedTerm: string): boolean =>
  CUSTOMER_SEARCH_RULE.PHONE_CHARACTERS_PATTERN.test(trimmedTerm) &&
  toPhoneDigits(trimmedTerm).length >= CUSTOMER_SEARCH_RULE.MIN_PHONE_DIGITS;

/**
 * Decides which field one search box queries (AS-3, spec KAN-89 D2): an
 * email when the term has "@", a phone when it is only phone characters with
 * enough digits, otherwise a name prefix.
 */
export const resolveCustomerSearch = (searchTerm: string): CustomerSearch => {
  const trimmedTerm = searchTerm.trim();

  if (!trimmedTerm) {
    return { field: CUSTOMER_SEARCH_FIELD.NONE, value: STRING.EMPTY };
  }

  if (trimmedTerm.includes(CUSTOMER_SEARCH_RULE.EMAIL_MARKER)) {
    return {
      field: CUSTOMER_SEARCH_FIELD.EMAIL,
      value: trimmedTerm.toLowerCase(),
    };
  }

  if (isPhoneSearch(trimmedTerm)) {
    return {
      field: CUSTOMER_SEARCH_FIELD.PHONE,
      value: toPhoneDigits(trimmedTerm),
    };
  }

  return {
    field: CUSTOMER_SEARCH_FIELD.NAME,
    value: normalizeSearchTerm(trimmedTerm),
  };
};
