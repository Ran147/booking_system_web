import { doc, getDocFromServer } from "firebase/firestore";
import { FIREBASE_ERROR_CODE, FIRESTORE_COLLECTION } from "@/constants";
import { firestore } from "@/services";
import type { Nullable } from "@/types";
import { bookableServiceDocumentSchema } from "./BookableServiceDocument.schema";
import type { BookableService } from "../models/serviceSelection.model";

export const fetchBookableService = async (
  businessId: string,
  serviceId: string,
): Promise<Nullable<BookableService>> => {
  try {
    const document = await getDocFromServer(
      doc(
        firestore,
        FIRESTORE_COLLECTION.BUSINESSES,
        businessId,
        FIRESTORE_COLLECTION.SERVICES,
        serviceId,
      ),
    );
    if (!document.exists()) return null;
    const result = bookableServiceDocumentSchema.safeParse(document.data());
    return result.success ? { id: document.id, ...result.data } : null;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error.code === FIREBASE_ERROR_CODE.PERMISSION_DENIED ||
        error.code === FIREBASE_ERROR_CODE.FIRESTORE_NOT_FOUND)
    )
      return null;
    throw error;
  }
};
