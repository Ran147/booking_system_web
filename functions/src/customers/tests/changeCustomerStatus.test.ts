import type { DocumentData, DocumentReference } from "firebase-admin/firestore";
import type { HttpsError } from "firebase-functions/v2/https";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { COLLABORATOR_PERMISSION } from "../../shared/constants/CollaboratorPermission.constants.js";
import { COLLABORATOR_STATUS } from "../../shared/constants/CollaboratorStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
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
import type { NullableUndefined } from "../../shared/types/Nullable.js";
import { changeCustomerStatus } from "../changeCustomerStatus.js";
import { CHANGE_CUSTOMER_STATUS_ERROR_REASON } from "../constants/ChangeCustomerStatusError.constants.js";
import { handleChangeCustomerStatus } from "../handlers/handleChangeCustomerStatus.js";
import type {
  ChangeCustomerStatusPayload,
  ChangeCustomerStatusResponse,
} from "../models/ChangeCustomerStatus.mutation.js";

const callChangeCustomerStatus =
  functionsTestEnvironment.wrap(changeCustomerStatus);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";

const TEST_BUSINESS_ID = "business-123";
const OTHER_BUSINESS_ID = "business-999";
const TEST_CUSTOMER_ID = "customer-ana";
const TEST_COLLABORATOR_ID = "collaborator-1";
const CUSTOMER_USER_ID = "customer-user";

const PROMISE_STATUS = Object.freeze({
  FULFILLED: "fulfilled",
  REJECTED: "rejected",
} as const);

const OWNER_AUTH = Object.freeze({
  token: { businessId: TEST_BUSINESS_ID, role: USER_ROLE.SUBSCRIBER },
  uid: "owner-uid",
});

const COLLABORATOR_AUTH = Object.freeze({
  token: {
    businessId: TEST_BUSINESS_ID,
    collaboratorId: TEST_COLLABORATOR_ID,
    role: USER_ROLE.COLLABORATOR,
  },
  uid: "collaborator-uid",
});

const VALID_PAYLOAD: ChangeCustomerStatusPayload = Object.freeze({
  businessId: TEST_BUSINESS_ID,
  customerId: TEST_CUSTOMER_ID,
  note: "  No se presentó tres veces  ",
  status: CUSTOMER_STATUS.BLOCKED,
});

const businessReference = (businessId = TEST_BUSINESS_ID): DocumentReference =>
  firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).doc(businessId);

const customerReference = (businessId = TEST_BUSINESS_ID): DocumentReference =>
  businessReference(businessId)
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(TEST_CUSTOMER_ID);

const readCustomer = async (): Promise<NullableUndefined<DocumentData>> =>
  (await customerReference().get()).data();

const blockAsOwner = (
  payload: ChangeCustomerStatusPayload = VALID_PAYLOAD,
): Promise<ChangeCustomerStatusResponse> =>
  callChangeCustomerStatus(
    buildAuthenticatedCallableRequest(payload, OWNER_AUTH),
  );

const seedCollaborator = async (
  permissions: readonly string[],
): Promise<void> => {
  await businessReference()
    .collection(FIRESTORE_COLLECTION.COLLABORATORS)
    .doc(TEST_COLLABORATOR_ID)
    .set({ permissions, status: COLLABORATOR_STATUS.ACTIVE });
};

