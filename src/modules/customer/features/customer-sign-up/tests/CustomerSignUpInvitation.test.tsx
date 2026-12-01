import { screen, waitFor } from "@testing-library/react";
import { FunctionsError } from "firebase/functions";
import type { RouteObject } from "react-router";
import {
  ERROR_MESSAGE_KEY,
  FUNCTION_NAME,
  ROUTE_PATH,
  type FunctionName,
} from "@/constants";
import { GuestOnly } from "@/modules/auth";
import { SignInPage } from "@/modules/auth/SignInPage";
import { callFunction } from "@/services/firebase/callFunction";
import { renderRoutesWithProviders } from "@/test-utils/renderRoutesWithProviders";
import { SIGNED_OUT_SESSION } from "@/test-utils/sessionFixtures";
import { testI18n } from "@/test-utils/testI18n";
import {
  createCustomerSignUpPage,
  type CustomerSignUpPageObject,
} from "./CustomerSignUpPage.page";
import { RECAPTCHA_TEST_TOKEN } from "./recaptchaFieldDouble";
import { CustomerSignUpPage } from "../components/CustomerSignUpPage";
import {
  CUSTOMER_INVITATION_ERROR_REASON,
  CUSTOMER_SIGN_UP_SEARCH_PARAM,
  VERIFICATION_EMAIL_STATUS,
} from "../constants/CustomerSignUp.constants";

vi.mock("@/services/firebase/callFunction", () => ({ callFunction: vi.fn() }));
vi.mock("@/components/common/recaptcha-field", async () => ({
  RecaptchaField: (await import("./recaptchaFieldDouble")).RecaptchaFieldDouble,
}));

const BUSINESS_SLUG = "barberia-centro";
const INVITATION_TOKEN = "invitation-token-ana";
const INVITED_EMAIL = "ana@example.com";
const STRONG_PASSWORD = "Reserva!2026";
const SIGN_UP_PATH = `/${BUSINESS_SLUG}/${ROUTE_PATH.CUSTOMER.SIGN_UP}`;
const INVITATION_PATH = `${SIGN_UP_PATH}?${CUSTOMER_SIGN_UP_SEARCH_PARAM.INVITATION}=${INVITATION_TOKEN}`;

const SIGN_UP_ROUTES: RouteObject[] = [
  {
    children: [
      {
        children: [
          {
            Component: CustomerSignUpPage,
            path: ROUTE_PATH.CUSTOMER.SIGN_UP,
          },
        ],
        element: <GuestOnly />,
      },
    ],
    path: ROUTE_PATH.CUSTOMER.ROOT,
  },
  { Component: SignInPage, path: ROUTE_PATH.AUTH.SIGN_IN },
];

const VALID_INVITATION = Object.freeze({
  businessName: "Barbería Centro",
  businessSlug: BUSINESS_SLUG,
  email: INVITED_EMAIL,
});

type CallAnswer = (payload: unknown) => Promise<unknown>;

// Each callable answers on its own: the page validates the invitation first
// and creates the account later.
const answerCalls = (
  answers: Partial<Record<FunctionName, CallAnswer>>,
): void => {
  vi.mocked(callFunction).mockImplementation(
    async (functionName: FunctionName, payload: unknown) => {
      const answer = answers[functionName];
      if (!answer) throw new Error(`Unexpected call ${functionName}`);
      return answer(payload);
    },
  );
};

const resolveWith =
  (value: unknown): CallAnswer =>
  async () =>
    value;

const rejectWith =
  (code: string, reason?: string): CallAnswer =>
  async () => {
    throw new FunctionsError(
      code as ConstructorParameters<typeof FunctionsError>[0],
      code,
      reason ? { reason } : undefined,
    );
  };

const renderSignUpPage = (
  initialPath: string = INVITATION_PATH,
): CustomerSignUpPageObject => {
  const { router } = renderRoutesWithProviders(SIGN_UP_ROUTES, {
    initialPath,
    session: SIGNED_OUT_SESSION,
  });
  return createCustomerSignUpPage(router);
};

const fillFormWithoutEmail = async (
  signUpPage: CustomerSignUpPageObject,
): Promise<void> => {
  await signUpPage.typeInto("fullName", "Ana Pérez");
  await signUpPage.typeInto("phone", "+506 8888-0000");
  await signUpPage.typeInto("password", STRONG_PASSWORD);
  await signUpPage.solveRecaptcha();
};

const noticeText = (): string =>
  testI18n.t("customer:signUp.invitation.notice", {
    businessName: VALID_INVITATION.businessName,
  });

