// @vitest-environment node
import { readFileSync } from "node:fs";
import {
  assertFails,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";

// Runs only against the emulator: npm run test:rules.
// The customer invitations are server-only (KAN-97, spec 2026-11-30 §3.1).
const PROJECT_ID = "demo-booking-system";
const INVITATION_PATH = "customerInvitations/token-hash-1";
const INVITATION_DATA = Object.freeze({
  businessId: "business-active",
  customerId: "customer-1",
  usedAt: null,
});

let testEnvironment: RulesTestEnvironment;

describe("firestore.rules: customer invitations (KAN-97)", () => {
  beforeAll(async () => {
    testEnvironment = await initializeTestEnvironment({
      firestore: { rules: readFileSync("firestore.rules", "utf8") },
      projectId: PROJECT_ID,
    });
  });

  beforeEach(async () => {
    await testEnvironment.clearFirestore();
    await testEnvironment.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc(INVITATION_PATH).set(INVITATION_DATA);
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  it("does not let the owner of the business read or write an invitation", async () => {
    const ownerFirestore = testEnvironment
      .authenticatedContext("owner-active", {
        businessId: "business-active",
        role: "subscriber",
      })
      .firestore();

    await assertFails(ownerFirestore.doc(INVITATION_PATH).get());
    await assertFails(
      ownerFirestore.doc(INVITATION_PATH).update({ usedAt: new Date() }),
    );
  });

  it("does not let a customer nor a visitor read or use an invitation", async () => {
    const customerFirestore = testEnvironment
      .authenticatedContext("customer-uid", { role: "customer" })
      .firestore();
    const visitorFirestore = testEnvironment
      .unauthenticatedContext()
      .firestore();

    await assertFails(customerFirestore.doc(INVITATION_PATH).get());
    await assertFails(
      customerFirestore
        .doc(INVITATION_PATH)
        .update({ usedByUserId: "customer-uid" }),
    );
    await assertFails(visitorFirestore.doc(INVITATION_PATH).get());
    await assertFails(
      visitorFirestore.doc("customerInvitations/new").set(INVITATION_DATA),
    );
  });
});
