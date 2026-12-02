import type { CursorPage } from "@/types";
/** Public service fields used by the existing booking selector. */
export interface BookableService {
  readonly durationMinutes: number;
  readonly id: string;
  readonly name: string;
  readonly priceInCents: number;
}
/** One cursor page of the booking selector, not a second public catalog. */
export type BookableCatalog = CursorPage<BookableService>;