const invalidText = (): string =>
  testI18n.t("customer:signUp.invitation.invalid");

describe("CustomerSignUpPage with an invitation (KAN-97)", () => {
  afterEach(() => {
    vi.mocked(callFunction).mockReset();
  });

  it("AC-KAN-97-02: a valid invitation shows the notice and locks the invited email", async () => {
    answerCalls({
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]:
        resolveWith(VALID_INVITATION),
    });
    const signUpPage = renderSignUpPage();

    expect(await screen.findByText(noticeText())).toBeInTheDocument();
    await waitFor(() => {
      expect(signUpPage.getField("email")).toHaveValue(INVITED_EMAIL);
    });
    expect(signUpPage.getField("email")).toHaveAttribute("readonly");
    expect(callFunction).toHaveBeenCalledWith(
      FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION,
      { invitationToken: INVITATION_TOKEN },
    );
  });

  it("AC-KAN-97-02 / AC-KAN-97-09: creating the account sends the token and ends in sign-in", async () => {
    answerCalls({
      [FUNCTION_NAME.COMPLETE_CUSTOMER_SIGN_UP]: resolveWith({
        verificationEmail: VERIFICATION_EMAIL_STATUS.SENT,
      }),
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]:
        resolveWith(VALID_INVITATION),
    });
    const signUpPage = renderSignUpPage();
    await screen.findByText(noticeText());

    await fillFormWithoutEmail(signUpPage);
    await signUpPage.clickSubmit();

    expect(await signUpPage.findSignUpSuccess()).toBeInTheDocument();
    expect(callFunction).toHaveBeenCalledWith(
      FUNCTION_NAME.COMPLETE_CUSTOMER_SIGN_UP,
      expect.objectContaining({
        email: INVITED_EMAIL,
        invitationToken: INVITATION_TOKEN,
        recaptchaToken: RECAPTCHA_TEST_TOKEN,
      }),
    );
  });

  it("an expired, used or unknown link shows the invalid notice and the normal form", async () => {
    answerCalls({
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]: rejectWith(
        "failed-precondition",
        CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID,
      ),
    });
    const signUpPage = renderSignUpPage();

    expect(await screen.findByText(invalidText())).toBeInTheDocument();
    expect(signUpPage.getField("email")).not.toHaveAttribute("readonly");
    expect(signUpPage.getField("email")).toHaveValue("");
  });

  it("a link of another business is treated as invalid", async () => {
    answerCalls({
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]: resolveWith({
        ...VALID_INVITATION,
        businessSlug: "otro-negocio",
      }),
    });
    const signUpPage = renderSignUpPage();

    expect(await screen.findByText(invalidText())).toBeInTheDocument();
    expect(signUpPage.getField("email")).not.toHaveAttribute("readonly");
  });

  it("a network error shows common:errors.network with retry and keeps the form", async () => {
    answerCalls({
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]: rejectWith("unavailable"),
    });
    const signUpPage = renderSignUpPage();

    expect(
      await screen.findByText(
        testI18n.t(`common:${ERROR_MESSAGE_KEY.NETWORK}`),
      ),
    ).toBeInTheDocument();
    expect(signUpPage.getField("email")).toBeInTheDocument();

    answerCalls({
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]:
        resolveWith(VALID_INVITATION),
    });
    await signUpPage.clickButton(
      testI18n.t("customer:signUp.invitation.retryAction"),
    );

    expect(await screen.findByText(noticeText())).toBeInTheDocument();
  });

  it("if the server rejects the invitation at sign-up, the page says so and lets the visitor sign up without it", async () => {
    answerCalls({
      [FUNCTION_NAME.COMPLETE_CUSTOMER_SIGN_UP]: rejectWith(
        "failed-precondition",
        CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID,
      ),
      [FUNCTION_NAME.VALIDATE_CUSTOMER_INVITATION]:
        resolveWith(VALID_INVITATION),
    });
    const signUpPage = renderSignUpPage();
    await screen.findByText(noticeText());

    await fillFormWithoutEmail(signUpPage);
    await signUpPage.clickSubmit();

    expect(await screen.findByText(invalidText())).toBeInTheDocument();
    expect(signUpPage.getField("email")).not.toHaveAttribute("readonly");
  });

  it("without an invitation nothing is validated (KAN-123 stays the same)", async () => {
    const signUpPage = renderSignUpPage(SIGN_UP_PATH);
    await signUpPage.findTitle();

    expect(callFunction).not.toHaveBeenCalled();
    expect(signUpPage.getField("email")).not.toHaveAttribute("readonly");
  });
});
