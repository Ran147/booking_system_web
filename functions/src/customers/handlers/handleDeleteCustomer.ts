import { CallableFailure } from "../../shared/CallableFailure.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import { toPhoneDigits } from "../../shared/toPhoneDigits.js";
import {
  DELETE_CUSTOMER_ERROR,
  DELETE_CUSTOMER_ERROR_REASON,
} from "../constants/DeleteCustomerError.constants.js";
import type { DeleteCustomerResponse } from "../models/DeleteCustomer.mutation.js";
import { deleteCustomerPayloadSchema } from "../models/DeleteCustomer.schema.js";

const BOOKING_CUSTOMER_FIELD = "customerId";

/**
 * The owner or a collaborator with `manage_customers` deletes a customer of
 * their business that has no bookings at all (KAN-95). One transaction checks
 * the business is `active`, the customer exists and has no booking in any
 * status, then deletes the record and its own phone lock (spec KAN-95 §3.2).
 * The `User` and other businesses' records are never touched (AC-KAN-95-05).
 *
 * The internal notes go after the transaction with recursiveDelete: they have
 * no limit and a transaction takes at most 500 writes (D2). If that fails the
 * error goes up; calling again finds no customer and cleans the notes before
 * answering not-found.
 *
 * Who may call is checked before: by the onCall wrapper in the emulator and
 * by the Vercel dispatcher (Q8), as for createCustomer.
 */
export const handleDeleteCustomer = async ({
  caller,
  payload,
  firestore,
}: CallableHandlerInput): Promise<DeleteCustomerResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      DELETE_CUSTOMER_ERROR.UNAUTHENTICATED,
    );
  }

  const { businessId, customerId } = parseCallablePayload(
    deleteCustomerPayloadSchema,
    payload,
    DELETE_CUSTOMER_ERROR.INVALID_PAYLOAD,
  );

  const businessReference = firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId);
  const customerReference = businessReference
    .collection(FIRESTORE_COLLECTION.CUSTOMERS)
    .doc(customerId);
  const notesCollection = customerReference.collection(
    FIRESTORE_COLLECTION.NOTES,
  );

  const isCustomerFound = await firestore.runTransaction(
    async (transaction) => {
      const [businessSnapshot, customerSnapshot, bookingsSnapshot] =
        await Promise.all([
          transaction.get(businessReference),
          transaction.get(customerReference),
          // A booking created at the same time either commits before (and is
          // seen here) or retries after and no longer finds this record.
          transaction.get(
            businessReference
              .collection(FIRESTORE_COLLECTION.BOOKINGS)
              .where(BOOKING_CUSTOMER_FIELD, "==", customerId)
              .limit(1),
          ),
        ]);

      if (!businessSnapshot.exists) {
        throw new CallableFailure(
          "not-found",
          DELETE_CUSTOMER_ERROR.BUSINESS_NOT_FOUND,
        );
      }
      if (businessSnapshot.data()?.status !== BUSINESS_STATUS.ACTIVE) {
        throw new CallableFailure(
          "failed-precondition",
          DELETE_CUSTOMER_ERROR.BUSINESS_READ_ONLY,
          { reason: DELETE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY },
        );
      }
      if (!customerSnapshot.exists) {
        return false;
      }
      if (!bookingsSnapshot.empty) {
        throw new CallableFailure(
          "failed-precondition",
          DELETE_CUSTOMER_ERROR.HAS_BOOKINGS,
          { reason: DELETE_CUSTOMER_ERROR_REASON.HAS_BOOKINGS },
        );
      }

      // Only this customer's own lock: a customer created by a booking has
      // none, and another customer's lock is not touched.
      const phoneDigits = toPhoneDigits(customerSnapshot.data()?.phone);
      if (phoneDigits) {
        const lockReference = businessReference
          .collection(FIRESTORE_COLLECTION.CUSTOMER_PHONES)
          .doc(phoneDigits);
        const lockSnapshot = await transaction.get(lockReference);
        if (lockSnapshot.data()?.customerId === customerId) {
          transaction.delete(lockReference);
        }
      }

      transaction.delete(customerReference);
      return true;
    },
  );

  // Also after a previous call deleted the record but not all its notes.
  await firestore.recursiveDelete(notesCollection);

  if (!isCustomerFound) {
    throw new CallableFailure(
      "not-found",
      DELETE_CUSTOMER_ERROR.CUSTOMER_NOT_FOUND,
    );
  }

  return { customerId };
};
