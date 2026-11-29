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
import { CREATE_CUSTOMER_ERROR_REASON } from "../constants/CreateCustomerError.constants.js";
import { createCustomer } from "../createCustomer.js";
import { handleCreateCustomer } from "../handlers/handleCreateCustomer.js";
import type {
  CreateCustomerPayload,
  CreateCustomerResponse,
} from "../models/CreateCustomer.mutation.js";

const callCreateCustomer = functionsTestEnvironment.wrap(createCustomer);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";

const TEST_BUSINESS_ID = "business-123";
const OTHER_BUSINESS_ID = "business-999";
const TEST_COLLABORATOR_ID = "collaborator-1";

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

const VALID_PAYLOAD: CreateCustomerPayload = Object.freeze({
  businessId: TEST_BUSINESS_ID,
  fullName: "  Ana Pérez  ",
  phone: "+506 8888-2222",
});

const businessReference = (): DocumentReference =>
  firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).doc(TEST_BUSINESS_ID);

const customersCollection = (): CollectionReference =>
  businessReference().collection(FIRESTORE_COLLECTION.CUSTOMERS);

const readExistingPhone = (httpsError: HttpsError): unknown =>
  (httpsError.details as NullableUndefined<{ existingPhone?: unknown }>)
    ?.existingPhone;

const readExistingCustomerId = (httpsError: HttpsError): unknown =>
  (httpsError.details as NullableUndefined<{ existingCustomerId?: unknown }>)
    ?.existingCustomerId;

const createAsOwner = (
  payload: CreateCustomerPayload = VALID_PAYLOAD,
): Promise<CreateCustomerResponse> =>
  callCreateCustomer(buildAuthenticatedCallableRequest(payload, OWNER_AUTH));

const seedCollaborator = async (
  permissions: readonly string[],
): Promise<void> => {
  await businessReference()
    .collection(FIRESTORE_COLLECTION.COLLABORATORS)
    .doc(TEST_COLLABORATOR_ID)
    .set({ permissions, status: COLLABORATOR_STATUS.ACTIVE });
};

// A customer the first booking created (KAN-148): no phone lock.
const seedBookingCustomer = async (
  customerId: string,
  phone: string,
): Promise<void> => {
  await customersCollection()
    .doc(customerId)
    .set({
      fullName: "Cliente de reserva",
      phone,
      ...buildCustomerSearchFields({ fullName: "Cliente de reserva", phone }),
      status: CUSTOMER_STATUS.ACTIVE,
      userId: customerId,
    });
};

