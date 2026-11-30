import { FunctionsError } from "firebase/functions";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  type ErrorMessageKey,
} from "@/constants";
import { mapFirebaseError } from "@/services/firebase";

// A request that never reached the server reads as network (see
// FIREBASE_ERROR_CODE), as in the booking checkout (AC-KAN-88-05,
// AC-KAN-93-05).
const NETWORK_FUNCTIONS_CODES: readonly string[] = [
  FIREBASE_ERROR_CODE.FUNCTIONS_INTERNAL,
  FIREBASE_ERROR_CODE.FUNCTIONS_UNAVAILABLE,
];

/** The `common:errors.*` key of a failed customers callable. */
export const readCustomerCallableMessageKey = (
  error: unknown,
): ErrorMessageKey =>
  error instanceof FunctionsError &&
  NETWORK_FUNCTIONS_CODES.includes(error.code)
    ? ERROR_MESSAGE_KEY.NETWORK
    : mapFirebaseError(error).messageKey;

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
