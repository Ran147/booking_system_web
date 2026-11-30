import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE } from "@/constants";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerEditScreenPageObject {
  readonly clickEditAction: () => Promise<void>;
  readonly clickOpenExistingCustomer: () => Promise<void>;
  readonly clickSave: () => Promise<void>;
  readonly findEditAction: () => Promise<HTMLElement>;
  readonly findEmailInput: () => Promise<HTMLInputElement>;
  readonly findFullNameInput: () => Promise<HTMLInputElement>;
  readonly findPhoneInput: () => Promise<HTMLInputElement>;
  readonly findTestId: (testId: string) => Promise<HTMLElement>;
  readonly findText: (text: string) => Promise<HTMLElement>;
  readonly getSaveButton: () => HTMLElement;
  readonly queryEditAction: () => Nullable<HTMLElement>;
  readonly queryFullNameInput: () => Nullable<HTMLElement>;
  readonly replaceValue: (input: HTMLElement, value: string) => Promise<void>;
}

export const createCustomerEditScreen = (): CustomerEditScreenPageObject => {
  const user = userEvent.setup();
  const editActionName = (): string =>
    testI18n.t("business:customers.edit.action");
  const saveName = (): string =>
    testI18n.t("business:customers.edit.submitAction");

  const findEditAction = (): Promise<HTMLElement> =>
    screen.findByRole(ARIA_ROLE.BUTTON, { name: editActionName() });

  return {
    clickEditAction: async (): Promise<void> => {
      await user.click(await findEditAction());
    },
    clickOpenExistingCustomer: async (): Promise<void> => {
      await user.click(
        await screen.findByRole(ARIA_ROLE.BUTTON, {
          name: testI18n.t("business:customers.create.openExistingAction"),
        }),
      );
    },
    clickSave: async (): Promise<void> => {
      await user.click(
        await screen.findByRole(ARIA_ROLE.BUTTON, { name: saveName() }),
      );
    },
    findEditAction,
    findEmailInput: () =>
      screen.findByLabelText(testI18n.t("business:customers.edit.emailLabel")),
    findFullNameInput: () =>
      screen.findByLabelText(
        testI18n.t("business:customers.create.fullNameLabel"),
      ),
    findPhoneInput: () =>
      screen.findByLabelText(
        testI18n.t("business:customers.create.phoneLabel"),
      ),
    findTestId: (testId: string) => screen.findByTestId(testId),
    findText: (text: string) => screen.findByText(text),
    getSaveButton: () =>
      screen.getByRole(ARIA_ROLE.BUTTON, { name: saveName() }),
    queryEditAction: () =>
      screen.queryByRole(ARIA_ROLE.BUTTON, { name: editActionName() }),
    queryFullNameInput: () =>
      screen.queryByLabelText(
        testI18n.t("business:customers.create.fullNameLabel"),
      ),
    replaceValue: async (input: HTMLElement, value: string): Promise<void> => {
      await user.clear(input);
      if (value) {
        await user.type(input, value);
      }
    },
  };
};
