import { FunctionsError } from "firebase/functions";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  type ErrorMessageKey,
} from "@/constants";
import { mapFirebaseError } from "@/services/firebase";

// A request that never reached the server reads as network (see
// FIREBASE_ERROR_CODE), as in the booking checkout (AC-KAN-88-05,
// AC-KAN-93-05). A caller without permission reads as permissionDenied.
const NETWORK_FUNCTIONS_CODES: readonly string[] = [
  FIREBASE_ERROR_CODE.FUNCTIONS_INTERNAL,
  FIREBASE_ERROR_CODE.FUNCTIONS_UNAVAILABLE,
];

/** The `common:errors.*` key of a failed customers callable. */
export const readCustomerCallableMessageKey = (
  error: unknown,
): ErrorMessageKey => {
  if (!(error instanceof FunctionsError)) {
    return mapFirebaseError(error).messageKey;
  }
  if (NETWORK_FUNCTIONS_CODES.includes(error.code)) {
    return ERROR_MESSAGE_KEY.NETWORK;
  }
  // mapFirebaseError knows the Firestore code, not the callable one.
  if (error.code === FIREBASE_ERROR_CODE.FUNCTIONS_PERMISSION_DENIED) {
    return ERROR_MESSAGE_KEY.PERMISSION_DENIED;
  }
  return mapFirebaseError(error).messageKey;
};

/** One field of the `details` a customers callable sends with its error. */
export const readCustomerCallableDetail = (
  error: unknown,
  field: string,
): unknown => {
  if (!(error instanceof FunctionsError)) {
    return null;
  }
  const details: unknown = error.details;
  if (typeof details !== "object" || details === null) {
    return null;
  }
  return Reflect.get(details, field);
};
