import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE } from "@/constants";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerDeleteScreenPageObject {
  readonly cancelDelete: () => Promise<void>;
  readonly confirmDelete: () => Promise<void>;
  readonly findDeleteAction: () => Promise<HTMLElement>;
  readonly findDialogText: (text: string) => Promise<HTMLElement>;
  readonly findTestId: (testId: string) => Promise<HTMLElement>;
  readonly openDeleteDialog: () => Promise<void>;
  readonly queryDialog: () => Nullable<HTMLElement>;
}

export const createCustomerDeleteScreen =
  (): CustomerDeleteScreenPageObject => {
    const user = userEvent.setup();

    const findDeleteAction = (): Promise<HTMLElement> =>
      screen.findByRole(ARIA_ROLE.BUTTON, {
        name: testI18n.t("business:customers.delete.action"),
      });

    const clickInDialog = async (name: string): Promise<void> => {
      const dialog = await screen.findByRole(ARIA_ROLE.DIALOG);
      await user.click(within(dialog).getByRole(ARIA_ROLE.BUTTON, { name }));
    };

    return {
      cancelDelete: () => clickInDialog(testI18n.t("common:actions.cancel")),
      confirmDelete: () =>
        clickInDialog(testI18n.t("business:customers.delete.confirmAction")),
      findDeleteAction,
      findDialogText: async (text: string): Promise<HTMLElement> =>
        within(await screen.findByRole(ARIA_ROLE.DIALOG)).findByText(text),
      findTestId: (testId: string) => screen.findByTestId(testId),
      openDeleteDialog: async (): Promise<void> => {
        await user.click(await findDeleteAction());
      },
      queryDialog: () => screen.queryByRole(ARIA_ROLE.DIALOG),
    };
  };
