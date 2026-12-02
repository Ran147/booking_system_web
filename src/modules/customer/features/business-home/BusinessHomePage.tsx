import type { ReactElement } from "react";
import { useParams } from "react-router";
import { BusinessInformationSection } from "./components/BusinessInformationSection";
import { PublicServiceCatalogWithDetails } from "./components/PublicServiceCatalogWithDetails";
export const BusinessHomePage = (): ReactElement => {
  const { businessSlug = "" } = useParams<{ businessSlug: string }>();
  return (
    <div className="flex flex-col gap-10">
      <BusinessInformationSection />
      <PublicServiceCatalogWithDetails headingLevel="h2" key={businessSlug} />
    </div>
  );
};
