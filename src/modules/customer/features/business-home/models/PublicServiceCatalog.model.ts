import type { Nullable } from "@/types";
import type { PublicService } from "./PublicService.interface";

/** Public catalog presentation contract, without booking or detail-route assumptions. */
export interface PublicServiceCatalogProps {
  /** Owned by KAN-114; absent until its modal is composed by the parent. */
  readonly onServiceClick?: (serviceId: string) => void;
  readonly currency: Nullable<string>;
  readonly services: readonly PublicService[];
}
