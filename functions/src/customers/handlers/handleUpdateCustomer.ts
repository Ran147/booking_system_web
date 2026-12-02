import { CallableFailure } from "../../shared/CallableFailure.js";
import { buildCustomerSearchFields } from "../../shared/buildCustomerSearchFields.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { isSamePhone } from "../../shared/isSamePhone.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import { toPhoneDigits } from "../../shared/toPhoneDigits.js";
import {
  UPDATE_CUSTOMER_ERROR,
  UPDATE_CUSTOMER_ERROR_REASON,
  UPDATE_CUSTOMER_FIELD,
} from "../constants/UpdateCustomerError.constants.js";
import type { UpdateCustomerResponse } from "../models/UpdateCustomer.mutation.js";
import { updateCustomerPayloadSchema } from "../models/UpdateCustomer.schema.js";

const UPDATE_CUSTOMER_QUERY = Object.freeze({
  ARRAY_CONTAINS_ANY: "array-contains-any",
} as const);

const duplicatePhone = (
  existingCustomerId: string,
  existingPhone: string,
): CallableFailure =>
  new CallableFailure("already-exists", UPDATE_CUSTOMER_ERROR.DUPLICATE_PHONE, {
    existingCustomerId,
    existingPhone,
    reason: UPDATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
  });

/**
 * The owner or a collaborator with `manage_customers` edits the name, phone
 * and email of a customer of their business (KAN-91). One transaction checks
 * the business is `active` and the customer exists and is not anonymized; when
 * the phone digits change it checks no other customer has that phone and
 * moves this customer's lock in customerPhones (spec KAN-91 §3.2, §3.3).
 * Only this business's record changes: never the `User` account nor other
 * businesses' records (AC-KAN-91-02, AS-6).
 *
 * Who may call is checked before: by the onCall wrapper in the emulator and
 * by the Vercel dispatcher (Q8), as for createCustomer.
 */
export const handleUpdateCustomer = async ({
  caller,
  payload,
  firestore,
  now,
}: CallableHandlerInput): Promise<UpdateCustomerResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      UPDATE_CUSTOMER_ERROR.UNAUTHENTICATED,
    );
  }

  const { businessId, customerId, email, fullName, phone } =
    parseCallablePayload(
      updateCustomerPayloadSchema,
      payload,
      UPDATE_CUSTOMER_ERROR.INVALID_PAYLOAD,
    );

  const searchFields = buildCustomerSearchFields({ fullName, phone });
  const newDigits = toPhoneDigits(phone);

  const businessReference = firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId);
  const customersCollection = businessReference.collection(
    FIRESTORE_COLLECTION.CUSTOMERS,
  );
  const customerReference = customersCollection.doc(customerId);
  const phoneLocks = businessReference.collection(
    FIRESTORE_COLLECTION.CUSTOMER_PHONES,
  );

  await firestore.runTransaction(async (transaction) => {
    const [businessSnapshot, customerSnapshot] = await Promise.all([
      transaction.get(businessReference),
      transaction.get(customerReference),
    ]);

    if (!businessSnapshot.exists) {
      throw new CallableFailure(
        "not-found",
        UPDATE_CUSTOMER_ERROR.BUSINESS_NOT_FOUND,
      );
    }
    if (businessSnapshot.data()?.status !== BUSINESS_STATUS.ACTIVE) {
      throw new CallableFailure(
        "failed-precondition",
        UPDATE_CUSTOMER_ERROR.BUSINESS_READ_ONLY,
        { reason: UPDATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY },
      );
    }
    if (!customerSnapshot.exists) {
      throw new CallableFailure(
        "not-found",
        UPDATE_CUSTOMER_ERROR.CUSTOMER_NOT_FOUND,
      );
    }
    if (customerSnapshot.get(UPDATE_CUSTOMER_FIELD.ANONYMIZED_AT)) {
      throw new CallableFailure(
        "failed-precondition",
        UPDATE_CUSTOMER_ERROR.CUSTOMER_ANONYMIZED,
        { reason: UPDATE_CUSTOMER_ERROR_REASON.CUSTOMER_ANONYMIZED },
      );
    }

    // Only the format changed (8888-2222 → 8888 2222): the lock stays.
    const oldDigits = toPhoneDigits(customerSnapshot.data()?.phone);
    if (oldDigits !== newDigits) {
      const newLockReference = phoneLocks.doc(newDigits);
      const oldLockReference = oldDigits ? phoneLocks.doc(oldDigits) : null;
      const [newLockSnapshot, oldLockSnapshot, samePhoneCandidates] =
        await Promise.all([
          transaction.get(newLockReference),
          oldLockReference ? transaction.get(oldLockReference) : null,
          // Records without a lock (created by a booking, or before KAN-88)
          // share at least one ending of 7 or more digits (spec KAN-88 D3).
          transaction.get(
            customersCollection.where(
              UPDATE_CUSTOMER_FIELD.SEARCH_PHONES,
              UPDATE_CUSTOMER_QUERY.ARRAY_CONTAINS_ANY,
              [...searchFields.searchPhones],
            ),
          ),
        ]);

      const lockedCustomerId: unknown = newLockSnapshot.data()?.customerId;
      if (
        typeof lockedCustomerId === "string" &&
        lockedCustomerId !== customerId
      ) {
        throw duplicatePhone(lockedCustomerId, phone);
      }

      const samePhoneCustomer = samePhoneCandidates.docs.find(
        (candidate) =>
          candidate.id !== customerId &&
          isSamePhone(toPhoneDigits(candidate.data().phone), newDigits),
      );
      if (samePhoneCustomer) {
        const existingPhone: unknown = samePhoneCustomer.data().phone;
        throw duplicatePhone(
          samePhoneCustomer.id,
          typeof existingPhone === "string" ? existingPhone : phone,
        );
      }

      // Only this customer's own old lock: a customer created by a booking
      // has none, and another customer's lock is not touched.
      if (
        oldLockReference &&
        oldLockSnapshot?.data()?.customerId === customerId
      ) {
        transaction.delete(oldLockReference);
      }
      transaction.set(newLockReference, { createdAt: now, customerId });
    }

    // Dates are written as Date, not with FieldValue: the Vercel dispatcher
    // runs this handler with another copy of firebase-admin (Q8, KAN-88).
    transaction.update(customerReference, {
      email,
      fullName,
      phone,
      ...searchFields,
      updatedAt: now,
    });
  });

  return { customerId };
};
