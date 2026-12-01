import { mapFirebaseError } from "@/services/firebase";
import {
  readCustomerCallableDetail,
  readCustomerCallableMessageKey,
} from "./readCustomerCallableError";
import {
  DELETE_CUSTOMER_ERROR_REASON,
  type DeleteCustomerErrorReason,
} from "../constants";
import type { DeleteCustomerMutationError } from "../models";

const REASON_DETAIL_FIELD = "reason";

const isDeleteCustomerErrorReason = (
  reason: unknown,
): reason is DeleteCustomerErrorReason =>
  Object.values(DELETE_CUSTOMER_ERROR_REASON).some(
    (validReason) => validReason === reason,
  );

/**
 * Error del callable deleteCustomer con el motivo del servidor
 * (AC-KAN-95-02, AC-KAN-95-03, AC-KAN-95-04).
 */
export const mapDeleteCustomerError = (
  error: unknown,
): DeleteCustomerMutationError => {
  const reason = readCustomerCallableDetail(error, REASON_DETAIL_FIELD);
  return {
    ...mapFirebaseError(error),
    messageKey: readCustomerCallableMessageKey(error),
    reason: isDeleteCustomerErrorReason(reason) ? reason : null,
  };
};
