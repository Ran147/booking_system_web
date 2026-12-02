import type { ReactElement } from "react";
import { BusinessInformationSection } from "./components/BusinessInformationSection";

/** KAN-112 owns only business information; catalog composition is separate. */
export const BusinessHomePage = (): ReactElement => (
  <div className="mx-auto w-full max-w-7xl">
    <BusinessInformationSection />
  </div>
);
