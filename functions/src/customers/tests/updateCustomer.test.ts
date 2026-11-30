import type {
  CollectionReference,
  DocumentReference,
} from "firebase-admin/firestore";
import type { HttpsError } from "firebase-functions/v2/https";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { buildCustomerSearchFields } from "../../shared/buildCustomerSearchFields.js";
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
import { UPDATE_CUSTOMER_ERROR_REASON } from "../constants/UpdateCustomerError.constants.js";
import { handleUpdateCustomer } from "../handlers/handleUpdateCustomer.js";
import type { UpdateCustomerPayload } from "../models/UpdateCustomer.mutation.js";
import { updateCustomer } from "../updateCustomer.js";

const callUpdateCustomer = functionsTestEnvironment.wrap(updateCustomer);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";
const TEST_BUSINESS_ID = "business-123";
const OTHER_BUSINESS_ID = "business-999";
const TEST_COLLABORATOR_ID = "collaborator-1";
const CUSTOMER_ID = "customer-ana";
const OTHER_CUSTOMER_ID = "customer-luis";
const CUSTOMER_USER_ID = "customer-user";
const ANA_PHONE = "+506 8888-2222";
const ANA_DIGITS = "50688882222";
const NEW_PHONE = "+506 7777-3333";
const NEW_DIGITS = "50677773333";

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

const VALID_PAYLOAD: UpdateCustomerPayload = Object.freeze({
  businessId: TEST_BUSINESS_ID,
  customerId: CUSTOMER_ID,
  email: "  Ana.Perez@Demo.TEST ",
  fullName: "  Ána Pérez Mora ",
  phone: ANA_PHONE,
});

const businessReference = (
  businessId: string = TEST_BUSINESS_ID,
): DocumentReference =>
  firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).doc(businessId);

const customersCollection = (): CollectionReference =>
  businessReference().collection(FIRESTORE_COLLECTION.CUSTOMERS);

const lockReference = (digits: string): DocumentReference =>
  businessReference()
    .collection(FIRESTORE_COLLECTION.CUSTOMER_PHONES)
    .doc(digits);

const readExistingCustomerId = (httpsError: HttpsError): unknown =>
  (httpsError.details as NullableUndefined<{ existingCustomerId?: unknown }>)
    ?.existingCustomerId;

const updateAsOwner = (
  overrides: Partial<UpdateCustomerPayload> = {},
): Promise<unknown> =>
  callUpdateCustomer(
    buildAuthenticatedCallableRequest(
      { ...VALID_PAYLOAD, ...overrides },
      OWNER_AUTH,
    ),
  );

const seedCustomer = async (
  customerId: string,
  phone: string,
  overrides: Record<string, unknown> = {},
): Promise<void> => {
  await customersCollection()
    .doc(customerId)
    .set({
      email: null,
      fullName: "Cliente",
      phone,
      ...buildCustomerSearchFields({ fullName: "Cliente", phone }),
      status: CUSTOMER_STATUS.ACTIVE,
      userId: null,
      ...overrides,
    });
};

const readCustomer = async (
  customerId: string = CUSTOMER_ID,
): Promise<NullableUndefined<Record<string, unknown>>> =>
  (await customersCollection().doc(customerId).get()).data();

