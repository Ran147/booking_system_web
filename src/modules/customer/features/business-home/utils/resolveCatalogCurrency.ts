import { DEFAULT_LANGUAGE } from "@/constants";
import type { Nullable } from "@/types";

/** Normalize a configured currency accepted by Intl; never substitute a default. */
export const resolveCatalogCurrency = (
  currency: Nullable<string>,
): Nullable<string> => {
  if (!currency?.trim()) return null;
  try {
    return (
      new Intl.NumberFormat(DEFAULT_LANGUAGE, {
        currency: currency.trim(),
        style: "currency",
      }).resolvedOptions().currency ?? null
    );
  } catch {
    return null;
  }
};
