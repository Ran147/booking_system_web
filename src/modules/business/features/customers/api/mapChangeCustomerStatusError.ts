import { mapFirebaseError } from "@/services/firebase";
import {
  readCustomerCallableDetail,
  readCustomerCallableMessageKey,
} from "./readCustomerCallableError";
import {
  CHANGE_CUSTOMER_STATUS_ERROR_REASON,
  type ChangeCustomerStatusErrorReason,
} from "../constants";
import type { ChangeCustomerStatusMutationError } from "../models";

const REASON_DETAIL_FIELD = "reason";

const isChangeCustomerStatusErrorReason = (
  reason: unknown,
): reason is ChangeCustomerStatusErrorReason =>
  Object.values(CHANGE_CUSTOMER_STATUS_ERROR_REASON).some(
    (validReason) => validReason === reason,
  );

/**
 * Error del callable changeCustomerStatus con el motivo del servidor
 * (AC-KAN-93-04, AC-KAN-93-05).
 */
export const mapChangeCustomerStatusError = (
  error: unknown,
): ChangeCustomerStatusMutationError => {
  const reason = readCustomerCallableDetail(error, REASON_DETAIL_FIELD);
  return {
    ...mapFirebaseError(error),
    messageKey: readCustomerCallableMessageKey(error),
    reason: isChangeCustomerStatusErrorReason(reason) ? reason : null,
  };
};
