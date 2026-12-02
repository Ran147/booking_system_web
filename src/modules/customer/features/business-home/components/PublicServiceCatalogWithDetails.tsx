import type { ReactElement } from "react";
import type { PublicServiceCatalogSectionProps } from "../models";
import { PublicServiceCatalogSection } from "./PublicServiceCatalogSection";
import { PublicServiceDetails } from "./PublicServiceDetails";
import { usePublicServiceDetailsViewModel } from "../hooks/usePublicServiceDetailsViewModel";

/** Production composition: reuse the unchanged catalog and KAN-114 detail owner. */
export const PublicServiceCatalogWithDetails = ({
  headingLevel = "h1",
}: Pick<PublicServiceCatalogSectionProps, "headingLevel">): ReactElement => {
  const viewModel = usePublicServiceDetailsViewModel();
  return (
    <>
      <PublicServiceCatalogSection
        headingLevel={headingLevel}
        onServiceClick={viewModel.onServiceClick}
      />
      <PublicServiceDetails
        currency={viewModel.currency}
        onClose={viewModel.onClose}
        onSelectForBooking={viewModel.onSelectForBooking}
        onRetry={viewModel.onRetry}
        service={viewModel.service}
        viewState={viewModel.viewState}
      />
    </>
  );
};
