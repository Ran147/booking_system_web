import { FunctionsError } from "firebase/functions";
import {
  ERROR_MESSAGE_KEY,
  FIREBASE_ERROR_CODE,
  type ErrorMessageKey,
} from "@/constants";
import { mapFirebaseError } from "@/services/firebase";
import {
  CREATE_CUSTOMER_ERROR_REASON,
  type CreateCustomerErrorReason,
} from "../constants";
import type { CreateCustomerMutationError } from "../models";

const DETAIL_FIELD = Object.freeze({
  EXISTING_CUSTOMER_ID: "existingCustomerId",
  EXISTING_PHONE: "existingPhone",
  REASON: "reason",
} as const);

// A request that never reached the server reads as network (see
// FIREBASE_ERROR_CODE), as in the booking checkout (AC-KAN-88-05).
const NETWORK_FUNCTIONS_CODES: readonly string[] = [
  FIREBASE_ERROR_CODE.FUNCTIONS_INTERNAL,
  FIREBASE_ERROR_CODE.FUNCTIONS_UNAVAILABLE,
];

const readMessageKey = (error: unknown): ErrorMessageKey =>
  error instanceof FunctionsError &&
  NETWORK_FUNCTIONS_CODES.includes(error.code)
    ? ERROR_MESSAGE_KEY.NETWORK
    : mapFirebaseError(error).messageKey;

const readDetail = (error: unknown, field: string): unknown => {
  if (!(error instanceof FunctionsError)) {
    return null;
  }
  const details: unknown = error.details;
  if (typeof details !== "object" || details === null) {
    return null;
  }
  return Reflect.get(details, field);
};

const isCreateCustomerErrorReason = (
  reason: unknown,
): reason is CreateCustomerErrorReason =>
  Object.values(CREATE_CUSTOMER_ERROR_REASON).some(
    (validReason) => validReason === reason,
  );

/**
 * Error del callable createCustomer con el motivo y, si el telefono ya existe,
 * el cliente que lo tiene (AC-KAN-88-04, AC-KAN-88-06).
 */
export const mapCreateCustomerError = (
  error: unknown,
): CreateCustomerMutationError => {
  const reason = readDetail(error, DETAIL_FIELD.REASON);
  const existingCustomerId: unknown = readDetail(
    error,
    DETAIL_FIELD.EXISTING_CUSTOMER_ID,
  );
  const existingPhone: unknown = readDetail(error, DETAIL_FIELD.EXISTING_PHONE);
  return {
    ...mapFirebaseError(error),
    existingPhone: typeof existingPhone === "string" ? existingPhone : null,
    messageKey: readMessageKey(error),
    existingCustomerId:
      typeof existingCustomerId === "string" ? existingCustomerId : null,
    reason: isCreateCustomerErrorReason(reason) ? reason : null,
  };
};
