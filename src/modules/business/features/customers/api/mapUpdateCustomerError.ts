import { mapFirebaseError } from "@/services/firebase";
import {
  readCustomerCallableDetail,
  readCustomerCallableMessageKey,
} from "./readCustomerCallableError";
import {
  UPDATE_CUSTOMER_ERROR_REASON,
  type UpdateCustomerErrorReason,
} from "../constants";
import type { UpdateCustomerMutationError } from "../models";

const DETAIL_FIELD = Object.freeze({
  EXISTING_CUSTOMER_ID: "existingCustomerId",
  REASON: "reason",
} as const);

const isUpdateCustomerErrorReason = (
  reason: unknown,
): reason is UpdateCustomerErrorReason =>
  Object.values(UPDATE_CUSTOMER_ERROR_REASON).some(
    (validReason) => validReason === reason,
  );

/**
 * Error del callable updateCustomer con el motivo y, si el telefono ya es de
 * otro cliente, cual (AC-KAN-91-04, AC-KAN-91-05, AS-2).
 */
export const mapUpdateCustomerError = (
  error: unknown,
): UpdateCustomerMutationError => {
  const reason = readCustomerCallableDetail(error, DETAIL_FIELD.REASON);
  const existingCustomerId = readCustomerCallableDetail(
    error,
    DETAIL_FIELD.EXISTING_CUSTOMER_ID,
  );
  return {
    ...mapFirebaseError(error),
    existingCustomerId:
      typeof existingCustomerId === "string" ? existingCustomerId : null,
    messageKey: readCustomerCallableMessageKey(error),
    reason: isUpdateCustomerErrorReason(reason) ? reason : null,
  };
};
