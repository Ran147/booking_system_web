import { doc, getDocFromServer } from "firebase/firestore";
import { FIREBASE_ERROR_CODE, FIRESTORE_COLLECTION } from "@/constants";
import { firestore } from "@/services";
import type { Nullable } from "@/types";
import type { PublicServiceDetail } from "../models";
import { mapPublicServiceDetail } from "./PublicServiceDetailDocument.schema";

const isUnavailableServiceError = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  return (
    error.code === FIREBASE_ERROR_CODE.PERMISSION_DENIED ||
    error.code === FIREBASE_ERROR_CODE.FIRESTORE_NOT_FOUND
  );
};

export const fetchPublicServiceDetail = async (
  businessId: string,
  serviceId: string,
): Promise<Nullable<PublicServiceDetail>> => {
  try {
    const serviceDocument = await getDocFromServer(
      doc(
        firestore,
        FIRESTORE_COLLECTION.BUSINESSES,
        businessId,
        FIRESTORE_COLLECTION.SERVICES,
        serviceId,
      ),
    );

    return mapPublicServiceDetail(serviceDocument);
  } catch (error) {
    if (isUnavailableServiceError(error)) return null;
    throw error;
  }
};
