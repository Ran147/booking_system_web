import { mapFirebaseError } from "@/services/firebase";
import {
  readCustomerCallableDetail,
  readCustomerCallableMessageKey,
} from "./readCustomerCallableError";
import {
  INVITE_CUSTOMER_ERROR_REASON,
  type InviteCustomerErrorReason,
} from "../constants";
import type { InviteCustomerMutationError } from "../models";

const DETAIL_FIELD = Object.freeze({
  REASON: "reason",
  RETRY_AFTER_SECONDS: "retryAfterSeconds",
} as const);

const isInviteCustomerErrorReason = (
  reason: unknown,
): reason is InviteCustomerErrorReason =>
  Object.values(INVITE_CUSTOMER_ERROR_REASON).some(
    (validReason) => validReason === reason,
  );

/**
 * Error del callable inviteCustomer con el motivo del servidor y, si fue
 * demasiado pronto, los segundos que faltan (AC-KAN-97-03 … 07).
 */
export const mapInviteCustomerError = (
  error: unknown,
): InviteCustomerMutationError => {
  const reason = readCustomerCallableDetail(error, DETAIL_FIELD.REASON);
  const retryAfterSeconds = readCustomerCallableDetail(
    error,
    DETAIL_FIELD.RETRY_AFTER_SECONDS,
  );
  return {
    ...mapFirebaseError(error),
    messageKey: readCustomerCallableMessageKey(error),
    reason: isInviteCustomerErrorReason(reason) ? reason : null,
    retryAfterSeconds:
      typeof retryAfterSeconds === "number" ? retryAfterSeconds : null,
  };
};