describe("changeCustomerStatus (KAN-93)", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({ name: "Barbería", status: "active" });
    await customerReference().set({
      fullName: "Ana Pérez",
      phone: "+506 8888-2222",
      status: CUSTOMER_STATUS.ACTIVE,
      userId: CUSTOMER_USER_ID,
    });
  });

  it("AC-KAN-93-01: blocks the customer and stores the trimmed note, the date and who did it", async () => {
    const response = await blockAsOwner();

    expect(response).toEqual({
      customerId: TEST_CUSTOMER_ID,
      status: CUSTOMER_STATUS.BLOCKED,
    });
    const customer = await readCustomer();
    expect(customer?.status).toBe(CUSTOMER_STATUS.BLOCKED);
    expect(customer?.statusHistory).toHaveLength(1);
    expect(customer?.statusHistory[0]).toMatchObject({
      changedBy: OWNER_AUTH.uid,
      note: "No se presentó tres veces",
      status: CUSTOMER_STATUS.BLOCKED,
    });
    expect(customer?.statusHistory[0].changedAt).toBeDefined();
  });

  it("AC-KAN-93-01: keeps the previous entries of the status history", async () => {
    const previousEntry = {
      changedAt: new Date("2026-10-01T15:00:00Z"),
      changedBy: OWNER_AUTH.uid,
      note: "Bloqueo anterior",
      status: CUSTOMER_STATUS.BLOCKED,
    };
    await customerReference().update({ statusHistory: [previousEntry] });

    await blockAsOwner();

    const customer = await readCustomer();
    expect(customer?.statusHistory).toHaveLength(2);
    expect(customer?.statusHistory[0].note).toBe("Bloqueo anterior");
  });

  it("AC-KAN-93-01: a collaborator with manage_customers can block", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS]);

    await callChangeCustomerStatus(
      buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
    );

    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.BLOCKED);
  });

  it("AC-KAN-93-01: blocks with the Firestore of the Vercel dispatcher (Q8)", async () => {
    await handleChangeCustomerStatus({
      caller: { role: USER_ROLE.SUBSCRIBER, uid: OWNER_AUTH.uid },
      firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
      now: new Date(),
      payload: VALID_PAYLOAD,
    });

    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.BLOCKED);
  });

  it("rejects a collaborator without manage_customers with permission-denied", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_BOOKINGS]);

    const error = await captureHttpsError(
      callChangeCustomerStatus(
        buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
      ),
    );

    expect(error.code).toBe("permission-denied");
    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.ACTIVE);
  });

  it("rejects the owner of another business with permission-denied", async () => {
    const error = await captureHttpsError(
      blockAsOwner({ ...VALID_PAYLOAD, businessId: OTHER_BUSINESS_ID }),
    );

    expect(error.code).toBe("permission-denied");
  });

  it("rejects a visitor with unauthenticated", async () => {
    const error = await captureHttpsError(
      callChangeCustomerStatus(buildCallableRequest(VALID_PAYLOAD)),
    );

    expect(error.code).toBe("unauthenticated");
  });

  it.each([
    ["an empty note", { note: "   " }],
    ["a note longer than 1000 characters", { note: "a".repeat(1001) }],
    ["a status other than blocked or active", { status: "deleted" }],
  ])(
    "AC-KAN-93-03: rejects %s with invalid-argument and keeps the customer active",
    async (_case, override) => {
      const error = await captureHttpsError(
        blockAsOwner({
          ...VALID_PAYLOAD,
          ...override,
        } as ChangeCustomerStatusPayload),
      );

      expect(error.code).toBe("invalid-argument");
      expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.ACTIVE);
    },
  );

  it.each(["inactive", "suspended"])(
    "AC-KAN-93-04: rejects a %s business with businessReadOnly",
    async (status) => {
      await businessReference().update({ status });

      const error = await captureHttpsError(blockAsOwner());

      expect(error.code).toBe("failed-precondition");
      expect(readErrorReason(error)).toBe(
        CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY,
      );
      expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.ACTIVE);
    },
  );

  it("rejects a customer that does not exist with not-found", async () => {
    await customerReference().delete();

    const error = await captureHttpsError(blockAsOwner());

    expect(error.code).toBe("not-found");
  });

  it("rejects a customer already blocked with invalidTransition", async () => {
    await blockAsOwner();

    const error = await captureHttpsError(blockAsOwner());

    expect(error.code).toBe("failed-precondition");
    expect(readErrorReason(error)).toBe(
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION,
    );
    expect((await readCustomer())?.statusHistory).toHaveLength(1);
  });

  it("two people blocking at once store one change", async () => {
    const results = await Promise.allSettled([blockAsOwner(), blockAsOwner()]);

    const rejected = results.filter(
      (result): result is PromiseRejectedResult =>
        result.status === PROMISE_STATUS.REJECTED,
    );
    expect(
      results.filter((result) => result.status === PROMISE_STATUS.FULFILLED),
    ).toHaveLength(1);
    expect((rejected[0].reason as HttpsError).code).toBe("failed-precondition");
    expect((await readCustomer())?.statusHistory).toHaveLength(1);
  });

  it("AC-KAN-93-02 / AC-KAN-93-07: changes only this business's record, not its bookings, the User or other businesses", async () => {
    const bookingReference = businessReference()
      .collection(FIRESTORE_COLLECTION.BOOKINGS)
      .doc("booking-1");
    await bookingReference.set({
      customerId: TEST_CUSTOMER_ID,
      status: "confirmed",
    });
    const userReference = firestore
      .collection(FIRESTORE_COLLECTION.USERS)
      .doc(CUSTOMER_USER_ID);
    await userReference.set({
      fullName: "Ana Pérez",
      role: USER_ROLE.CUSTOMER,
    });
    await businessReference(OTHER_BUSINESS_ID).set({ status: "active" });
    await customerReference(OTHER_BUSINESS_ID).set({
      status: CUSTOMER_STATUS.ACTIVE,
      userId: CUSTOMER_USER_ID,
    });

    await blockAsOwner();

    expect((await bookingReference.get()).data()?.status).toBe("confirmed");
    expect((await userReference.get()).data()).toEqual({
      fullName: "Ana Pérez",
      role: USER_ROLE.CUSTOMER,
    });
    expect(
      (await customerReference(OTHER_BUSINESS_ID).get()).data()?.status,
    ).toBe(CUSTOMER_STATUS.ACTIVE);
  });
});

