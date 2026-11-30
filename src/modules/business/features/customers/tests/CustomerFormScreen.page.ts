import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

export interface CustomerFormScreenPageObject {
  readonly clickOpenExistingCustomer: () => Promise<void>;
  readonly clickSubmit: () => Promise<void>;
  readonly fillForm: (fullName: string, phone: string) => Promise<void>;
  readonly findText: (text: string) => Promise<HTMLElement>;
  readonly getFullNameInput: () => HTMLInputElement;
  readonly getPhoneInput: () => HTMLInputElement;
  readonly getSubmitButton: () => HTMLElement;
  readonly queryDuplicatePhoneError: () => Nullable<HTMLElement>;
}

export const createCustomerFormScreen = (): CustomerFormScreenPageObject => {
  const user = userEvent.setup();

  const getFullNameInput = (): HTMLInputElement =>
    screen.getByLabelText(
      testI18n.t("business:customers.create.fullNameLabel"),
    );
  const getPhoneInput = (): HTMLInputElement =>
    screen.getByLabelText(testI18n.t("business:customers.create.phoneLabel"));

  return {
    clickOpenExistingCustomer: async (): Promise<void> => {
      await user.click(
        await screen.findByRole("button", {
          name: testI18n.t("business:customers.create.openExistingAction"),
        }),
      );
    },
    clickSubmit: async (): Promise<void> => {
      await user.click(
        screen.getByRole("button", {
          name: testI18n.t("business:customers.create.submitAction"),
        }),
      );
    },
    fillForm: async (fullName: string, phone: string): Promise<void> => {
      if (fullName) await user.type(getFullNameInput(), fullName);
      if (phone) await user.type(getPhoneInput(), phone);
    },
    findText: (text: string) => screen.findByText(text),
    getFullNameInput,
    getPhoneInput,
    getSubmitButton: () =>
      screen.getByRole("button", {
        name: testI18n.t("business:customers.create.submitAction"),
      }),
    queryDuplicatePhoneError: () =>
      screen.queryByText(
        testI18n.t("business:customers.create.duplicatePhoneError"),
      ),
  };
};
