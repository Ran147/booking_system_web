/**
 * Agrega `searchName` y `searchPhones` a los clientes de todos los negocios
 * que se crearon antes de KAN-89 (spec 2026-11-28-US-KAN-89 §3.3). Sin esos
 * campos el cliente aparece en el listado pero no se encuentra por nombre ni
 * por telefono. Si a un cliente le falta `createdAt`, se completa con la fecha
 * en que Firestore creo el documento: el listado ordena por ese campo y deja
 * fuera a quien no lo tiene. Se puede correr varias veces: solo escribe lo que
 * falta o cambio.
 *
 * Uso:
 *   Emulador:   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 npx tsx scripts/backfill-customer-search-fields.ts
 *   Produccion: npx tsx scripts/backfill-customer-search-fields.ts
 *               (con el archivo *firebase-adminsdk*.json en la raiz, como
 *               provision-business-account.ts)
 */
import fs from "node:fs";
import path from "node:path";
import { cert, initializeApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  SEED_DEFAULT_PROJECT_ID,
  SEED_ENV_VAR,
} from "./constants/SeedEmulator.constants";
import { buildCustomerSearchFields } from "../functions/src/shared/buildCustomerSearchFields.js";
import { FIRESTORE_COLLECTION } from "../src/constants/firestore/FirestoreCollection.constants";

const BACKFILL = Object.freeze({
  // Firestore accepts at most 500 writes per batch.
  BATCH_SIZE: 400,
  SERVICE_ACCOUNT_EXTENSION: ".json",
  SERVICE_ACCOUNT_MARKER: "firebase-adminsdk",
} as const);

const initializeAdminApp = (): App => {
  if (process.env[SEED_ENV_VAR.FIRESTORE_EMULATOR_HOST]) {
    return initializeApp({
      projectId:
        process.env[SEED_ENV_VAR.PROJECT_ID] ?? SEED_DEFAULT_PROJECT_ID,
    });
  }

  const keyFileName = fs
    .readdirSync(process.cwd())
    .find(
      (fileName) =>
        fileName.includes(BACKFILL.SERVICE_ACCOUNT_MARKER) &&
        fileName.endsWith(BACKFILL.SERVICE_ACCOUNT_EXTENSION),
    );

  if (!keyFileName) {
    throw new Error(
      "No se encontro el archivo *firebase-adminsdk*.json en la raiz, ni FIRESTORE_EMULATOR_HOST.",
    );
  }

  const serviceAccount = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), keyFileName), "utf-8"),
  );
  return initializeApp({ credential: cert(serviceAccount) });
};

const backfillCustomerSearchFields = async (): Promise<void> => {
  const firestore = getFirestore(initializeAdminApp());
  const customersSnapshot = await firestore
    .collectionGroup(FIRESTORE_COLLECTION.CUSTOMERS)
    .get();

  let batch = firestore.batch();
  let pendingWrites = 0;
  let updatedCount = 0;

  for (const customerDocument of customersSnapshot.docs) {
    const customerData = customerDocument.data();
    const searchFields = buildCustomerSearchFields({
      fullName: customerData.fullName ?? null,
      phone: customerData.phone ?? null,
    });

    const isCreatedAtMissing = !customerData.createdAt;

    if (
      !isCreatedAtMissing &&
      customerData.searchName === searchFields.searchName &&
      JSON.stringify(customerData.searchPhones ?? null) ===
        JSON.stringify(searchFields.searchPhones)
    ) {
      continue;
    }

    batch.update(customerDocument.ref, {
      ...searchFields,
      ...(isCreatedAtMissing && { createdAt: customerDocument.createTime }),
    });
    pendingWrites += 1;
    updatedCount += 1;

    if (pendingWrites === BACKFILL.BATCH_SIZE) {
      await batch.commit();
      batch = firestore.batch();
      pendingWrites = 0;
    }
  }

  if (pendingWrites > 0) {
    await batch.commit();
  }

  console.info(
    `Clientes revisados: ${customersSnapshot.size}. Actualizados: ${updatedCount}.`,
  );
};

await backfillCustomerSearchFields();
