/** Parent composition seam: the detail owner supplies the callback; no detail implementation here. */
export interface PublicServiceCatalogSectionProps {
  readonly headingLevel?: "h1" | "h2";
  readonly onServiceClick?: (serviceId: string) => void;
}
