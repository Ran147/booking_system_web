import type { ReactElement } from "react";
import { PublicServiceCatalogSection } from "./components/PublicServiceCatalogSection";

/** Standalone catalog: KAN-114 connects its real modal through the public section callback. */
export const BusinessHomePage = (): ReactElement => (
  <PublicServiceCatalogSection />
);
