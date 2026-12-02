// @vitest-environment node
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

// Runs only against the emulator: npm run test:rules.
// The business's Customer records (KAN-89, spec 2026-11-28 §3.4).
const PROJECT_ID = "demo-booking-system";
const ACTIVE_BUSINESS_PATH = "businesses/business-active";
const INACTIVE_BUSINESS_PATH = "businesses/business-inactive";
const ACTIVE_CUSTOMER_PATH = `${ACTIVE_BUSINESS_PATH}/customers/customer-1`;
const INACTIVE_CUSTOMER_PATH = `${INACTIVE_BUSINESS_PATH}/customers/customer-2`;
const MANAGER_RECORD_PATH = `${ACTIVE_BUSINESS_PATH}/collaborators/collaborator-manager`;
const BARBER_RECORD_PATH = `${ACTIVE_BUSINESS_PATH}/collaborators/collaborator-barber`;
const NEW_CUSTOMER_PATH = `${ACTIVE_BUSINESS_PATH}/customers/customer-new`;
const PHONE_LOCK_PATH = `${ACTIVE_BUSINESS_PATH}/customerPhones/50688882222`;
const REPORTS_RECORD_PATH = `${ACTIVE_BUSINESS_PATH}/collaborators/collaborator-reports`;
const BOOKING_PATH = `${ACTIVE_BUSINESS_PATH}/bookings/booking-1`;
const BOOKING_DATA = Object.freeze({
  collaboratorId: "collaborator-barber",
  customerId: "customer-1",
  status: "completed",
});
const CUSTOMER_DATA = Object.freeze({
  fullName: "Ana Perez",
  status: "active",
});

let testEnvironment: RulesTestEnvironment;

type AuthenticatedContext = ReturnType<
  RulesTestEnvironment["authenticatedContext"]
>;

const signInAsOwner = (
  userId: string,
  businessId: string,
): AuthenticatedContext =>
  testEnvironment.authenticatedContext(userId, {
    businessId,
    role: "subscriber",
  });

const signInAsCollaborator = (collaboratorId: string): AuthenticatedContext =>
  testEnvironment.authenticatedContext(`user-${collaboratorId}`, {
    businessId: "business-active",
    collaboratorId,
    role: "collaborator",
  });

