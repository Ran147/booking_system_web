import { FunctionsError } from "firebase/functions";
import { ERROR_MESSAGE_KEY, FIREBASE_ERROR_CODE } from "@/constants";
import { mapFirebaseError } from "@/services/firebase";
import type { Nullable } from "@/types";
import {
  CUSTOMER_INVITATION_ERROR_REASON,
  CUSTOMER_SIGN_UP_ERROR_DETAIL,
  type CustomerInvitationErrorReason,
} from "../constants/CustomerSignUp.constants";
import type { CustomerSignUpMutationError } from "../models/CompleteCustomerSignUp.mutation";

// The invitation reason the server sends in the error details (KAN-97).
const readInvitationReason = (
  error: unknown,
): Nullable<CustomerInvitationErrorReason> => {
  if (!(error instanceof FunctionsError)) return null;
  const details: unknown = error.details;
  if (typeof details !== "object" || details === null) return null;
  const reason: unknown = Reflect.get(
    details,
    CUSTOMER_SIGN_UP_ERROR_DETAIL.REASON,
  );
  return (
    Object.values(CUSTOMER_INVITATION_ERROR_REASON).find(
      (knownReason) => knownReason === reason,
    ) ?? null
  );
};

// Converts the sign-up error once, at the api/ boundary
// (api-mutation-standards §3). A callable that cannot reach the server fails
// with functions/internal, like a crash, so an offline browser is reported as
// a network error (AC-KAN-123-07); functions/unavailable means the server
// could not reach Google to check the reCAPTCHA.
export const mapCustomerSignUpError = (
  error: unknown,
): CustomerSignUpMutationError => {
  const mutationError = mapFirebaseError(error);
  const isNetworkError =
    !navigator.onLine ||
    mutationError.code === FIREBASE_ERROR_CODE.FUNCTIONS_UNAVAILABLE;
  return {
    ...mutationError,
    messageKey: isNetworkError
      ? ERROR_MESSAGE_KEY.NETWORK
      : mutationError.messageKey,
    reason: readInvitationReason(error),
  };
};
