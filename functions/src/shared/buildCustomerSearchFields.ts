import type { Nullable } from "./types/Nullable.js";

const DIACRITIC_PATTERN = /\p{Diacritic}/gu;
const NON_DIGIT_PATTERN = /\D/g;
const EMPTY = "";

export interface CustomerSearchFields {
  readonly searchName: string;
  readonly searchPhone: string;
}

export interface CustomerContactFields {
  readonly fullName?: Nullable<string>;
  readonly phone?: Nullable<string>;
}

// The fields the business's customer list searches (spec KAN-89 §3.1):
// the name in lowercase without accents, and only the digits of the phone.
// Mirror of normalizeSearchTerm (src/utils) and toPhoneDigits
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
  searchPhone: (phone ?? EMPTY).replace(NON_DIGIT_PATTERN, EMPTY),
});
