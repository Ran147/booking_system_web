import { CallableFailure } from "../../shared/CallableFailure.js";
import { buildCustomerSearchFields } from "../../shared/buildCustomerSearchFields.js";
import { BUSINESS_STATUS } from "../../shared/constants/BusinessStatus.constants.js";
import { CUSTOMER_STATUS } from "../../shared/constants/CustomerStatus.constants.js";
import { FIRESTORE_COLLECTION } from "../../shared/constants/FirestoreCollection.constants.js";
import { STRING } from "../../shared/constants/String.constants.js";
import type { CallableHandlerInput } from "../../shared/models/CallableHandler.model.js";
import { parseCallablePayload } from "../../shared/parseCallablePayload.js";
import {
  CREATE_CUSTOMER_ERROR,
  CREATE_CUSTOMER_ERROR_REASON,
} from "../constants/CreateCustomerError.constants.js";
import type { CreateCustomerResponse } from "../models/CreateCustomer.mutation.js";
import { createCustomerPayloadSchema } from "../models/CreateCustomer.schema.js";

const CREATE_CUSTOMER_QUERY = Object.freeze({
  ARRAY_CONTAINS_ANY: "array-contains-any",
  NON_DIGIT_PATTERN: /\D/g,
  SEARCH_PHONES_FIELD: "searchPhones",
} as const);

const toPhoneDigits = (phone: unknown): string =>
  typeof phone === "string"
    ? phone.replace(CREATE_CUSTOMER_QUERY.NON_DIGIT_PATTERN, STRING.EMPTY)
    : STRING.EMPTY;

// The same number with or without its country code: one ends with the other
// (spec KAN-88 D2). Both have at least PHONE_RULE.MIN_DIGITS digits.
const isSamePhone = (existingDigits: string, newDigits: string): boolean =>
  existingDigits.length > 0 &&
  (existingDigits.endsWith(newDigits) || newDigits.endsWith(existingDigits));

// `existingPhone` is how the existing customer's phone was written, so the
// list can search it even when only one of the two has the country code
// (spec KAN-88 D4).
const duplicatePhone = (
  existingCustomerId: string,
  existingPhone: string,
): CallableFailure =>
  new CallableFailure("already-exists", CREATE_CUSTOMER_ERROR.DUPLICATE_PHONE, {
    existingCustomerId,
    existingPhone,
    reason: CREATE_CUSTOMER_ERROR_REASON.DUPLICATE_PHONE,
  });

/**
 * The owner or a collaborator with `manage_customers` registers a customer
 * with only a name and a phone, without an account (KAN-88). Inside one
 * transaction it checks the business is `active` and that no customer of the
 * business has the same phone, then writes the customer and the phone lock
 * (spec KAN-88 §3.3, §3.4).
 *
 * Who may call is checked before: by the onCall wrapper in the emulator and by
 * the Vercel dispatcher (Q8), as for the staff bookings.
 *
 * Shared by the `createCustomer` callable and the Vercel dispatcher (Q8).
 */
export const handleCreateCustomer = async ({
  caller,
  payload,
  firestore,
  now,
}: CallableHandlerInput): Promise<CreateCustomerResponse> => {
  if (!caller) {
    throw new CallableFailure(
      "unauthenticated",
      CREATE_CUSTOMER_ERROR.UNAUTHENTICATED,
    );
  }

  const { businessId, fullName, phone } = parseCallablePayload(
    createCustomerPayloadSchema,
    payload,
    CREATE_CUSTOMER_ERROR.INVALID_PAYLOAD,
  );

  const searchFields = buildCustomerSearchFields({ fullName, phone });
  const phoneDigits = toPhoneDigits(phone);

  const businessReference = firestore
    .collection(FIRESTORE_COLLECTION.BUSINESSES)
    .doc(businessId);
  const customersCollection = businessReference.collection(
    FIRESTORE_COLLECTION.CUSTOMERS,
  );
  const phoneLockReference = businessReference
    .collection(FIRESTORE_COLLECTION.CUSTOMER_PHONES)
    .doc(phoneDigits);
  const customerReference = customersCollection.doc();

  await firestore.runTransaction(async (transaction) => {
    const [businessSnapshot, phoneLockSnapshot, samePhoneCandidates] =
      await Promise.all([
        transaction.get(businessReference),
        transaction.get(phoneLockReference),
        // Records without a lock (created by a booking, or before KAN-88)
        // share at least one ending of 7 or more digits (spec KAN-88 D3).
        transaction.get(
          customersCollection.where(
            CREATE_CUSTOMER_QUERY.SEARCH_PHONES_FIELD,
            CREATE_CUSTOMER_QUERY.ARRAY_CONTAINS_ANY,
            [...searchFields.searchPhones],
          ),
        ),
      ]);

    if (!businessSnapshot.exists) {
      throw new CallableFailure(
        "not-found",
        CREATE_CUSTOMER_ERROR.BUSINESS_NOT_FOUND,
      );
    }
    if (businessSnapshot.data()?.status !== BUSINESS_STATUS.ACTIVE) {
      throw new CallableFailure(
        "failed-precondition",
        CREATE_CUSTOMER_ERROR.BUSINESS_READ_ONLY,
        { reason: CREATE_CUSTOMER_ERROR_REASON.BUSINESS_READ_ONLY },
      );
    }

    const lockedCustomerId: unknown = phoneLockSnapshot.data()?.customerId;
    if (typeof lockedCustomerId === "string") {
      // The lock is keyed by the same digits: the phone just typed finds it.
      throw duplicatePhone(lockedCustomerId, phone);
    }

    const samePhoneCustomer = samePhoneCandidates.docs.find((candidate) =>
      isSamePhone(toPhoneDigits(candidate.data().phone), phoneDigits),
    );
    if (samePhoneCustomer) {
      const existingPhone: unknown = samePhoneCustomer.data().phone;
      throw duplicatePhone(
        samePhoneCustomer.id,
        typeof existingPhone === "string" ? existingPhone : phone,
      );
    }

    // Dates are written as Date, not with FieldValue: the Vercel dispatcher
    // runs this handler with the firebase-admin copy of the repository root,
    // which rejects the FieldValue of functions/node_modules (Q8, as in
    // handlePayPlanCheckout).
    transaction.create(customerReference, {
      createdAt: now,
      createdBy: caller.uid,
      email: null,
      fullName,
      phone,
      ...searchFields,
      status: CUSTOMER_STATUS.ACTIVE,
      userId: null,
    });
    transaction.create(phoneLockReference, {
      createdAt: now,
      customerId: customerReference.id,
    });
  });

  return { customerId: customerReference.id };
};
