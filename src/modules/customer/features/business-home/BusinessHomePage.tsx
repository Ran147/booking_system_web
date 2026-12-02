import type { ReactElement } from "react";
import { BusinessInformationSection } from "./components/BusinessInformationSection";
import { PublicServiceCatalogSection } from "./components/PublicServiceCatalogSection";
export const BusinessHomePage = (): ReactElement => (
  <div className="flex flex-col gap-10">
    <BusinessInformationSection />
    <PublicServiceCatalogSection headingLevel="h2" />
  </div>
);
