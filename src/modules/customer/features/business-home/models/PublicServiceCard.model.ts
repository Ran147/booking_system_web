import type { Nullable } from "@/types";
import type { PublicService } from "./PublicService.interface";

/**
 * Public catalog contract; behavior is unchanged.
 * @typedef {PublicServiceCardProps} PublicServiceCardProps
 * @property {Nullable<string>} currency Configured business currency, when available.
 * @property {Function} [onServiceClick] Optional detail action supplied by KAN-114.
 * @property {PublicService} service Validated public service to present.
 */
export interface PublicServiceCardProps {
  readonly currency: Nullable<string>;
  readonly onServiceClick?: (serviceId: string) => void;
  readonly service: PublicService;
}
