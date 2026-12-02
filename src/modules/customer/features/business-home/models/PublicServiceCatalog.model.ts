import type { Nullable } from "@/types";
import type { PublicService } from "./PublicService.interface";

/**
 * Public catalog contract; behavior is unchanged.
 * @typedef {PublicServiceCatalogProps} PublicServiceCatalogProps
 * @property {Function} [onServiceClick] Optional detail action owned by the parent.
 * @property {Nullable<string>} currency Configured currency without an inferred default.
 * @property {ReadonlyArray<PublicService>} services Valid services for the current cursor page.
 */
export interface PublicServiceCatalogProps {
  /** Owned by KAN-114; absent until its modal is composed by the parent. */
  readonly onServiceClick?: (serviceId: string) => void;
  readonly currency: Nullable<string>;
  readonly services: readonly PublicService[];
}
