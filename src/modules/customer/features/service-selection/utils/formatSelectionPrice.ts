import type { Nullable } from "@/types";
import { formatPrice } from "@/utils";
/** Do not infer a currency for a business without a valid configured code. */
export const formatSelectionPrice = (
  priceInCents: number,
  currency: Nullable<string>,
  language: string,
  unavailable: string,
): string => {
  if (!currency?.trim()) return unavailable;
  try {
    return formatPrice(priceInCents, currency.trim(), language);
  } catch {
    return unavailable;
  }
};
