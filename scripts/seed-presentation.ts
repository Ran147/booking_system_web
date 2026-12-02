// Additional canonical service fixtures for testing cursor pagination, only in the owned emulator.
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import {
  SEED_DOCUMENT_ID,
  SEED_SERVICE,
} from "./constants/SeedEmulator.constants";
import { PRESENTATION } from "./presentation/Presentation.constants";
import { FIRESTORE_COLLECTION } from "../src/constants/firestore/FirestoreCollection.constants";
import { SERVICE_STATUS } from "../src/domain/service/ServiceStatus.constants";
import { normalizeSearchTerm } from "../src/utils/normalizeSearchTerm";
if (
  process.env.GCLOUD_PROJECT !== PRESENTATION.PROJECT_ID ||
  process.env.FIRESTORE_EMULATOR_HOST !==
    `${PRESENTATION.HOST}:${PRESENTATION.FIRESTORE_PORT}` ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !==
    `${PRESENTATION.HOST}:${PRESENTATION.AUTH_PORT}`
) {
  throw new Error("Only the dedicated presentation emulator is allowed.");
}
initializeApp({ projectId: PRESENTATION.PROJECT_ID });
const firestore = getFirestore();
const business = firestore
  .collection(FIRESTORE_COLLECTION.BUSINESSES)
  .doc(SEED_DOCUMENT_ID.BUSINESS);
if (!(await business.get()).exists)
  throw new Error("Run the repository's canonical seed first.");
const template = SEED_SERVICE.HAIRCUT;
for (let index = 1; index <= PRESENTATION.SERVICE_COUNT; index += 1) {
  const identifier = `${PRESENTATION.SERVICE_PREFIX}${String(index).padStart(2, "0")}`;
  const reference = business
    .collection(FIRESTORE_COLLECTION.SERVICES)
    .doc(identifier);
  if ((await reference.get()).exists) continue;
  const name = `${template.NAME} ${String(index).padStart(2, "0")}`;
  await reference.set({
    name,
    searchName: normalizeSearchTerm(name),
    description: template.DESCRIPTION,
    durationMinutes: template.DURATION_MINUTES,
    priceInCents: template.PRICE_IN_CENTS,
    status: SERVICE_STATUS.ACTIVE,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  });
}
// Use the real KAN-64 schema for a split shift and a closed Sunday, preserving other business fields.
await business.update({
  "businessHours.monday": [
    { opensAt: "09:00", closesAt: "12:00" },
    { opensAt: "14:00", closesAt: "19:00" },
  ],
  "businessHours.sunday": [],
});
console.log(
  "Canonical local fixtures extended for pagination; no production or other emulator was accessed.",
);
