import type {
  CollectionReference,
  DocumentReference,
} from "firebase-admin/firestore";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createBooking } from "../../bookings/createBooking.js";
import { COLLABORATOR_PERMISSION } from "../../shared/constants/CollaboratorPermission.constants.js";
import { COLLABORATOR_STATUS } from "../../shared/constants/CollaboratorStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { SERVICE_STATUS } from "../../shared/constants/ServiceStatus.constants.js";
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
import {
  formatZonedDate,
  resolveZonedInstant,
} from "../../shared/zonedTime.js";
import { DELETE_CUSTOMER_ERROR_REASON } from "../constants/DeleteCustomerError.constants.js";
import { deleteCustomer } from "../deleteCustomer.js";
import { handleDeleteCustomer } from "../handlers/handleDeleteCustomer.js";
import type { DeleteCustomerPayload } from "../models/DeleteCustomer.mutation.js";

const callDeleteCustomer = functionsTestEnvironment.wrap(deleteCustomer);
const callCreateBooking = functionsTestEnvironment.wrap(createBooking);

const TEST_PROJECT_ID = process.env.GCLOUD_PROJECT ?? "demo-booking-system";
const TEST_BUSINESS_ID = "business-123";
const OTHER_BUSINESS_ID = "business-999";
const TEST_COLLABORATOR_ID = "collaborator-1";
const CUSTOMER_ID = "customer-ana";
const CUSTOMER_USER_ID = "customer-user";
const PHONE_DIGITS = "50688882222";
const SERVICE_ID = "service-1";
const COSTA_RICA_TIME_ZONE = "America/Costa_Rica";
const MS_PER_DAY = 86_400_000;
const NOTE_COUNT = 3;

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

const VALID_PAYLOAD: DeleteCustomerPayload = Object.freeze({
  businessId: TEST_BUSINESS_ID,
  customerId: CUSTOMER_ID,
});

const OPEN_EVERY_DAY = Object.fromEntries(
  [
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
  ].map((weekday) => [weekday, [{ closesAt: "18:00", opensAt: "08:00" }]]),
);

const businessReference = (
  businessId: string = TEST_BUSINESS_ID,
): DocumentReference =>
  firestore.collection(FIRESTORE_COLLECTION.BUSINESSES).doc(businessId);

const customerReference = (
  customerId: string = CUSTOMER_ID,
): DocumentReference =>
  businessReference()
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(customerId);

const notesCollection = (
  customerId: string = CUSTOMER_ID,
): CollectionReference =>
  customerReference(customerId).collection(FIRESTORE_COLLECTION.NOTES);

const lockReference = (): DocumentReference =>
  businessReference()
    .collection(FIRESTORE_COLLECTION.CUSTOMER_PHONES)
    .doc(PHONE_DIGITS);

const deleteAsOwner = (
  payload: DeleteCustomerPayload = VALID_PAYLOAD,
): Promise<unknown> =>
  callDeleteCustomer(buildAuthenticatedCallableRequest(payload, OWNER_AUTH));

const seedCustomer = async (
  customerId: string,
  overrides: Record<string, unknown> = {},
): Promise<void> => {
  await customerReference(customerId).set({
    fullName: "Ana Pérez",
    phone: "+506 8888-2222",
    status: CUSTOMER_STATUS.ACTIVE,
    userId: null,
    ...overrides,
  });
};

const seedNotes = async (customerId: string = CUSTOMER_ID): Promise<void> => {
  await Promise.all(
    Array.from({ length: NOTE_COUNT }, (_value, index) =>
      notesCollection(customerId).add({
        createdAt: new Date(),
        createdBy: OWNER_AUTH.uid,
        text: `Nota ${index}`,
      }),
    ),
  );
};

const seedBooking = async (status: string): Promise<void> => {
  await businessReference()
    .collection(FIRESTORE_COLLECTION.BOOKINGS)
    .add({ customerId: CUSTOMER_ID, status });
};

