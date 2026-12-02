import {
  expect,
  test,
  type APIRequestContext,
  type Page,
} from "@playwright/test";
import {
  SEED_BUSINESS,
  SEED_DOCUMENT_ID,
  SEED_SERVICE,
  SEED_USER,
} from "../scripts/constants/SeedEmulator.constants";
import { HTTP_STATUS } from "../src/constants/common/HttpStatus.constants";
import { FIREBASE_EMULATOR } from "../src/constants/firebase/FirebaseEmulator.constants";
import { FUNCTION_NAME } from "../src/constants/firebase/FunctionName.constants";
import { USER_ROLE } from "../src/domain/user/UserRole.constants";
import customer from "../src/i18n/locales/es/customer.json" with { type: "json" };

interface EmulatorSession {
  readonly email: string;
  readonly expiresIn: string;
  readonly idToken: string;
  readonly localId: string;
  readonly refreshToken: string;
}
interface BrowserAuthStorage {
  readonly location: { readonly origin: string };
  readonly localStorage: { setItem: (key: string, value: string) => void };
}
const EMULATOR_SESSION = Object.freeze({
  APP_NAME: "[DEFAULT]",
  INVALID_SERVICE_ID: "missing-service-135",
  MILLISECONDS_PER_SECOND: 1000,
  SERVER_FUNCTION_PATH: "/api/callFunction",
});
/** Real emulator tokens are a test precondition, not an assertion about the login form. */
const signInCustomer = async (
  page: Page,
  request: APIRequestContext,
  baseURL: string,
): Promise<void> => {
  const origin = new URL(baseURL);
  const authURL = new URL(
    process.env.FIREBASE_AUTH_EMULATOR_HOST
      ? "http://" + process.env.FIREBASE_AUTH_EMULATOR_HOST
      : FIREBASE_EMULATOR.AUTH_URL,
  );
  if (
    !["127.0.0.1", "localhost"].includes(origin.hostname) ||
    !["127.0.0.1", "localhost"].includes(authURL.hostname)
  )
    throw new Error("Local emulators required");
  const apiKey =
    process.env.VITE_FIREBASE_API_KEY || FIREBASE_EMULATOR.DEMO_API_KEY;
  const response = await request.post(
    authURL.origin +
      "/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" +
      encodeURIComponent(apiKey),
    {
      ["data"]: {
        email: process.env.E2E_CUSTOMER_EMAIL || SEED_USER.CUSTOMER.EMAIL,
        password:
          process.env.E2E_CUSTOMER_PASSWORD || SEED_USER.CUSTOMER.PASSWORD,
        returnSecureToken: true,
      },
    },
  );
  expect(response.status()).toBe(HTTP_STATUS.OK);
  const session = (await response.json()) as EmulatorSession;
  const claims = JSON.parse(
    Buffer.from(session.idToken.split(".")[1] ?? "", "base64url").toString(),
  ) as { aud: string; role: string };
  if (!claims.aud.startsWith("demo-") || claims.role !== USER_ROLE.CUSTOMER)
    throw new Error("Customer emulator claims required");
  const serialized = {
    uid: session.localId,
    email: session.email,
    emailVerified: true,
    isAnonymous: false,
    providerData: [],
    stsTokenManager: {
      refreshToken: session.refreshToken,
      accessToken: session.idToken,
      expirationTime:
        Date.now() +
        Number(session.expiresIn) * EMULATOR_SESSION.MILLISECONDS_PER_SECOND,
    },
    apiKey,
    appName: EMULATOR_SESSION.APP_NAME,
  };
  await page.addInitScript(
    ({ expectedOrigin, key, user }) => {
      const environment = globalThis as unknown as BrowserAuthStorage;
      if (environment.location.origin === expectedOrigin)
        environment.localStorage.setItem(key, JSON.stringify(user));
    },
    {
      expectedOrigin: origin.origin,
      key: "firebase:authUser:" + apiKey + ":" + EMULATOR_SESSION.APP_NAME,
      user: serialized,
    },
  );
};

