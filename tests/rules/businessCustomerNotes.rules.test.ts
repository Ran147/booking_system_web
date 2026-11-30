// @vitest-environment node
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Firestore,
} from "firebase/firestore";

// Runs only against the emulator: npm run test:rules.
// Internal notes of a customer (KAN-92, spec 2026-11-29 §3.2).
const PROJECT_ID = "demo-booking-system";
const ACTIVE_BUSINESS_PATH = "businesses/business-active";
const INACTIVE_BUSINESS_PATH = "businesses/business-inactive";
const OTHER_BUSINESS_PATH = "businesses/business-other";
const NOTES_PATH = `${ACTIVE_BUSINESS_PATH}/customers/customer-1/notes`;
const NOTE_PATH = `${NOTES_PATH}/note-1`;
const INACTIVE_NOTES_PATH = `${INACTIVE_BUSINESS_PATH}/customers/customer-2/notes`;
const MISSING_CUSTOMER_NOTES_PATH = `${ACTIVE_BUSINESS_PATH}/customers/customer-missing/notes`;
const OWNER_ID = "owner-active";
const NOTE_LIMIT = 1000;

let testEnvironment: RulesTestEnvironment;

const signInAsOwner = (userId: string, businessId: string): Firestore =>
  testEnvironment
    .authenticatedContext(userId, { businessId, role: "subscriber" })
    .firestore() as unknown as Firestore;

const signInAsCollaborator = (collaboratorId: string): Firestore =>
  testEnvironment
    .authenticatedContext(`user-${collaboratorId}`, {
      businessId: "business-active",
      collaboratorId,
      role: "collaborator",
    })
    .firestore() as unknown as Firestore;

const ownerFirestore = (): Firestore =>
  signInAsOwner(OWNER_ID, "business-active");

const newNote = (
  createdBy: string,
  override: Record<string, unknown> = {},
): Record<string, unknown> => ({
  createdAt: serverTimestamp(),
  createdBy,
  text: "Prefiere tijera",
  ...override,
});

describe("firestore.rules: customer internal notes (KAN-92)", () => {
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
        .set({ ownerUserId: OWNER_ID, status: "active" });
      await adminFirestore
        .doc(INACTIVE_BUSINESS_PATH)
        .set({ ownerUserId: "owner-inactive", status: "inactive" });
      await adminFirestore
        .doc(OTHER_BUSINESS_PATH)
        .set({ ownerUserId: "owner-other", status: "active" });
      await adminFirestore
        .doc(`${ACTIVE_BUSINESS_PATH}/customers/customer-1`)
        .set({
          fullName: "Ana Perez",
          status: "active",
          userId: "customer-user",
        });
      await adminFirestore
        .doc(`${INACTIVE_BUSINESS_PATH}/customers/customer-2`)
        .set({ fullName: "Luis Mora", status: "active" });
      await adminFirestore.doc(NOTE_PATH).set({
        createdAt: new Date(),
        createdBy: OWNER_ID,
        text: "Llega tarde",
      });
      await adminFirestore
        .doc(`${ACTIVE_BUSINESS_PATH}/collaborators/collaborator-manager`)
        .set({
          permissions: ["manage_customers"],
          status: "active",
          userId: "user-collaborator-manager",
        });
      await adminFirestore
        .doc(`${ACTIVE_BUSINESS_PATH}/collaborators/collaborator-barber`)
        .set({
          permissions: ["manage_bookings"],
          status: "active",
          userId: "user-collaborator-barber",
        });
    });
  });

  afterAll(async () => {
    await testEnvironment.cleanup();
  });

  it("AC-KAN-92-01: the owner reads the notes and adds one", async () => {
    const firestore = ownerFirestore();

    await assertSucceeds(getDocs(collection(firestore, NOTES_PATH)));
    await assertSucceeds(
      addDoc(collection(firestore, NOTES_PATH), newNote(OWNER_ID)),
    );
  });

  it("a collaborator with manage_customers reads and adds notes", async () => {
    const firestore = signInAsCollaborator("collaborator-manager");

    await assertSucceeds(getDoc(doc(firestore, NOTE_PATH)));
    await assertSucceeds(
      addDoc(
        collection(firestore, NOTES_PATH),
        newNote("user-collaborator-manager"),
      ),
    );
  });

  it("a collaborator without manage_customers neither reads nor adds notes", async () => {
    const firestore = signInAsCollaborator("collaborator-barber");

    await assertFails(getDoc(doc(firestore, NOTE_PATH)));
    await assertFails(
      addDoc(
        collection(firestore, NOTES_PATH),
        newNote("user-collaborator-barber"),
      ),
    );
  });

  it("AC-KAN-92-02: the customer never reads the notes, not even about themself", async () => {
    const firestore = testEnvironment
      .authenticatedContext("customer-user", { role: "customer" })
      .firestore() as unknown as Firestore;

    await assertFails(getDoc(doc(firestore, NOTE_PATH)));
    await assertFails(getDocs(collection(firestore, NOTES_PATH)));
  });

  it("AC-KAN-92-02: another business neither reads nor adds notes", async () => {
    const firestore = signInAsOwner("owner-other", "business-other");

    await assertFails(getDoc(doc(firestore, NOTE_PATH)));
    await assertFails(
      addDoc(collection(firestore, NOTES_PATH), newNote("owner-other")),
    );
  });

  it("AC-KAN-92-03: rejects an empty note, only spaces or one longer than the limit", async () => {
    const notes = collection(ownerFirestore(), NOTES_PATH);

    await assertFails(addDoc(notes, newNote(OWNER_ID, { text: "" })));
    await assertFails(addDoc(notes, newNote(OWNER_ID, { text: "   " })));
    await assertFails(
      addDoc(notes, newNote(OWNER_ID, { text: "a".repeat(NOTE_LIMIT + 1) })),
    );
    await assertSucceeds(
      addDoc(notes, newNote(OWNER_ID, { text: "a".repeat(NOTE_LIMIT) })),
    );
  });

  it("rejects extra fields, another author or a date that is not the server time", async () => {
    const notes = collection(ownerFirestore(), NOTES_PATH);

    await assertFails(addDoc(notes, newNote(OWNER_ID, { pinned: true })));
    await assertFails(addDoc(notes, newNote("someone-else")));
    await assertFails(
      addDoc(
        notes,
        newNote(OWNER_ID, {
          createdAt: Timestamp.fromDate(new Date("2020-01-01T00:00:00Z")),
        }),
      ),
    );
  });

  it("rejects a note about a customer that does not exist", async () => {
    await assertFails(
      addDoc(
        collection(ownerFirestore(), MISSING_CUSTOMER_NOTES_PATH),
        newNote(OWNER_ID),
      ),
    );
  });

  it("AC-KAN-92-04: an inactive business reads its notes but cannot add one", async () => {
    const firestore = signInAsOwner("owner-inactive", "business-inactive");

    await assertSucceeds(getDocs(collection(firestore, INACTIVE_NOTES_PATH)));
    await assertFails(
      addDoc(
        collection(firestore, INACTIVE_NOTES_PATH),
        newNote("owner-inactive"),
      ),
    );
  });

  it("AS-5: nobody edits or deletes a note, not even the owner", async () => {
    const firestore = ownerFirestore();

    await assertFails(updateDoc(doc(firestore, NOTE_PATH), { text: "Otra" }));
    await assertFails(deleteDoc(doc(firestore, NOTE_PATH)));
  });
});