describe("updateCustomer", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({ name: "Barbería", status: "active" });
    await seedCustomer(CUSTOMER_ID, ANA_PHONE);
    await lockReference(ANA_DIGITS).set({ customerId: CUSTOMER_ID });
  });

  it("AC-KAN-91-01: saves name, phone and email (lowercase) with the search fields", async () => {
    await updateAsOwner({ phone: NEW_PHONE });

    const customer = await readCustomer();
    expect(customer).toMatchObject({
      email: "ana.perez@demo.test",
      fullName: "Ána Pérez Mora",
      phone: NEW_PHONE,
      searchName: "ana perez mora",
    });
    expect(customer?.searchPhones).toContain("77773333");
    expect(customer?.updatedAt).toBeDefined();
  });

  it("AC-KAN-91-01: moves the phone lock to the new number", async () => {
    await updateAsOwner({ phone: NEW_PHONE });

    expect((await lockReference(ANA_DIGITS).get()).exists).toBe(false);
    expect((await lockReference(NEW_DIGITS).get()).data()?.customerId).toBe(
      CUSTOMER_ID,
    );
  });

  it("AC-KAN-91-01: the same number written another way keeps the lock", async () => {
    await updateAsOwner({ phone: "506 8888 2222" });

    expect((await lockReference(ANA_DIGITS).get()).data()?.customerId).toBe(
      CUSTOMER_ID,
    );
    expect((await readCustomer())?.phone).toBe("506 8888 2222");
  });

  it("AC-KAN-91-01: an empty email is stored as null", async () => {
    await customersCollection().doc(CUSTOMER_ID).update({ email: "a@b.co" });

    await updateAsOwner({ email: null });

    expect((await readCustomer())?.email).toBeNull();
  });

  it("AC-KAN-91-01: a collaborator with manage_customers can edit", async () => {
    await businessReference()
      .collection(FIRESTORE_COLLECTION.COLLABORATORS)
      .doc(TEST_COLLABORATOR_ID)
      .set({
        permissions: [COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS],
        status: COLLABORATOR_STATUS.ACTIVE,
      });

    await callUpdateCustomer(
      buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
    );

    expect((await readCustomer())?.fullName).toBe("Ána Pérez Mora");
  });

  it("AC-KAN-91-01: edits with the Firestore of the Vercel dispatcher (Q8)", async () => {
    await handleUpdateCustomer({
      caller: { role: USER_ROLE.SUBSCRIBER, uid: OWNER_AUTH.uid },
      firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
      now: new Date(),
      payload: { ...VALID_PAYLOAD, phone: NEW_PHONE },
    });

    expect((await readCustomer())?.phone).toBe(NEW_PHONE);
  });

  it("AC-KAN-91-02: only this business's record changes, never the User nor another business", async () => {
    const userReference = firestore
      .collection(FIRESTORE_COLLECTION.USERS)
      .doc(CUSTOMER_USER_ID);
    await userReference.set({ fullName: "Ana", role: USER_ROLE.CUSTOMER });
    await customersCollection()
      .doc(CUSTOMER_ID)
      .update({ userId: CUSTOMER_USER_ID });
    const otherBusinessCustomer = businessReference(OTHER_BUSINESS_ID)
      .collection(FIRESTORE_COLLECTION.CUSTOMERS)
      .doc(CUSTOMER_ID);
    await otherBusinessCustomer.set({ fullName: "Ana", phone: ANA_PHONE });

    await updateAsOwner();

    expect((await userReference.get()).data()?.fullName).toBe("Ana");
    expect((await otherBusinessCustomer.get()).data()?.fullName).toBe("Ana");
    expect((await readCustomer())?.userId).toBe(CUSTOMER_USER_ID);
  });

  it("rejects a phone locked by another customer with duplicatePhone", async () => {
    await lockReference(NEW_DIGITS).set({ customerId: OTHER_CUSTOMER_ID });

    const error = await captureHttpsError(updateAsOwner({ phone: NEW_PHONE }));

    expect(error.code).toBe("already-exists");
    expect(readErrorReason(error)).toBe(
      UPDATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
    );
    expect(readExistingCustomerId(error)).toBe(OTHER_CUSTOMER_ID);
    expect((await readCustomer())?.phone).toBe(ANA_PHONE);
  });

  it("rejects the phone of a customer created by a booking, with or without the country code", async () => {
    await seedCustomer(OTHER_CUSTOMER_ID, "7777-3333");

    const error = await captureHttpsError(updateAsOwner({ phone: NEW_PHONE }));

    expect(error.code).toBe("already-exists");
    expect(readExistingCustomerId(error)).toBe(OTHER_CUSTOMER_ID);
    expect((await lockReference(ANA_DIGITS).get()).exists).toBe(true);
  });

  it("does not delete the old lock when it belongs to another customer", async () => {
    await lockReference(ANA_DIGITS).set({ customerId: OTHER_CUSTOMER_ID });

    await updateAsOwner({ phone: NEW_PHONE });

    expect((await lockReference(ANA_DIGITS).get()).data()?.customerId).toBe(
      OTHER_CUSTOMER_ID,
    );
  });

  it("edits a customer created by a booking, which had no phone", async () => {
    await seedCustomer("booking-customer", "", { phone: null });

    await updateAsOwner({ customerId: "booking-customer", phone: NEW_PHONE });

    expect((await lockReference(NEW_DIGITS).get()).data()?.customerId).toBe(
      "booking-customer",
    );
  });

  it("AC-KAN-91-03: rejects an empty name, a bad phone or a bad email with invalid-argument", async () => {
    for (const override of [
      { fullName: " " },
      { phone: "12-ab" },
      { email: "not-an-email" },
    ]) {
      const error = await captureHttpsError(updateAsOwner(override));
      expect(error.code).toBe("invalid-argument");
    }
    expect((await readCustomer())?.fullName).toBe("Cliente");
  });

  it.each(["inactive", "suspended"])(
    "AC-KAN-91-04: a %s business keeps the record with businessReadOnly",
    async (status) => {
      await businessReference().update({ status });

      const error = await captureHttpsError(updateAsOwner());

      expect(error.code).toBe("failed-precondition");
      expect(readErrorReason(error)).toBe(
        UPDATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
      );
      expect((await readCustomer())?.fullName).toBe("Cliente");
    },
  );

  it("AC-KAN-91-06: an anonymized customer cannot be edited", async () => {
    await customersCollection()
      .doc(CUSTOMER_ID)
      .update({ anonymizedAt: new Date() });

    const error = await captureHttpsError(updateAsOwner());

    expect(error.code).toBe("failed-precondition");
    expect(readErrorReason(error)).toBe(
      UPDATE_CUSTOMER_ERROR_REASON.CUSTOMER_ANONYMIZED,
    );
  });

  it("rejects a customer that does not exist with not-found", async () => {
    const error = await captureHttpsError(
      updateAsOwner({ customerId: "missing" }),
    );

    expect(error.code).toBe("not-found");
  });

  it("rejects the owner of another business with permission-denied", async () => {
    const error = await captureHttpsError(
      updateAsOwner({ businessId: OTHER_BUSINESS_ID }),
    );

    expect(error.code).toBe("permission-denied");
  });

  it("rejects a visitor with unauthenticated", async () => {
    const error = await captureHttpsError(
      callUpdateCustomer(buildCallableRequest(VALID_PAYLOAD)),
    );

    expect(error.code).toBe("unauthenticated");
  });

  it("two customers moving to the same number at once: only one gets it", async () => {
    await seedCustomer(OTHER_CUSTOMER_ID, "+506 6666-1111");

    const results = await Promise.allSettled([
      updateAsOwner({ phone: NEW_PHONE }),
      updateAsOwner({ customerId: OTHER_CUSTOMER_ID, phone: NEW_PHONE }),
    ]);

    expect(
      results.filter((result) => result.status === PROMISE_STATUS.FULFILLED),
    ).toHaveLength(1);
    const rejected = results.filter(
      (result): result is PromiseRejectedResult =>
        result.status === PROMISE_STATUS.REJECTED,
    );
    expect(rejected).toHaveLength(1);
    expect((rejected[0].reason as HttpsError).code).toBe("already-exists");
    const holders = await customersCollection()
      .where("phone", "==", NEW_PHONE)
      .get();
    expect(holders.size).toBe(1);
  });
});