describe("firestore.rules: business customers (KAN-89, KAN-88, KAN-90, KAN-93)", () => {
  beforeAll(async () => {
    testEnvironment = await initializeTestEnvironment({
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
      projectId: PROJECT_ID,
    });
  });

  beforeEach(async () => {
    await testEnvironment.clearFirestore();
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      const adminFirestore = context.firestore();
      await adminFirestore
        .doc(ACTIVE_BUSINESS_PATH)
        .set({ ownerUserId: "owner-active", status: "active" });
      await adminFirestore
        .doc(INACTIVE_BUSINESS_PATH)
        .set({ ownerUserId: "owner-inactive", status: "inactive" });
      await adminFirestore.doc(ACTIVE_CUSTOMER_PATH).set(CUSTOMER_DATA);
      await adminFirestore.doc(INACTIVE_CUSTOMER_PATH).set(CUSTOMER_DATA);
      await adminFirestore.doc(MANAGER_RECORD_PATH).set({
        permissions: ["manage_customers"],
        status: "active",
        userId: "user-collaborator-manager",
      });
      await adminFirestore.doc(BOOKING_PATH).set(BOOKING_DATA);
      await adminFirestore.doc(REPORTS_RECORD_PATH).set({
        permissions: ["view_reports"],
        status: "active",
        userId: "user-collaborator-reports",
      });
      await adminFirestore.doc(BARBER_RECORD_PATH).set({
        permissions: ["manage_bookings"],
        status: "active",
        userId: "user-collaborator-barber",
      });
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  it("lets the owner of an active business read their customers", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();

    await assertSucceeds(ownerFirestore.doc(ACTIVE_CUSTOMER_PATH).get());
  });

  it("lets the owner of an inactive business read their customers (AC-KAN-89-06)", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-inactive",
      "business-inactive",
    ).firestore();

    await assertSucceeds(ownerFirestore.doc(INACTIVE_CUSTOMER_PATH).get());
  });

  it("does not let the owner of an inactive business write a customer", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-inactive",
      "business-inactive",
    ).firestore();

    await assertFails(
      ownerFirestore
        .doc(INACTIVE_CUSTOMER_PATH)
        .update({ fullName: "Otro nombre" }),
    );
  });

  it("does not let an owner read the customers of another business", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();

    await assertFails(ownerFirestore.doc(INACTIVE_CUSTOMER_PATH).get());
  });

  it("lets a collaborator with manage_customers read the customers", async () => {
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-manager",
    ).firestore();

    await assertSucceeds(collaboratorFirestore.doc(ACTIVE_CUSTOMER_PATH).get());
  });

  it("does not let a collaborator without manage_customers read the customers", async () => {
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-barber",
    ).firestore();

    await assertFails(collaboratorFirestore.doc(ACTIVE_CUSTOMER_PATH).get());
  });

  it("does not let the owner create a customer from the browser (KAN-88, D7)", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();

    await assertFails(ownerFirestore.doc(NEW_CUSTOMER_PATH).set(CUSTOMER_DATA));
  });

  it("lets the owner read a customer, but not edit or delete it directly (KAN-91, KAN-95)", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();

    // Only updateCustomer edits, keeping the phone unique.
    await assertFails(
      ownerFirestore.doc(ACTIVE_CUSTOMER_PATH).update({ fullName: "Ana P." }),
    );
    await assertSucceeds(ownerFirestore.doc(ACTIVE_CUSTOMER_PATH).get());
    // Only deleteCustomer deletes, after checking there are no bookings.
    await assertFails(ownerFirestore.doc(ACTIVE_CUSTOMER_PATH).delete());
  });

  it("does not let the owner change the status or the status history from the browser (KAN-93, D5)", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();

    await assertFails(
      ownerFirestore.doc(ACTIVE_CUSTOMER_PATH).update({ status: "blocked" }),
    );
    await assertFails(
      ownerFirestore
        .doc(ACTIVE_CUSTOMER_PATH)
        .update({ statusHistory: [{ note: "", status: "blocked" }] }),
    );
  });

  it("does not let the owner nor a collaborator read or write the phone locks (KAN-88)", async () => {
    const ownerFirestore = signInAsOwner(
      "owner-active",
      "business-active",
    ).firestore();
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-manager",
    ).firestore();

    await assertFails(ownerFirestore.doc(PHONE_LOCK_PATH).get());
    await assertFails(
      ownerFirestore.doc(PHONE_LOCK_PATH).set({ customerId: "customer-1" }),
    );
    await assertFails(collaboratorFirestore.doc(PHONE_LOCK_PATH).get());
  });

  it("lets a collaborator with manage_customers read the customer's bookings (KAN-90, D1)", async () => {
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-manager",
    ).firestore();

    await assertSucceeds(collaboratorFirestore.doc(BOOKING_PATH).get());
    await assertSucceeds(
      collaboratorFirestore
        .collection(`${ACTIVE_BUSINESS_PATH}/bookings`)
        .where("customerId", "==", "customer-1")
        .get(),
    );
  });

  it("does not let a collaborator without manage_customers nor manage_bookings read other bookings", async () => {
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-reports",
    ).firestore();

    await assertFails(collaboratorFirestore.doc(BOOKING_PATH).get());
  });

  it("does not let a collaborator with manage_customers write a booking", async () => {
    const collaboratorFirestore = signInAsCollaborator(
      "collaborator-manager",
    ).firestore();

    await assertFails(
      collaboratorFirestore.doc(BOOKING_PATH).update({ status: "cancelled" }),
    );
  });
});
