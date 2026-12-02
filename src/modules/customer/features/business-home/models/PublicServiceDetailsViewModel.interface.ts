import type { PublicServiceDetailsProps } from "./PublicServiceDetails.model";

/** Composition actions owned by KAN-114; catalog state remains in KAN-113. */
export interface PublicServiceDetailsViewModel extends PublicServiceDetailsProps {
  readonly onServiceClick: (serviceId: string) => void;
}