describe("createCustomer", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({ name: "Barbería", status: "active" });
  });

  it("AC-KAN-88-01: creates an active customer without account, with search fields and the phone lock", async () => {
    const response = await createAsOwner();

    const customerSnapshot = await customersCollection()
      .doc(response.customerId)
      .get();
    expect(customerSnapshot.data()).toMatchObject({
      createdBy: OWNER_AUTH.uid,
      email: null,
      fullName: "Ana Pérez",
      phone: "+506 8888-2222",
      searchName: "ana perez",
      status: CUSTOMER_STATUS.ACTIVE,
      userId: null,
    });
    expect(customerSnapshot.data()?.searchPhones).toContain("88882222");
    expect(customerSnapshot.data()?.createdAt).toBeDefined();

    const lockSnapshot = await businessReference()
      .collection(FIRESTORE_COLLECTION.CUSTOMER_PHONES)
      .doc("50688882222")
      .get();
    expect(lockSnapshot.data()?.customerId).toBe(response.customerId);
  });

  it("AC-KAN-88-01: a collaborator with manage_customers can create", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS]);

    const response = await callCreateCustomer(
      buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
    );

    expect(response.customerId).toEqual(expect.any(String));
  });

  it("AC-KAN-88-01: creates the customer with the Firestore of the Vercel dispatcher (Q8)", async () => {
    const response = await handleCreateCustomer({
      caller: { role: USER_ROLE.SUBSCRIBER, uid: OWNER_AUTH.uid },
      firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
      now: new Date(),
      payload: VALID_PAYLOAD,
    });

    const customerSnapshot = await customersCollection()
      .doc(response.customerId)
      .get();
    expect(customerSnapshot.data()?.fullName).toBe("Ana Pérez");
  });

  it("rejects a collaborator without manage_customers with permission-denied", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_BOOKINGS]);

    const error = await captureHttpsError(
      callCreateCustomer(
        buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
      ),
    );

    expect(error.code).toBe("permission-denied");
  });

  it("rejects the owner of another business with permission-denied", async () => {
    const error = await captureHttpsError(
      createAsOwner({ ...VALID_PAYLOAD, businessId: OTHER_BUSINESS_ID }),
    );

    expect(error.code).toBe("permission-denied");
  });

  it("rejects a visitor with unauthenticated", async () => {
    const error = await captureHttpsError(
      callCreateCustomer(buildCallableRequest(VALID_PAYLOAD)),
    );

    expect(error.code).toBe("unauthenticated");
  });

  it.each([
    ["an empty name", { fullName: " " }],
    ["a name longer than 80 characters", { fullName: "a".repeat(81) }],
    ["an empty phone", { phone: "" }],
    ["a phone with letters", { phone: "8888-ABCD" }],
    ["a phone with fewer than 7 digits", { phone: "123456" }],
  ])(
    "AC-KAN-88-02/03: rejects %s with invalid-argument and creates nothing",
    async (_case, override) => {
      const error = await captureHttpsError(
        createAsOwner({ ...VALID_PAYLOAD, ...override }),
      );

      expect(error.code).toBe("invalid-argument");
      expect((await customersCollection().get()).empty).toBe(true);
    },
  );

  it.each(["inactive", "suspended"])(
    "AC-KAN-88-04: rejects a %s business with businessReadOnly and creates nothing",
    async (status) => {
      await businessReference().update({ status });

      const error = await captureHttpsError(createAsOwner());

      expect(error.code).toBe("failed-precondition");
      expect(readErrorReason(error)).toBe(
        CREATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
      );
      expect((await customersCollection().get()).empty).toBe(true);
    },
  );

  it("rejects a business that does not exist with not-found", async () => {
    await businessReference().delete();

    const error = await captureHttpsError(createAsOwner());

    expect(error.code).toBe("not-found");
  });

  it("AC-KAN-88-06: rejects the same phone written another way, with the existing customer id", async () => {
    const first = await createAsOwner();

    const error = await captureHttpsError(
      createAsOwner({ ...VALID_PAYLOAD, phone: "506 88882222" }),
    );

    expect(error.code).toBe("already-exists");
    expect(readErrorReason(error)).toBe(
      CREATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
    );
    expect(readExistingCustomerId(error)).toBe(first.customerId);
    expect((await customersCollection().get()).size).toBe(1);
  });

  it("AC-KAN-88-06: finds a customer created by a booking, with and without the country code", async () => {
    await seedBookingCustomer("booking-customer", "+506 8888-2222");

    const withoutCode = await captureHttpsError(
      createAsOwner({ ...VALID_PAYLOAD, phone: "8888 2222" }),
    );
    expect(withoutCode.code).toBe("already-exists");
    expect(readExistingCustomerId(withoutCode)).toBe("booking-customer");

    await customersCollection().doc("booking-customer").delete();
    await seedBookingCustomer("local-customer", "8888-2222");

    const withCode = await captureHttpsError(createAsOwner());
    expect(withCode.code).toBe("already-exists");
    expect(readExistingCustomerId(withCode)).toBe("local-customer");
    // The list searches the phone as it was stored, without the code.
    expect(readExistingPhone(withCode)).toBe("8888-2222");
  });

  it("AC-KAN-88-06: a phone that only shares the last 7 digits is not a duplicate", async () => {
    await seedBookingCustomer("other-customer", "+506 7888-2222");

    const response = await createAsOwner();

    expect(response.customerId).toEqual(expect.any(String));
  });

  it("AC-KAN-88-06: the same phone in another business is not a duplicate (AS-2)", async () => {
    await firestore
      .collection(FIRESTORE_COLLECTION.BUSINESSES)
      .doc(OTHER_BUSINESS_ID)
      .collection(FIRESTORE_COLLECTION.CUSTOMERS)
      .doc("elsewhere")
      .set({
        phone: "+506 8888-2222",
        ...buildCustomerSearchFields({ phone: "+506 8888-2222" }),
      });

    const response = await createAsOwner();

    expect(response.customerId).toEqual(expect.any(String));
  });

  it("AC-KAN-88-06: two calls racing with the same phone create one customer", async () => {
    const results = await Promise.allSettled([
      createAsOwner(),
      createAsOwner(),
    ]);

    const fulfilled = results.filter(
      (result) => result.status === PROMISE_STATUS.FULFILLED,
    );
    const rejected = results.filter(
      (result): result is PromiseRejectedResult =>
        result.status === PROMISE_STATUS.REJECTED,
    );
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0].reason as HttpsError).code).toBe("already-exists");
    expect((await customersCollection().get()).size).toBe(1);
  });
});
