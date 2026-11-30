import type { DocumentReference, Firestore } from "firebase-admin/firestore";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  hashInvitationToken,
  readTimestampMillis,
} from "../../collaborators/utils/collaboratorHelpers.js";
import { CallableFailure } from "../../shared/CallableFailure.js";
import { COLLABORATOR_PERMISSION } from "../../shared/constants/CollaboratorPermission.constants.js";
import { COLLABORATOR_STATUS } from "../../shared/constants/CollaboratorStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { LANGUAGE } from "../../shared/constants/Language.constants.js";
import { USER_ROLE } from "../../shared/constants/UserRole.constants.js";
import { firestore } from "../../shared/firebaseAdmin.js";
import {
  assertEmulatorsRunning,
  buildAuthenticatedCallableRequest,
  buildCallableRequest,
  captureHttpsError,
  clearEmulators,
  functionsTestEnvironment,
  readErrorReason,
} from "../../shared/tests/emulatorTestHelpers.js";
import { readRepositoryRootFirestore } from "../../shared/tests/repositoryRootFirestore.js";
import { CUSTOMER_INVITATION } from "../constants/CustomerInvitation.constants.js";
import { INVITE_CUSTOMER_ERROR_REASON } from "../constants/InviteCustomerError.constants.js";
import { handleInviteCustomer } from "../handlers/handleInviteCustomer.js";
import { inviteCustomer } from "../inviteCustomer.js";
import type {
  CustomerInvitationEmail,
  InviteCustomerPayload,
  InviteCustomerResponse,
  SendCustomerInvitationEmail,
} from "../models/InviteCustomer.mutation.js";

const callInviteCustomer = functionsTestEnvironment.wrap(inviteCustomer);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";

const TEST_BUSINESS_ID = "business-123";
const OTHER_BUSINESS_ID = "business-999";
const TEST_CUSTOMER_ID = "customer-1";
const TEST_COLLABORATOR_ID = "collaborator-1";
const OWNER_USER_ID = "owner-uid";
const NOW = new Date("2026-11-30T15:00:00.000Z");
const ONE_HOUR_MS = 3_600_000;

const PROMISE_STATUS = Object.freeze({
  FULFILLED: "fulfilled",
  REJECTED: "rejected",
} as const);

const OWNER_CALLER = Object.freeze({
  role: USER_ROLE.SUBSCRIBER,
  uid: OWNER_USER_ID,
});

const OWNER_AUTH = Object.freeze({
  token: { businessId: TEST_BUSINESS_ID, role: USER_ROLE.SUBSCRIBER },
  uid: OWNER_USER_ID,
});

const COLLABORATOR_AUTH = Object.freeze({
  token: {
    businessId: TEST_BUSINESS_ID,
    collaboratorId: TEST_COLLABORATOR_ID,
    role: USER_ROLE.COLLABORATOR,
  },
  uid: "collaborator-uid",
});

const VALID_PAYLOAD: InviteCustomerPayload = Object.freeze({
  businessId: TEST_BUSINESS_ID,
  customerId: TEST_CUSTOMER_ID,
});

const businessReference = (): DocumentReference =>
  firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).doc(TEST_BUSINESS_ID);

const customerReference = (): DocumentReference =>
  businessReference()
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(TEST_CUSTOMER_ID);

const invitationReference = (invitationToken: string): DocumentReference =>
  firestore
    .collection(FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS)
    .doc(hashInvitationToken(invitationToken));

const seedCustomer = async (
  fields: Readonly<Record<string, unknown>> = {},
): Promise<void> => {
  await customerReference().set({
    email: "Ana@Example.com",
    fullName: "Ana Pérez",
    phone: "+506 8888-2222",
    status: CUSTOMER_STATUS.ACTIVE,
    userId: null,
    ...fields,
  });
};

/** A sender that records each email and answers the given result. */
const createRecordingSender = (
  isSent = true,
): {
  readonly sendInvitationEmail: SendCustomerInvitationEmail;
  readonly sentInvitations: CustomerInvitationEmail[];
} => {
  const sentInvitations: CustomerInvitationEmail[] = [];
  return {
    sendInvitationEmail: async (invitation): Promise<boolean> => {
      sentInvitations.push(invitation);
      return isSent;
    },
    sentInvitations,
  };
};

