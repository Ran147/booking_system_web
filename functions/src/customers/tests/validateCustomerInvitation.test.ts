import type { DocumentReference } from "firebase-admin/firestore";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hashInvitationToken } from "../../collaborators/utils/collaboratorHelpers.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { firestore } from "../../shared/firebaseAdmin.js";
import {
  assertEmulatorsRunning,
  buildCallableRequest,
  captureHttpsError,
  clearEmulators,
  functionsTestEnvironment,
  readErrorReason,
} from "../../shared/tests/emulatorTestHelpers.js";
import { readRepositoryRootFirestore } from "../../shared/tests/repositoryRootFirestore.js";
import { CUSTOMER_INVITATION_ERROR_REASON } from "../constants/CustomerInvitationError.constants.js";
import { handleValidateCustomerInvitation } from "../handlers/handleValidateCustomerInvitation.js";
import { linkInvitedCustomer } from "../utils/customerInvitationAccess.js";
import { validateCustomerInvitation } from "../validateCustomerInvitation.js";

const callValidateCustomerInvitation = functionsTestEnvironment.wrap(
  validateCustomerInvitation,
);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";
const BUSINESS_ID = "business-123";
const CUSTOMER_ID = "customer-ana";
const INVITATION_TOKEN = "invitation-token-ana";
const INVITED_EMAIL = "ana@example.com";
const MS_PER_DAY = 86_400_000;
// Two transactions on the same invitation wait on the emulator's locks: the
// loser gets ABORTED and the SDK retries it with backoff, which can take
// longer than Vitest's default 5 s (as in KAN-144). The outcome is the same.
const CONCURRENT_LINK_TIMEOUT_MS = 20_000;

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

const seedCustomer = async (
  fields: Readonly<Record<string, unknown>> = {},
): Promise<void> => {
  await customerReference().set({
    email: INVITED_EMAIL,
    fullName: "Ana Pérez",
    status: CUSTOMER_STATUS.ACTIVE,
    userId: null,
    ...fields,
  });
};

const seedInvitation = async (
  fields: Readonly<Record<string, unknown>> = {},
): Promise<void> => {
  const now = Date.now();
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
    ...fields,
  });
};

const validate = (
  invitationToken: unknown = INVITATION_TOKEN,
): Promise<unknown> =>
  callValidateCustomerInvitation(buildCallableRequest({ invitationToken }));

const expectInvitationInvalid = async (): Promise<void> => {
  const failure = await captureHttpsError(validate());
  expect(failure.code).toBe("failed-precondition");
  expect(readErrorReason(failure)).toBe(
    CUSTOMER_INVITATION_ERROR_REASON.INVITATION_INVALID,
  );
};

describe("validateCustomerInvitation (KAN-97)", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await seedCustomer();
  });

  it("AC-KAN-97-02: a valid link answers the business and the invited email", async () => {
    await seedInvitation();

    await expect(validate()).resolves.toEqual({
      businessName: "Barbería Sol",
      businessSlug: "barberia-sol",
      email: INVITED_EMAIL,
    });
  });

  it("Q8: answers the same with the Firestore of the Vercel dispatcher", async () => {
    await seedInvitation();

    await expect(
      handleValidateCustomerInvitation({
        caller: null,
        firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
        now: new Date(),
        payload: { invitationToken: INVITATION_TOKEN },
      }),
    ).resolves.toMatchObject({ email: INVITED_EMAIL });
  });

  it("AS-11: an expired link answers invitationInvalid", async () => {
    await seedInvitation({ expiresAt: new Date(Date.now() - 1000) });

    await expectInvitationInvalid();
  });

  it("a used link answers invitationInvalid", async () => {
    await seedInvitation({ usedAt: new Date(), usedByUserId: "someone" });

    await expectInvitationInvalid();
  });

  it("D8: an invalidated link answers invitationInvalid", async () => {
    await seedInvitation({ invalidatedAt: new Date() });

    await expectInvitationInvalid();
  });

  it("a customer that already has an account answers invitationInvalid", async () => {
    await seedInvitation();
    await customerReference().update({ userId: "other-user" });

    await expectInvitationInvalid();
  });

  it("an anonymized or deleted customer answers invitationInvalid", async () => {
    await seedInvitation();
    await customerReference().update({ anonymizedAt: new Date() });
    await expectInvitationInvalid();

    await customerReference().delete();
    await expectInvitationInvalid();
  });

  it("an unknown token answers invitationInvalid", async () => {
    await expectInvitationInvalid();
  });

  it("rejects a payload without a token with invalid-argument", async () => {
    const failure = await captureHttpsError(validate(""));

    expect(failure.code).toBe("invalid-argument");
  });

  it(
    "D4: two sign-ups racing for the same link link only one account",
    async () => {
      await seedInvitation();
      const now = new Date();

      const results = await Promise.all([
        linkInvitedCustomer(firestore, INVITATION_TOKEN, "user-1", now),
        linkInvitedCustomer(firestore, INVITATION_TOKEN, "user-2", now),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);
      const customerData = (await customerReference().get()).data();
      const invitationData = (await invitationReference().get()).data();
      expect(["user-1", "user-2"]).toContain(customerData?.userId);
      expect(invitationData?.usedByUserId).toBe(customerData?.userId);
    },
    CONCURRENT_LINK_TIMEOUT_MS,
  );
});
