import type { Nullable } from "@/types";
import type { PublicService } from "./PublicService.interface";

/** Public detail fields add optional media to the unchanged KAN-113 summary. */
export interface PublicServiceDetail extends PublicService {
  readonly description: string;
  readonly imageUrl: Nullable<string>;
}