const inviteAsOwner = (
  sendInvitationEmail?: SendCustomerInvitationEmail,
  options: {
    readonly now?: Date;
    readonly payload?: unknown;
    readonly testFirestore?: Firestore;
  } = {},
): Promise<InviteCustomerResponse> =>
  handleInviteCustomer({
    caller: OWNER_CALLER,
    firestore: options.testFirestore ?? firestore,
    now: options.now ?? NOW,
    payload: options.payload ?? VALID_PAYLOAD,
    sendInvitationEmail,
  });

const captureFailure = async (
  pendingCall: Promise<unknown>,
): Promise<CallableFailure> => {
  try {
    await pendingCall;
  } catch (error) {
    if (error instanceof CallableFailure) return error;
    throw error;
  }
  throw new Error("Expected the call to fail with a CallableFailure");
};

const readFailureReason = (failure: CallableFailure): unknown =>
  failure.details?.reason;

const readInvitedAtMillis = async (): Promise<unknown> =>
  readTimestampMillis((await customerReference().get()).data()?.invitedAt);

const listInvitations = async (): Promise<readonly Record<string, unknown>[]> =>
  (
    await firestore.collection(FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS).get()
  ).docs.map((invitationDocument) => invitationDocument.data());

describe("inviteCustomer (KAN-97)", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({
      name: "Barbería <Sol>",
      ownerUserId: OWNER_USER_ID,
      slug: "barberia-sol",
      status: "active",
    });
    await firestore
      .collection(FIRESTORE_COLLECTION.USERS)
      .doc(OWNER_USER_ID)
      .set({ language: LANGUAGE.ES });
  });

  it("AC-KAN-97-01: stores the invitation by the hash of its token, sets invitedAt and sends the email", async () => {
    await seedCustomer();
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    const response = await inviteAsOwner(sendInvitationEmail);

    expect(response).toEqual({
      customerId: TEST_CUSTOMER_ID,
      invitedAt: NOW.toISOString(),
    });
    expect(await readInvitedAtMillis()).toBe(NOW.getTime());
    expect(sentInvitations).toEqual([
      {
        businessName: "Barbería <Sol>",
        businessSlug: "barberia-sol",
        email: "ana@example.com",
        fullName: "Ana Pérez",
        invitationToken: expect.any(String) as string,
        language: LANGUAGE.ES,
      },
    ]);

    // Only the hash is stored: the token itself is never a document id.
    const invitationToken = sentInvitations[0]!.invitationToken;
    const invitationSnapshot = await invitationReference(invitationToken).get();
    expect(invitationSnapshot.data()).toMatchObject({
      businessId: TEST_BUSINESS_ID,
      businessName: "Barbería <Sol>",
      businessSlug: "barberia-sol",
      customerId: TEST_CUSTOMER_ID,
      email: "ana@example.com",
      invalidatedAt: null,
      usedAt: null,
      usedByUserId: null,
    });
    expect(readTimestampMillis(invitationSnapshot.data()?.expiresAt)).toBe(
      NOW.getTime() + CUSTOMER_INVITATION.EXPIRY_MS,
    );
    expect(
      (
        await firestore
          .collection(FIRESTORE_COLLECTION.CUSTOMER_INVITATIONS)
          .doc(invitationToken)
          .get()
      ).exists,
    ).toBe(false);
  });

  it("AS-10: writes the email in the language of the business owner", async () => {
    await seedCustomer();
    await firestore
      .collection(FIRESTORE_COLLECTION.USERS)
      .doc(OWNER_USER_ID)
      .set({ language: LANGUAGE.EN });
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    await inviteAsOwner(sendInvitationEmail);

    expect(sentInvitations[0]?.language).toBe(LANGUAGE.EN);
  });

  it("AC-KAN-97-01: runs with the Firestore of the Vercel dispatcher (Q8)", async () => {
    await seedCustomer();
    const { sendInvitationEmail } = createRecordingSender();

    await inviteAsOwner(sendInvitationEmail, {
      testFirestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
    });

    expect(await readInvitedAtMillis()).toBe(NOW.getTime());
  });

  it("AC-KAN-97-03: rejects a customer without an email and sends nothing", async () => {
    await seedCustomer({ email: null });
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    const failure = await captureFailure(inviteAsOwner(sendInvitationEmail));

    expect(failure.code).toBe("failed-precondition");
    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.EMAIL_REQUIRED,
    );
    expect(sentInvitations).toHaveLength(0);
    expect(await listInvitations()).toHaveLength(0);
  });

  it("AC-KAN-97-04: rejects a customer who already has an account", async () => {
    await seedCustomer({ userId: "customer-uid" });

    const failure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail),
    );

    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.ALREADY_REGISTERED,
    );
  });

  it("AC-KAN-97-05: rejects an inactive or suspended business and sends nothing", async () => {
    await seedCustomer();
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    for (const status of ["inactive", "suspended"]) {
      await businessReference().update({ status });
      const failure = await captureFailure(inviteAsOwner(sendInvitationEmail));
      expect(failure.code).toBe("failed-precondition");
      expect(readFailureReason(failure)).toBe(
        INVITE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
      );
    }
    expect(sentInvitations).toHaveLength(0);
    expect(await readInvitedAtMillis()).toBeNull();
  });

  it("AC-KAN-97-06: when the email fails, invitedAt keeps its previous value and the new link is invalidated", async () => {
    const previousInvitedAt = new Date(NOW.getTime() - 48 * ONE_HOUR_MS);
    await seedCustomer({ invitedAt: previousInvitedAt });
    const { sendInvitationEmail, sentInvitations } =
      createRecordingSender(false);

    const failure = await captureFailure(inviteAsOwner(sendInvitationEmail));

    expect(failure.code).toBe("unavailable");
    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT,
    );
    expect(await readInvitedAtMillis()).toBe(previousInvitedAt.getTime());
    const failedInvitation = await invitationReference(
      sentInvitations[0]!.invitationToken,
    ).get();
    expect(failedInvitation.data()?.invalidatedAt).not.toBeNull();
  });

  it("AC-KAN-97-06, D8: when a resend fails, the previous link works again", async () => {
    await seedCustomer();
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();
    await inviteAsOwner(sendInvitationEmail);
    const laterNow = new Date(
      NOW.getTime() + CUSTOMER_INVITATION.RESEND_COOLDOWN_MS,
    );

    const failure = await captureFailure(
      inviteAsOwner(createRecordingSender(false).sendInvitationEmail, {
        now: laterNow,
      }),
    );

    expect(failure.code).toBe("unavailable");
    const previousInvitation = await invitationReference(
      sentInvitations[0]!.invitationToken,
    ).get();
    expect(previousInvitation.data()?.invalidatedAt).toBeNull();
    expect(await readInvitedAtMillis()).toBe(NOW.getTime());
  });

  it("AC-KAN-97-06: without email credentials the invitation fails and invitedAt stays empty", async () => {
    await seedCustomer();

    const failure = await captureFailure(inviteAsOwner(undefined));

    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT,
    );
    expect(await readInvitedAtMillis()).toBeNull();
    const [onlyInvitation] = await listInvitations();
    expect(onlyInvitation?.invalidatedAt).not.toBeNull();
  });

  it("AC-KAN-97-07: rejects a new invitation within 24 hours with the seconds left", async () => {
    await seedCustomer({ invitedAt: new Date(NOW.getTime() - ONE_HOUR_MS) });
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    const failure = await captureFailure(inviteAsOwner(sendInvitationEmail));

    expect(failure.code).toBe("resource-exhausted");
    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.TOO_SOON,
    );
    expect(failure.details?.retryAfterSeconds).toBe(23 * 3600);
    expect(sentInvitations).toHaveLength(0);
  });

  it("AS-12, D8: after 24 hours a new invitation is sent and the previous link stops working", async () => {
    await seedCustomer();
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();
    await inviteAsOwner(sendInvitationEmail);
    const laterNow = new Date(
      NOW.getTime() + CUSTOMER_INVITATION.RESEND_COOLDOWN_MS,
    );

    await inviteAsOwner(sendInvitationEmail, { now: laterNow });

    expect(sentInvitations).toHaveLength(2);
    const [firstEmail, secondEmail] = sentInvitations;
    const firstInvitation = await invitationReference(
      firstEmail!.invitationToken,
    ).get();
    const secondInvitation = await invitationReference(
      secondEmail!.invitationToken,
    ).get();
    expect(readTimestampMillis(firstInvitation.data()?.invalidatedAt)).toBe(
      laterNow.getTime(),
    );
    expect(secondInvitation.data()?.invalidatedAt).toBeNull();
    expect(await readInvitedAtMillis()).toBe(laterNow.getTime());
  });

  it("AC-KAN-97-07: two invitations racing send one email", async () => {
    await seedCustomer();
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    const results = await Promise.allSettled([
      inviteAsOwner(sendInvitationEmail),
      inviteAsOwner(sendInvitationEmail),
    ]);

    expect(
      results.filter((result) => result.status === PROMISE_STATUS.FULFILLED),
    ).toHaveLength(1);
    const rejected = results.find(
      (result) => result.status === PROMISE_STATUS.REJECTED,
    );
    expect(
      rejected?.status === PROMISE_STATUS.REJECTED &&
        readFailureReason(rejected.reason as CallableFailure),
    ).toBe(INVITE_CUSTOMER_ERROR_REASON.TOO_SOON);
    expect(sentInvitations).toHaveLength(1);
  });

  it("AC-KAN-97-08: rejects a blocked customer", async () => {
    await seedCustomer({ status: CUSTOMER_STATUS.BLOCKED });

    const failure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail),
    );

    expect(readFailureReason(failure)).toBe(
      INVITE_CUSTOMER_ERROR_REASON.CUSTOMER_BLOCKED,
    );
  });

  it("rejects a customer that does not exist or was anonymized with not-found", async () => {
    const missingFailure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail),
    );
    await seedCustomer({ anonymizedAt: NOW });
    const anonymizedFailure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail),
    );

    expect(missingFailure.code).toBe("not-found");
    expect(anonymizedFailure.code).toBe("not-found");
  });

  it("rejects a business that does not exist with not-found", async () => {
    await seedCustomer();
    await businessReference().delete();

    const failure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail),
    );

    expect(failure.code).toBe("not-found");
  });

  it("rejects a business without a slug, so the link never points to another host", async () => {
    await seedCustomer();
    await businessReference().update({ slug: "" });
    const { sendInvitationEmail, sentInvitations } = createRecordingSender();

    const failure = await captureFailure(inviteAsOwner(sendInvitationEmail));

    expect(failure.code).toBe("failed-precondition");
    expect(sentInvitations).toHaveLength(0);
    expect(await listInvitations()).toHaveLength(0);
    expect(await readInvitedAtMillis()).toBeNull();
  });

  it("rejects an invalid payload with invalid-argument", async () => {
    const failure = await captureFailure(
      inviteAsOwner(createRecordingSender().sendInvitationEmail, {
        payload: { businessId: TEST_BUSINESS_ID },
      }),
    );

    expect(failure.code).toBe("invalid-argument");
  });

  it("rejects a call without a caller with unauthenticated", async () => {
    const failure = await captureFailure(
      handleInviteCustomer({
        caller: null,
        firestore,
        now: NOW,
        payload: VALID_PAYLOAD,
      }),
    );

    expect(failure.code).toBe("unauthenticated");
  });

  describe("callable permission check", () => {
    beforeEach(async () => {
      await seedCustomer();
    });

    const seedCollaborator = async (
      permissions: readonly string[],
    ): Promise<void> => {
      await businessReference()
        .collection(FIRESTORE_COLLECTION.COLLABORATORS)
        .doc(TEST_COLLABORATOR_ID)
        .set({ permissions, status: COLLABORATOR_STATUS.ACTIVE });
    };

    it("lets the owner and a collaborator with manage_customers through (the emulator has no email, so it ends in emailNotSent)", async () => {
      await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS]);

      const ownerError = await captureHttpsError(
        callInviteCustomer(
          buildAuthenticatedCallableRequest(VALID_PAYLOAD, OWNER_AUTH),
        ),
      );
      await customerReference().update({ invitedAt: null });
      const collaboratorError = await captureHttpsError(
        callInviteCustomer(
          buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
        ),
      );

      expect(readErrorReason(ownerError)).toBe(
        INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT,
      );
      expect(readErrorReason(collaboratorError)).toBe(
        INVITE_CUSTOMER_ERROR_REASON.EMAIL_NOT_SENT,
      );
    });

    it("rejects a collaborator without manage_customers with permission-denied", async () => {
      await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_BOOKINGS]);

      const error = await captureHttpsError(
        callInviteCustomer(
          buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
        ),
      );

      expect(error.code).toBe("permission-denied");
    });

    it("rejects the owner of another business with permission-denied", async () => {
      const error = await captureHttpsError(
        callInviteCustomer(
          buildAuthenticatedCallableRequest(VALID_PAYLOAD, {
            token: {
              businessId: OTHER_BUSINESS_ID,
              role: USER_ROLE.SUBSCRIBER,
            },
            uid: "other-owner",
          }),
        ),
      );

      expect(error.code).toBe("permission-denied");
    });

    it("rejects a visitor with unauthenticated", async () => {
      const error = await captureHttpsError(
        callInviteCustomer(buildCallableRequest(VALID_PAYLOAD)),
      );

      expect(error.code).toBe("unauthenticated");
    });
  });
});
