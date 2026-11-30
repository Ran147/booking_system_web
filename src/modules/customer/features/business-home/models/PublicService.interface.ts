import type { Nullable } from "@/types";

/** Safe additive public catalog DTO, shared with service detail and selection. */
export interface PublicService {
  readonly description?: Nullable<string>;
  readonly durationMinutes: number;
  readonly id: string;
  readonly name: string;
  readonly priceInCents: number;
}
