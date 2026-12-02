import type { Nullable } from "@/types";

/**
 * Public catalog contract; behavior is unchanged.
 * @typedef {PublicService} PublicService
 * @property {Nullable<string>} [description] Optional public service description.
 * @property {number} durationMinutes Validated duration in minutes.
 * @property {string} id Service identifier scoped by the parent business.
 * @property {string} name Public service name.
 * @property {number} priceInCents Validated nonnegative price in minor units.
 */
export interface PublicService {
  readonly description?: Nullable<string>;
  readonly durationMinutes: number;
  readonly id: string;
  readonly name: string;
  readonly priceInCents: number;
}
