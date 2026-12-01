import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE, SEARCH_PARAM } from "@/constants";
import { PASSWORD_RULE, type PasswordRuleId } from "@/domain";
import type { renderRoutesWithProviders } from "@/test-utils/renderRoutesWithProviders";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

// The first render of a test run can be slow (i18n and the router load).
const PAGE_TIMEOUT_MS = 4_000;
const NO_STATUS_MESSAGE_YET = "No status message on screen yet";

const REGEXP_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g;

const escapeRegExp = (text: string): string =>
  text.replace(REGEXP_SPECIAL_CHARACTERS, "\\$&");

const FIELD_LABEL_KEY = Object.freeze({
  email: "customer:signUp.form.emailLabel",
  fullName: "customer:signUp.form.fullNameLabel",
  password: "customer:signUp.form.passwordLabel",
  phone: "customer:signUp.form.phoneLabel",
} as const);

export type CustomerSignUpField = keyof typeof FIELD_LABEL_KEY;

type TestRouter = ReturnType<typeof renderRoutesWithProviders>["router"];

/** Where the router is: path, `redirectTo` and whether there is state. */
export interface CustomerSignUpLocation {
  readonly pathname: string;
  readonly redirectTo: Nullable<string>;
}

export interface CustomerSignUpPageObject {
  readonly blurField: () => Promise<void>;
  readonly clickButton: (name: string) => Promise<void>;
  readonly clickSubmit: () => Promise<void>;
  readonly doubleClickSubmit: () => Promise<void>;
  readonly findSignUpSuccess: () => Promise<HTMLElement>;
  readonly findTitle: () => Promise<HTMLElement>;
  readonly focusPasswordToggle: () => Promise<void>;
  readonly getLocation: () => CustomerSignUpLocation;
  readonly getSignInEmail: () => HTMLElement;
  readonly getSignUpSuccess: () => HTMLElement;
  readonly getField: (field: CustomerSignUpField) => HTMLElement;
  readonly getPasswordRule: (ruleId: PasswordRuleId) => HTMLElement;
  readonly getPasswordToggle: (isPasswordVisible: boolean) => HTMLElement;
  readonly getRecaptcha: () => HTMLElement;
  readonly getStrengthStatus: () => HTMLElement;
  readonly getSubmitButton: () => HTMLElement;
  readonly pressFocusedControl: () => Promise<void>;
  readonly solveRecaptcha: () => Promise<void>;
  readonly togglePasswordVisibility: (
    isPasswordVisible: boolean,
  ) => Promise<void>;
  readonly typeInto: (
    field: CustomerSignUpField,
    value: string,
  ) => Promise<void>;
}

export const createCustomerSignUpPage = (
  router: TestRouter,
): CustomerSignUpPageObject => {
  const user = userEvent.setup();
  const getField = (field: CustomerSignUpField): HTMLElement =>
    screen.getByLabelText(testI18n.t(FIELD_LABEL_KEY[field]), {
      exact: false,
      selector: "input",
    });
  const getSubmitButton = (): HTMLElement =>
    screen.getByRole(ARIA_ROLE.BUTTON, {
      name: testI18n.t("customer:signUp.form.submitAction"),
    });
  const getRecaptcha = (): HTMLElement =>
    screen.getByRole(ARIA_ROLE.BUTTON, {
      name: testI18n.t("customer:signUp.form.recaptchaLabel"),
    });
  // The show / hide control of the shared PasswordInput: its name says what
  // it will do (AC-KAN-125-04).
  const getPasswordToggle = (isPasswordVisible: boolean): HTMLElement =>
    screen.getByRole(ARIA_ROLE.BUTTON, {
      name: testI18n.t(
        isPasswordVisible
          ? "common:auth.password.hide"
          : "common:auth.password.show",
      ),
    });

  return {
    blurField: async (): Promise<void> => {
      await user.tab();
    },
    clickButton: async (name: string): Promise<void> => {
      await user.click(await screen.findByRole(ARIA_ROLE.BUTTON, { name }));
    },
    clickSubmit: async (): Promise<void> => {
      await user.click(getSubmitButton());
    },
    doubleClickSubmit: async (): Promise<void> => {
      await user.dblClick(getSubmitButton());
    },
    // The success message of the sign-in page the sign-up goes to (KAN-127).
    // The strength meter of the form (KAN-124) and a loading spinner are
    // statuses too: wait until the form is gone and a message is on screen.
    findSignUpSuccess: (): Promise<HTMLElement> =>
      waitFor(
        () => {
          // The sign-up form, with its strength meter, must be gone first.
          if (
            screen.queryByRole(ARIA_ROLE.HEADING, {
              level: 1,
              name: testI18n.t("customer:signUp.title"),
            })
          ) {
            throw new Error(NO_STATUS_MESSAGE_YET);
          }
          const message = screen
            .getAllByRole(ARIA_ROLE.STATUS)
            .find((status) => Boolean(status.textContent?.trim()));
          if (!message) throw new Error(NO_STATUS_MESSAGE_YET);
          return message;
        },
        { timeout: PAGE_TIMEOUT_MS },
      ),
    findTitle: (): Promise<HTMLElement> =>
      screen.findByRole(
        ARIA_ROLE.HEADING,
        { level: 1, name: testI18n.t("customer:signUp.title") },
        { timeout: PAGE_TIMEOUT_MS },
      ),
    // The toggle comes right after the password input in the tab order.
    focusPasswordToggle: async (): Promise<void> => {
      await user.click(getField("password"));
      await user.tab();
    },
    getField,
    getLocation: (): CustomerSignUpLocation => ({
      pathname: router.state.location.pathname,
      redirectTo: new URLSearchParams(router.state.location.search).get(
        SEARCH_PARAM.REDIRECT_TO,
      ),
    }),
    getSignInEmail: (): HTMLElement =>
      screen.getByLabelText(testI18n.t("common:auth.signIn.emailLabel"), {
        exact: false,
        selector: "input",
      }),
    getSignUpSuccess: (): HTMLElement => screen.getByRole(ARIA_ROLE.STATUS),
    // Each rule of the strength meter, read with its met / missing mark.
    getPasswordRule: (ruleId: PasswordRuleId): HTMLElement =>
      screen.getByText(
        new RegExp(
          escapeRegExp(
            testI18n.t(`common:auth.password.rules.${ruleId}`, {
              count: PASSWORD_RULE.MIN_LENGTH,
            }),
          ),
        ),
      ),
    getPasswordToggle,
    getRecaptcha,
    getStrengthStatus: (): HTMLElement => screen.getByRole(ARIA_ROLE.STATUS),
    getSubmitButton,
    pressFocusedControl: async (): Promise<void> => {
      await user.keyboard("{Enter}");
    },
    solveRecaptcha: async (): Promise<void> => {
      await user.click(getRecaptcha());
    },
    togglePasswordVisibility: async (
      isPasswordVisible: boolean,
    ): Promise<void> => {
      await user.click(getPasswordToggle(isPasswordVisible));
    },
    typeInto: async (field, value): Promise<void> => {
      await user.type(getField(field), value);
    },
  };
};
