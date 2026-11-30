import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ARIA_ROLE, ROUTE_PATH, SEARCH_PARAM } from "@/constants";
import { PASSWORD_RULE, type PasswordRuleId } from "@/domain";
import type { renderRoutesWithProviders } from "@/test-utils/renderRoutesWithProviders";
import { testI18n } from "@/test-utils/testI18n";
import type { Nullable } from "@/types";

// The first render of a test run can be slow (i18n and the router load).
const PAGE_TIMEOUT_MS = 4_000;

// waitFor retries while the sign-up has not reached the sign-in page.
const NOT_ON_SIGN_IN_YET = "The sign-in page is not shown yet";

const FIELD_LABEL_KEY = Object.freeze({
  email: "customer:signUp.form.emailLabel",
  fullName: "customer:signUp.form.fullNameLabel",
  password: "customer:signUp.form.passwordLabel",
  phone: "customer:signUp.form.phoneLabel",
} as const);

const REGEXP_SPECIAL_CHARACTERS = /[.*+?^${}()|[\]\\]/g;

const escapeRegExp = (text: string): string =>
  text.replace(REGEXP_SPECIAL_CHARACTERS, "\\$&");

export type CustomerSignUpField = keyof typeof FIELD_LABEL_KEY;

type TestRouter = ReturnType<typeof renderRoutesWithProviders>["router"];

/** Where the router is: path, `redirectTo` and whether there is state. */
export interface CustomerSignUpLocation {
  readonly pathname: string;
  readonly redirectTo: Nullable<string>;
}

export interface CustomerSignUpPageObject {
  readonly blurField: () => Promise<void>;
  readonly clickSubmit: () => Promise<void>;
  readonly doubleClickSubmit: () => Promise<void>;
  readonly findSignUpSuccess: () => Promise<HTMLElement>;
  readonly findTitle: () => Promise<HTMLElement>;
  readonly focusPasswordToggle: () => Promise<void>;
  readonly getField: (field: CustomerSignUpField) => HTMLElement;
  readonly getLocation: () => CustomerSignUpLocation;
  readonly getPasswordRule: (ruleId: PasswordRuleId) => HTMLElement;
  readonly getPasswordToggle: (isPasswordVisible: boolean) => HTMLElement;
  readonly getRecaptcha: () => HTMLElement;
  readonly getSignInEmail: () => HTMLElement;
  readonly getSignUpSuccess: () => HTMLElement;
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
    clickSubmit: async (): Promise<void> => {
      await user.click(getSubmitButton());
    },
    doubleClickSubmit: async (): Promise<void> => {
      await user.dblClick(getSubmitButton());
    },
    // The success message of the sign-in page the sign-up goes to (KAN-127).
    // The sign-up form has its own status (the strength meter, KAN-124), so
    // the success message is read only once the sign-in page is shown.
    findSignUpSuccess: async (): Promise<HTMLElement> => {
      await waitFor(
        () => {
          const isSignUpShown =
            screen.queryByRole(ARIA_ROLE.HEADING, {
              level: 1,
              name: testI18n.t("customer:signUp.title"),
            }) !== null;
          if (
            router.state.location.pathname !== ROUTE_PATH.AUTH.SIGN_IN ||
            isSignUpShown
          ) {
            throw new Error(NOT_ON_SIGN_IN_YET);
          }
        },
        { timeout: PAGE_TIMEOUT_MS },
      );
      return screen.findByRole(ARIA_ROLE.STATUS);
    },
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
    getSignInEmail: (): HTMLElement =>
      screen.getByLabelText(testI18n.t("common:auth.signIn.emailLabel"), {
        exact: false,
        selector: "input",
      }),
    getSignUpSuccess: (): HTMLElement => screen.getByRole(ARIA_ROLE.STATUS),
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
