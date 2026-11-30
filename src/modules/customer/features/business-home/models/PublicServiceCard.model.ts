import type { Nullable } from "@/types";
import type { PublicService } from "./PublicService.interface";

/** One public service with a single native action opening the existing details dialog. */
export interface PublicServiceCardProps {
  readonly currency: Nullable<string>;
  readonly onServiceClick?: (serviceId: string) => void;
  readonly service: PublicService;
}
