import type { Nullable } from "./types/Nullable.js";

const DIACRITIC_PATTERN = /\p{Diacritic}/gu;
const NON_DIGIT_PATTERN = /\D/g;
const EMPTY = "";
// Mirror of PHONE_RULE.MIN_DIGITS (src/domain/user) — keep in sync.
const MIN_PHONE_DIGITS = 7;

export interface CustomerSearchFields {
  readonly searchName: string;
  readonly searchPhones: readonly string[];
}

export interface CustomerContactFields {
  readonly fullName?: Nullable<string>;
  readonly phone?: Nullable<string>;
}

// Every ending of the phone digits with at least MIN_PHONE_DIGITS, longest
// first, so "+506 8888-2222" is found by "50688882222" and by "8888 2222"
// (spec KAN-89 D7).
const buildPhoneEndings = (phone: Nullable<string>): readonly string[] => {
  const digits = (phone ?? EMPTY).replace(NON_DIGIT_PATTERN, EMPTY);
  const endings: string[] = [];
  for (
    let startIndex = 0;
    digits.length - startIndex >= MIN_PHONE_DIGITS;
    startIndex += 1
  ) {
    endings.push(digits.slice(startIndex));
  }
  return endings;
};

// The fields the business's customer list searches (spec KAN-89 §3.1):
// the name in lowercase without accents, and the endings of the phone
// digits. Mirror of normalizeSearchTerm (src/utils) and toPhoneDigits
// (src/modules/business/features/customers/utils) — keep in sync.
export const buildCustomerSearchFields = ({
  fullName,
  phone,
}: CustomerContactFields): CustomerSearchFields => ({
  searchName: (fullName ?? EMPTY)
    .normalize("NFD")
    .replace(DIACRITIC_PATTERN, EMPTY)
    .trim()
    .toLowerCase(),
  searchPhones: buildPhoneEndings(phone ?? null),
});
