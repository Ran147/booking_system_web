/**
 * Public catalog contract; behavior is unchanged.
 * @typedef {PublicServiceCatalogSectionProps} PublicServiceCatalogSectionProps
 * @property {string} [headingLevel] Heading level for standalone or composed catalog.
 * @property {Function} [onServiceClick] Optional detail action owned by KAN-114.
 */
export interface PublicServiceCatalogSectionProps {
  readonly headingLevel?: "h1" | "h2";
  readonly onServiceClick?: (serviceId: string) => void;
}