const seedCollaborator = async (
  permissions: readonly string[],
): Promise<void> => {
  await businessReference()
    .collection(FIRESTORE_COLLECTION.COLLABORATORS)
    .doc(TEST_COLLABORATOR_ID)
    .set({ permissions, status: COLLABORATOR_STATUS.ACTIVE });
};

describe("deleteCustomer", () => {
  beforeAll(assertEmulatorsRunning);

  beforeEach(async () => {
    await clearEmulators();
    await businessReference().set({ name: "Barbería", status: "active" });
    await seedCustomer(CUSTOMER_ID);
    await lockReference().set({ customerId: CUSTOMER_ID });
    await seedNotes();
  });

  it("AC-KAN-95-01: deletes a customer without bookings, their notes and their phone lock", async () => {
    const response = await deleteAsOwner();

    expect(response).toEqual({ customerId: CUSTOMER_ID });
    expect((await customerReference().get()).exists).toBe(false);
    expect((await notesCollection().get()).empty).toBe(true);
    expect((await lockReference().get()).exists).toBe(false);
  });

  it("AC-KAN-95-01: a collaborator with manage_customers can delete", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_CUSTOMERS]);

    await callDeleteCustomer(
      buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
    );

    expect((await customerReference().get()).exists).toBe(false);
  });

  it("AC-KAN-95-01: deletes with the Firestore of the Vercel dispatcher (Q8)", async () => {
    await handleDeleteCustomer({
      caller: { role: USER_ROLE.SUBSCRIBER, uid: OWNER_AUTH.uid },
      firestore: readRepositoryRootFirestore(TEST_PROJECT_ID),
      now: new Date(),
      payload: VALID_PAYLOAD,
    });

    expect((await customerReference().get()).exists).toBe(false);
    expect((await notesCollection().get()).empty).toBe(true);
  });

  it.each(["pending", "confirmed", "completed", "cancelled", "no_show"])(
    "AC-KAN-95-02: a %s booking keeps the customer with hasBookings",
    async (status) => {
      await seedBooking(status);

      const error = await captureHttpsError(deleteAsOwner());

      expect(error.code).toBe("failed-precondition");
      expect(readErrorReason(error)).toBe(
        DELETE_CUSTOMER_ERROR_REASON.HAS_BOOKINGS,
      );
      expect((await customerReference().get()).exists).toBe(true);
      expect((await notesCollection().get()).size).toBe(NOTE_COUNT);
      expect((await lockReference().get()).exists).toBe(true);
    },
  );

  it.each(["inactive", "suspended"])(
    "AC-KAN-95-03: a %s business keeps the customer with businessReadOnly",
    async (status) => {
      await businessReference().update({ status });

      const error = await captureHttpsError(deleteAsOwner());

      expect(error.code).toBe("failed-precondition");
      expect(readErrorReason(error)).toBe(
        DELETE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY,
      );
      expect((await customerReference().get()).exists).toBe(true);
      expect((await notesCollection().get()).size).toBe(NOTE_COUNT);
    },
  );

  it("AC-KAN-95-05: never touches the User nor the customer of another business", async () => {
    await firestore
      .collection(FIRESTORE_COLLECTION.USERS)
      .doc(CUSTOMER_USER_ID)
      .set({ role: USER_ROLE.CUSTOMER });
    await customerReference().update({ userId: CUSTOMER_USER_ID });
    const otherCustomer = businessReference(OTHER_BUSINESS_ID)
      .collection(FIRESTORE_COLLECTION.CUSTOMERS)
      .doc(CUSTOMER_ID);
    await otherCustomer.set({
      fullName: "Ana Pérez",
      userId: CUSTOMER_USER_ID,
    });

    await deleteAsOwner();

    expect(
      (
        await firestore
          .collection(FIRESTORE_COLLECTION.USERS)
          .doc(CUSTOMER_USER_ID)
          .get()
      ).exists,
    ).toBe(true);
    expect((await otherCustomer.get()).exists).toBe(true);
  });

  it("does not delete the phone lock of another customer", async () => {
    await lockReference().set({ customerId: "customer-other" });

    await deleteAsOwner();

    expect((await lockReference().get()).data()?.customerId).toBe(
      "customer-other",
    );
  });

  it("deletes a customer created by a booking, which has no phone lock", async () => {
    await lockReference().delete();
    await seedCustomer("booking-customer", { phone: null });

    await deleteAsOwner({ ...VALID_PAYLOAD, customerId: "booking-customer" });

    expect((await customerReference("booking-customer").get()).exists).toBe(
      false,
    );
  });

  it("a customer already deleted answers not-found and cleans the notes left behind (D2)", async () => {
    await customerReference().delete();

    const error = await captureHttpsError(deleteAsOwner());

    expect(error.code).toBe("not-found");
    expect((await notesCollection().get()).empty).toBe(true);
  });

  it("rejects a collaborator without manage_customers with permission-denied", async () => {
    await seedCollaborator([COLLABORATOR_PERMISSION.MANAGE_BOOKINGS]);

    const error = await captureHttpsError(
      callDeleteCustomer(
        buildAuthenticatedCallableRequest(VALID_PAYLOAD, COLLABORATOR_AUTH),
      ),
    );

    expect(error.code).toBe("permission-denied");
    expect((await customerReference().get()).exists).toBe(true);
  });

  it("rejects the owner of another business with permission-denied", async () => {
    const error = await captureHttpsError(
      deleteAsOwner({ ...VALID_PAYLOAD, businessId: OTHER_BUSINESS_ID }),
    );

    expect(error.code).toBe("permission-denied");
  });

  it("rejects a visitor with unauthenticated", async () => {
    const error = await captureHttpsError(
      callDeleteCustomer(buildCallableRequest(VALID_PAYLOAD)),
    );

    expect(error.code).toBe("unauthenticated");
  });

  it("rejects an empty customerId with invalid-argument", async () => {
    const error = await captureHttpsError(
      deleteAsOwner({ ...VALID_PAYLOAD, customerId: "" }),
    );

    expect(error.code).toBe("invalid-argument");
  });

  it("rejects a business that does not exist with not-found", async () => {
    await businessReference().delete();

    const error = await captureHttpsError(deleteAsOwner());

    expect(error.code).toBe("not-found");
  });

  it("a booking at the same time never points to a deleted customer", async () => {
    const bookingDate = formatZonedDate(
      new Date(Date.now() + 2 * MS_PER_DAY),
      COSTA_RICA_TIME_ZONE,
    );
    await businessReference().update({
      businessHours: OPEN_EVERY_DAY,
      timeZone: COSTA_RICA_TIME_ZONE,
    });
    await businessReference()
      .collection(FIRESTORE_COLLECTION.SERVICES)
      .doc(SERVICE_ID)
      .set({
        durationMinutes: 30,
        name: "Corte",
        priceInCents: 20000,
        status: SERVICE_STATUS.ACTIVE,
      });
    await customerReference().update({ userId: CUSTOMER_USER_ID });

    const [, bookingResult] = await Promise.allSettled([
      deleteAsOwner(),
      callCreateBooking(
        buildAuthenticatedCallableRequest(
          {
            businessId: TEST_BUSINESS_ID,
            serviceId: SERVICE_ID,
            startsAt: (
              resolveZonedInstant(
                bookingDate,
                "10:00",
                COSTA_RICA_TIME_ZONE,
              ) as Date
            ).toISOString(),
          },
          { token: { role: USER_ROLE.CUSTOMER }, uid: CUSTOMER_USER_ID },
        ),
      ),
    ]);

    // The booking always goes through: on the existing record, or on a new
    // one when the delete won.
    expect(bookingResult.status).toBe("fulfilled");
    const bookings = await businessReference()
      .collection(FIRESTORE_COLLECTION.BOOKINGS)
      .get();
    expect(bookings.size).toBe(1);
    const customerIds = bookings.docs.map(
      (booking) => booking.data().customerId as string,
    );
    const customers = await Promise.all(
      customerIds.map((customerId) => customerReference(customerId).get()),
    );
    expect(customers.every((customer) => customer.exists)).toBe(true);
  });
});