test.beforeEach(async ({ page, request, baseURL }) => {
  if (!baseURL) throw new Error("Local baseURL required");
  await signInCustomer(page, request, baseURL);
});

test("KAN-135: real selection, availability return and service change preserve only valid progress", async ({
  page,
}) => {
  await page.goto(
    "/" +
      SEED_BUSINESS.SLUG +
      "/book?serviceId=" +
      SEED_DOCUMENT_ID.SERVICE_COLOR,
  );
  const color = page.getByRole("radio", {
    name: new RegExp(SEED_SERVICE.COLOR.NAME),
  });
  await expect(color).toBeChecked();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
  const response = page.waitForResponse((result) => {
    if (result.status() !== HTTP_STATUS.OK) return false;
    const pathname = new URL(result.url()).pathname;
    if (pathname.endsWith("/" + FUNCTION_NAME.GET_AVAILABILITY)) return true;
    if (pathname !== EMULATOR_SESSION.SERVER_FUNCTION_PATH) return false;
    const requestPayload: unknown = result.request().postDataJSON();
    return (
      typeof requestPayload === "object" &&
      requestPayload !== null &&
      "functionName" in requestPayload &&
      requestPayload.functionName === FUNCTION_NAME.GET_AVAILABILITY
    );
  });
  await page
    .getByRole("button", {
      name: customer.serviceSelection.continueAction,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp("/book/" + SEED_DOCUMENT_ID.SERVICE_COLOR + "$"),
  );
  await response;
  await expect(
    page
      .getByRole("group", { name: customer.availability.slots.groupLabel })
      .getByRole("radio")
      .first(),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: customer.availability.backToServices,
      exact: true,
    })
    .click();
  await expect(color).toBeChecked();
  const haircut = page.getByRole("radio", {
    name: new RegExp(SEED_SERVICE.HAIRCUT.NAME),
  });
  await haircut.focus();
  await page.keyboard.press("Space");
  await expect(haircut).toBeChecked();
  await expect(color).not.toBeChecked();
  await page
    .getByRole("button", {
      name: customer.serviceSelection.continueAction,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp("/book/" + SEED_DOCUMENT_ID.SERVICE_HAIRCUT + "$"),
  );
  expect(new URL(page.url()).search).toBe("");
});

test("KAN-135: invalid URL service is rejected inside the current business", async ({
  page,
}) => {
  await page.goto(
    "/" +
      SEED_BUSINESS.SLUG +
      "/book?serviceId=" +
      EMULATOR_SESSION.INVALID_SERVICE_ID,
  );
  await expect(
    page.getByRole("radio", { name: new RegExp(SEED_SERVICE.COLOR.NAME) }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: customer.serviceSelection.continueAction,
      exact: true,
    })
    .click();
  await expect(page.getByRole("alert")).toHaveText(
    customer.serviceSelection.errors.unavailable,
  );
  await expect(page).toHaveURL(
    (url) => url.pathname === "/" + SEED_BUSINESS.SLUG + "/book",
  );
});

test("KAN-135: existing availability still continues to the real checkout", async ({
  page,
}) => {
  await page.goto(
    "/" +
      SEED_BUSINESS.SLUG +
      "/book?serviceId=" +
      SEED_DOCUMENT_ID.SERVICE_HAIRCUT,
  );
  await expect(
    page.getByRole("radio", { name: new RegExp(SEED_SERVICE.HAIRCUT.NAME) }),
  ).toBeChecked();
  await page
    .getByRole("button", {
      name: customer.serviceSelection.continueAction,
      exact: true,
    })
    .click();
  const slots = page.getByRole("group", {
    name: customer.availability.slots.groupLabel,
  });
  await slots.getByRole("radio").first().check();
  await page
    .getByRole("button", {
      name: customer.availability.continueAction,
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname.endsWith("/confirm") && url.searchParams.has("startsAt"),
  );
  await expect(
    page.getByRole("heading", {
      name: customer.bookingCheckout.title,
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: customer.bookingCheckout.summary.label }),
  ).toContainText(SEED_SERVICE.HAIRCUT.NAME);
});
