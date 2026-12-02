import type { ReactElement } from "react";
import { Spinner } from "@/components/common";
import { ServiceSelectionStep } from "./ServiceSelectionStep";
import { useServiceSelectionRouteViewModel } from "../hooks/useServiceSelectionRouteViewModel";
export const ServiceSelectionRoute = (): ReactElement => {
  const viewModel = useServiceSelectionRouteViewModel();
  return viewModel.isLoading ? (
    <Spinner />
  ) : (
    <ServiceSelectionStep {...viewModel.step} />
  );
};
