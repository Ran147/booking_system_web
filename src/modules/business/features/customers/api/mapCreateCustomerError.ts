import { mapFirebaseError } from "@/services/firebase";
import {
  readCustomerCallableDetail,
  readCustomerCallableMessageKey,
} from "./readCustomerCallableError";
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
  const reason = readCustomerCallableDetail(error, DETAIL_FIELD.REASON);
  const existingCustomerId: unknown = readCustomerCallableDetail(
    error,
    DETAIL_FIELD.EXISTING_CUSTOMER_ID,
  );
  const existingPhone: unknown = readCustomerCallableDetail(
    error,
    DETAIL_FIELD.EXISTING_PHONE,
  );
  return {
    ...mapFirebaseError(error),
    existingPhone: typeof existingPhone === "string" ? existingPhone : null,
    messageKey: readCustomerCallableMessageKey(error),
    existingCustomerId:
      typeof existingCustomerId === "string" ? existingCustomerId : null,
    reason: isCreateCustomerErrorReason(reason) ? reason : null,
  };
};
