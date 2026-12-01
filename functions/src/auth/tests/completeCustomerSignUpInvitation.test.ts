import type { DocumentReference } from "firebase-admin/firestore";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { hashInvitationToken } from "../../collaborators/utils/collaboratorHelpers.js";
import { CUSTOMER_INVITATION_ERROR_REASON } from "../../customers/constants/CustomerInvitationError.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { EMULATOR } from "../../shared/constants/Emulator.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { auth, firestore } from "../../shared/firebaseAdmin.js";
import {
  assertEmulatorsRunning,
  buildCallableRequest,
  captureHttpsError,
  clearEmulators,
  functionsTestEnvironment,
  readErrorReason,
} from "../../shared/tests/emulatorTestHelpers.js";
import { assertRecaptcha } from "../assertRecaptcha.js";
import { completeCustomerSignUp } from "../completeCustomerSignUp.js";
import { VERIFICATION_EMAIL_STATUS } from "../constants/CustomerSignUp.constants.js";

// Google is not called from tests: assertRecaptcha has its own test.
vi.mock("../assertRecaptcha.js", () => ({
  RECAPTCHA_SECRETS: [],
  assertRecaptcha: vi.fn(),
}));

const callCompleteCustomerSignUp = functionsTestEnvironment.wrap(
  completeCustomerSignUp,
);

const BUSINESS_ID = "business-123";
const CUSTOMER_ID = "customer-ana";
const INVITATION_TOKEN = "invitation-token-ana";
const INVITED_EMAIL = "ana@example.com";
const MS_PER_DAY = 86_400_000;

const customerReference = (): DocumentReference =>
  firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(BUSINESS_ID)
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(CUSTOMER_ID);

const invitationReference = (): DocumentReference =>
  firestore
    .collection(FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS)
    .doc(hashInvitationToken(INVITATION_TOKEN));

const seedInvitedCustomer = async (
  invitationFields: Readonly<Record<string, unknown>> = {},
): Promise<void> => {
  const now = Date.now();
  await customerReference().set({
    email: INVITED_EMAIL,
    fullName: "Ana Pérez",
    status: CUSTOMER_STATUS.ACTIVE,
    userId: null,
  });
  await invitationReference().set({
    businessId: BUSINESS_ID,
    businessName: "Barbería Sol",
    businessSlug: "barberia-sol",
    createdAt: new Date(now),
    customerId: CUSTOMER_ID,
    email: INVITED_EMAIL,
    expiresAt: new Date(now + 7 * MS_PER_DAY),
    invalidatedAt: null,
    usedAt: null,
    usedByUserId: null,
    ...invitationFields,
  });
};

const signUp = (overrides: Record<string, unknown> = {}): Promise<unknown> =>
  callCompleteCustomerSignUp(
    buildCallableRequest({
      continueUrl: "http://localhost:5173/barberia-sol",
      email: INVITED_EMAIL,
      fullName: "Ana Pérez",
      invitationToken: INVITATION_TOKEN,
      language: "es",
      password: "Emulator-Only-123!",
      phone: "+506 8888-0000",
      recaptchaToken: "recaptcha-token",
      ...overrides,
    }),
  );

const countAuthUsers = async (): Promise<number> =>
  (await auth.listUsers()).users.length;

describe("completeCustomerSignUp through an invitation (KAN-97)", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    vi.stubEnv(EMULATOR.ENV_VAR, EMULATOR.FLAG_ENABLED);
    vi.mocked(assertRecaptcha).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("AC-KAN-97-02: links the new account to the customer record and marks the invitation used", async () => {
    await seedInvitedCustomer();

    await expect(signUp()).resolves.toMatchObject({
      verificationEmail: expect.any(String),
    });

    const userRecord = await auth.getUserByEmail(INVITED_EMAIL);
    const customerData = (await customerReference().get()).data();
    const invitationData = (await invitationReference().get()).data();
    expect(customerData?.userId).toBe(userRecord.uid);
    expect(customerData?.updatedAt).toBeDefined();
    expect(invitationData?.usedByUserId).toBe(userRecord.uid);
    expect(invitationData?.usedAt).not.toBeNull();
  });

  it("an invalid invitation creates no account and answers invitationInvalid", async () => {
    await seedInvitedCustomer({ expiresAt: new Date(Date.now() - 1000) });

    const failure = await captureHttpsError(signUp());

    expect(failure.code).toBe("failed-precondition");
    expect(readErrorReason(failure)).toBe(
      CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID,
    );
    expect(await countAuthUsers()).toBe(0);
  });

  it("D5: another email than the invited one creates no account", async () => {
    await seedInvitedCustomer();

    const failure = await captureHttpsError(
      signUp({ email: "otra@example.com" }),
    );

    expect(failure.code).toBe("invalid-argument");
    expect(readErrorReason(failure)).toBe(
      CUSTOMER_INVITATION_ERROR_REASON.EMAIL_MISMATCH,
    );
    expect(await countAuthUsers()).toBe(0);
  });

  it("AS-5: the invited email matches whatever its case", async () => {
    await seedInvitedCustomer();

    await signUp({ email: "  Ana@Example.COM " });

    const userRecord = await auth.getUserByEmail(INVITED_EMAIL);
    expect((await customerReference().get()).data()?.userId).toBe(
      userRecord.uid,
    );
  });

  it("D6 / AS-4: an email that already has an account gets the same answer and is not linked", async () => {
    await seedInvitedCustomer();
    await auth.createUser({
      email: INVITED_EMAIL,
      password: "Existing-Only-123!",
    });

    await expect(signUp()).resolves.toEqual({
      verificationEmail: VERIFICATION_EMAIL_STATUS.SENT,
    });

    expect((await customerReference().get()).data()?.userId).toBeNull();
    expect((await invitationReference().get()).data()?.usedAt).toBeNull();
  });

  it("D4: if the link fails after the account exists, the account stays unlinked", async () => {
    await seedInvitedCustomer();
    vi.spyOn(firestore, "runTransaction").mockRejectedValueOnce(
      new Error("firestore down"),
    );

    await expect(signUp()).resolves.toMatchObject({
      verificationEmail: expect.any(String),
    });

    expect(await countAuthUsers()).toBe(1);
    expect((await customerReference().get()).data()?.userId).toBeNull();
  });

  it("without a token nothing is linked (KAN-123 stays the same)", async () => {
    await seedInvitedCustomer();

    await signUp({ invitationToken: undefined });

    expect((await customerReference().get()).data()?.userId).toBeNull();
  });
});
