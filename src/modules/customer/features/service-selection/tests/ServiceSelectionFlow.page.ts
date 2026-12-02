import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";
import { createServiceSelectionStepPage } from "./ServiceSelectionStep.page";
import type { ServiceSelectionStepPageObject } from "./ServiceSelectionStepPageObject.interface";
export interface ServiceSelectionFlowPage {
  readonly step: ServiceSelectionStepPageObject;
  readonly backToServices: () => Promise<void>;
}
export const createServiceSelectionFlowPage = (): ServiceSelectionFlowPage => {
  const user = userEvent.setup();
  return {
    step: createServiceSelectionStepPage(),
    backToServices: async (): Promise<void> => {
      await user.click(
        await screen.findByRole("button", {
          name: testI18n.t("customer:availability.backToServices"),
        }),
      );
    },
  };
};
