import { CallableFailure } from "../../shared/CallableFailure.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import {
  CHANGE_CUSTOMER_STATUS_ERROR,
  CHANGE_CUSTOMER_STATUS_ERROR_REASON,
} from "../constants/ChangeCustomerStatusError.constants.js";
import type { ChangeCustomerStatusResponse } from "../models/ChangeCustomerStatus.mutation.js";
import { changeCustomerStatusPayloadSchema } from "../models/ChangeCustomerStatus.schema.js";

// The status each target status can come from (glossary §4.5). KAN-94 adds
// `active` coming from `blocked`.
const ALLOWED_PREVIOUS_STATUS = Object.freeze({
  [CUSTOMER_STATUS.BLOCKED]: CUSTOMER_STATUS.ACTIVE,
} as const);

/**
 * The owner or a collaborator with `manage_customers` blocks a customer of
 * their business with a mandatory internal note (KAN-93). Inside one
 * transaction it checks the business is `active` and the transition is
 * allowed, then writes the status and appends the change to `statusHistory`
 * (spec KAN-93 §3.2). Bookings, the `User` and other businesses' records are
 * not touched (AC-KAN-93-07).
 *
 * Who may call is checked before: by the onCall wrapper in the emulator and
 * by the Vercel dispatcher (Q8), as for createCustomer.
 */
export const handleChangeCustomerStatus = async ({
  caller,
  payload,
  firestore,
  now,
}: CallableHandlerInput): Promise<ChangeCustomerStatusResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      CHANGE_CUSTOMER_STATUS_ERROR.UNAUTHENTICATED,
    );
  }

  const { businessId, customerId, note, status } = parseCallablePayload(
    changeCustomerStatusPayloadSchema,
    payload,
    CHANGE_CUSTOMER_STATUS_ERROR.INVALID_PAYLOAD,
  );

  const businessReference = firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId);
  const customerReference = businessReference
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(customerId);

  await firestore.runTransaction(async (transaction) => {
    const [businessSnapshot, customerSnapshot] = await Promise.all([
      transaction.get(businessReference),
      transaction.get(customerReference),
    ]);

    if (!businessSnapshot.exists) {
      throw new CallableFailure(
        "not-found",
        CHANGE_CUSTOMER_STATUS_ERROR.BUSINESS_NOT_FOUND,
      );
    }
    if (businessSnapshot.data()?.status !== BUSINESS_STATUS.ACTIVE) {
      throw new CallableFailure(
        "failed-precondition",
        CHANGE_CUSTOMER_STATUS_ERROR.BUSINESS_READ_ONLY,
        { reason: CHANGE_CUSTOMER_STATUS_ERROR_REASON.BUSINESS_READ_ONLY },
      );
    }
    if (!customerSnapshot.exists) {
      throw new CallableFailure(
        "not-found",
        CHANGE_CUSTOMER_STATUS_ERROR.CUSTOMER_NOT_FOUND,
      );
    }

    const customerData = customerSnapshot.data();
    // Two people blocking at once: the second one finds it already blocked.
    if (customerData?.status !== ALLOWED_PREVIOUS_STATUS[status]) {
      throw new CallableFailure(
        "failed-precondition",
        CHANGE_CUSTOMER_STATUS_ERROR.INVALID_TRANSITION,
        { reason: CHANGE_CUSTOMER_STATUS_ERROR_REASON.INVALID_TRANSITION },
      );
    }

    // The whole array is written, and the date is a Date: the Vercel
    // dispatcher loads another copy of firebase-admin, which rejects the
    // FieldValue (arrayUnion, serverTimestamp) of functions/ (Q8, KAN-88).
    const previousHistory: unknown = customerData?.statusHistory;
    transaction.update(customerReference, {
      status,
      statusHistory: [
        ...(Array.isArray(previousHistory) ? previousHistory : []),
        { changedAt: now, changedBy: caller.uid, note, status },
      ],
    });
  });

  return { customerId, status };
};
