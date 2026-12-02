import type { ViewState } from "@/constants";
import type { Nullable } from "@/types";
import type { PublicServiceDetail } from "./PublicServiceDetail.interface";

/** Presentation contract for the public service detail modal (KAN-114). */
export interface PublicServiceDetailsProps {
  readonly currency: Nullable<string>;
  readonly onClose: () => void;
  /** Integration handoff to the real service selection route. */
  readonly onSelectForBooking?: (serviceId: string) => void;
  readonly onRetry: () => void;
  readonly service: Nullable<PublicServiceDetail>;
  readonly viewState: ViewState;
}
