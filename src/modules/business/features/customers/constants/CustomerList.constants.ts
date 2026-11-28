import { BUSINESS_STATUS, PHONE_RULE } from "@/domain";

// The customer list (KAN-89, spec 2026-11-28-US-KAN-89 §3.2).
export const CUSTOMER_ALL_STATUS_FILTER = "" as const;

export const CUSTOMER_FIELD = Object.freeze({
  CREATED_AT: "createdAt",
  EMAIL: "email",
  SEARCH_NAME: "searchName",
  SEARCH_PHONES: "searchPhones",
  STATUS: "status",
} as const);

// A business in these statuses reads its customers but cannot change them
// (KAN-49, AC-KAN-89-06).
export const CUSTOMER_READ_ONLY_BUSINESS_STATUSES = Object.freeze([
  BUSINESS_STATUS.INACTIVE,
  BUSINESS_STATUS.SUSPENDED,
] as const);

// Which field one search box queries, decided by what was typed (D2).
export const CUSTOMER_SEARCH_FIELD = Object.freeze({
  EMAIL: "email",
  NAME: "name",
  NONE: "none",
  PHONE: "phone",
} as const);

export type CustomerSearchField =
  (typeof CUSTOMER_SEARCH_FIELD)[keyof typeof CUSTOMER_SEARCH_FIELD];

export const CUSTOMER_SEARCH_RULE = Object.freeze({
  EMAIL_MARKER: "@",
  // Same minimum as a valid phone: the list stores phone endings from it.
  MIN_PHONE_DIGITS: PHONE_RULE.MIN_DIGITS,
  NON_DIGIT_PATTERN: /\D/g,
  PHONE_CHARACTERS_PATTERN: /^[\d\s()+-]+$/,
} as const);
