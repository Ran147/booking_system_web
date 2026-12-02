import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils";
import type { ServiceSelectionStepPageObject } from "./ServiceSelectionStepPageObject.interface";

export const createServiceSelectionStepPage =
  (): ServiceSelectionStepPageObject => {
    const user = userEvent.setup();

    return {
      clickRetry: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("customer:serviceSelection.retryAction"),
          }),
        );
      },
      clickNextPage: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("pagination.nextAction"),
          }),
        );
      },
      clickPreviousPage: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("pagination.previousAction"),
          }),
        );
      },
      selectNextWithKeyboard: async (serviceName: string): Promise<void> => {
        await screen.findByRole("radio", { name: new RegExp(serviceName) });
        await user.tab();
        await user.keyboard("{ArrowRight} ");
      },
      clickContinue: async (): Promise<void> => {
        await user.click(
          screen.getByRole("button", {
            name: testI18n.t("customer:serviceSelection.continueAction"),
          }),
        );
      },
      findServiceOption: (serviceName: string): Promise<HTMLElement> =>
        screen.findByRole("radio", { name: new RegExp(serviceName) }),
      getContinueButton: (): HTMLElement =>
        screen.getByRole("button", {
          name: testI18n.t("customer:serviceSelection.continueAction"),
        }),
      getServiceOption: (serviceName: string): HTMLElement =>
        screen.getByRole("radio", { name: new RegExp(serviceName) }),
      selectService: async (serviceName: string): Promise<void> => {
        await user.click(
          await screen.findByRole("radio", { name: new RegExp(serviceName) }),
        );
      },
    };
  };
