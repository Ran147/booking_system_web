import type { ReactElement } from "react";
import { useLocation } from "react-router";
import { ServiceSelectionRoute } from "../ServiceSelectionRoute";
export const ServiceSelectionPage = (): ReactElement => {
  const location = useLocation();
  return <ServiceSelectionRoute key={location.key} />;
};