describe("changeCustomerStatus: unblock (KAN-94)", () => {
  const UNBLOCK_PAYLOAD: ChangeCustomerStatusPayload = Object.freeze({
    ...VALID_PAYLOAD,
    note: "  Habló con nosotros y se comprometió  ",
    status: CUSTOMER_STATUS.ACTIVE,
  });

  const unblockAsOwner = (
    payload: ChangeCustomerStatusPayload = UNBLOCK_PAYLOAD,
  ): Promise<ChangeCustomerStatusResponse> => blockAsOwner(payload);

  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({ name: "Barbería", status: "active" });
    await customerReference().set({
      fullName: "Ana Pérez",
      phone: "+506 8888-2222",
      status: CUSTOMER_STATUS.ACTIVE,
      userId: CUSTOMER_USER_ID,
    });
    await blockAsOwner();
  });

  it("AC-KAN-94-01 / AC-KAN-94-05: unblocks and appends the trimmed note after the block", async () => {
    const response = await unblockAsOwner();

    expect(response).toEqual({
      customerId: TEST_CUSTOMER_ID,
      status: CUSTOMER_STATUS.ACTIVE,
    });
    const customer = await readCustomer();
    expect(customer?.status).toBe(CUSTOMER_STATUS.ACTIVE);
    expect(customer?.statusHistory).toHaveLength(2);
    expect(customer?.statusHistory[0]).toMatchObject({
      note: "No se presentó tres veces",
      status: CUSTOMER_STATUS.BLOCKED,
    });
    expect(customer?.statusHistory[1]).toMatchObject({
      changedBy: OWNER_AUTH.uid,
      note: "Habló con nosotros y se comprometió",
      status: CUSTOMER_STATUS.ACTIVE,
    });
    expect(customer?.statusHistory[1].changedAt).toBeDefined();
  });

  it("AC-KAN-94-01: a collaborator with manage_customers can unblock", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS]);

    await callChangeCustomerStatus(
      buildAuthenticatedCallableRequest(UNBLOCK_PAYLOAD, COLLABORATOR_AUTH),
    );

    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.ACTIVE);
  });

  it("AC-KAN-94-01: unblocks with the Firestore of the Vercel dispatcher (Q8)", async () => {
    await handleChangeCustomerStatus({
      caller: { role: USER_ROLE.SUBSCRIBER, uid: OWNER_AUTH.uid },
      firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
      now: new Date(),
      payload: UNBLOCK_PAYLOAD,
    });

    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.ACTIVE);
  });

  it.each([
    ["an empty note", { note: "   " }],
    ["a note longer than 1000 characters", { note: "a".repeat(1001) }],
  ])(
    "AC-KAN-94-02: rejects %s with invalid-argument and keeps the customer blocked",
    async (_case, override) => {
      const error = await captureHttpsError(
        unblockAsOwner({ ...UNBLOCK_PAYLOAD, ...override }),
      );

      expect(error.code).toBe("invalid-argument");
      expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.BLOCKED);
    },
  );

  it.each(["inactive", "suspended"])(
    "AC-KAN-94-03: rejects a %s business with businessReadOnly",
    async (status) => {
      await businessReference().update({ status });

      const error = await captureHttpsError(unblockAsOwner());

      expect(readErrorReason(error)).toBe(
        CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY,
      );
      expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.BLOCKED);
    },
  );

  it("rejects a collaborator without manage_customers with permission-denied", async () => {
    await seedCollaborator([]);

    const error = await captureHttpsError(
      callChangeCustomerStatus(
        buildAuthenticatedCallableRequest(UNBLOCK_PAYLOAD, COLLABORATOR_AUTH),
      ),
    );

    expect(error.code).toBe("permission-denied");
    expect((await readCustomer())?.status).toBe(CUSTOMER_STATUS.BLOCKED);
  });

  it("rejects a customer already active with invalidTransition", async () => {
    await unblockAsOwner();

    const error = await captureHttpsError(unblockAsOwner());

    expect(error.code).toBe("failed-precondition");
    expect(readErrorReason(error)).toBe(
      CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION,
    );
    expect((await readCustomer())?.statusHistory).toHaveLength(2);
  });
});
