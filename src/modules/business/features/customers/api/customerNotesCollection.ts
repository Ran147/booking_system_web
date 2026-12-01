import { collection, type CollectionReference } from "firebase/firestore";
import { FIRESTORE_COLLECTION } from "@/constants";
import { firestore } from "@/services/firebase";

/** The internal notes of one customer of the business (KAN-92). */
export const customerNotesCollection = (
  businessId: string,
  customerId: string,
): CollectionReference =>
  collection(
    firestore,
    FIRESTORE_COLLECTION.BUSINESSES,
    businessId,
    FIRESTORE_COLLECTION.CUSTOMERS,
    customerId,
    FIRESTORE_COLLECTION.NOTES,
  );
