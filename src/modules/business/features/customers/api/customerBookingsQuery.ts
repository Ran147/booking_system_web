import { collection, query, where, type Query } from "firebase/firestore";
import { FIRESTORE_COLLECTION, FIRESTORE_OPERATOR } from "@/constants";
import { firestore } from "@/services/firebase";
import { CUSTOMER_BOOKING_FIELD } from "../constants";

/** Every booking of one customer in the business (KAN-90). */
export const customerBookingsQuery = (
  businessId: string,
  customerId: string,
): Query =>
  query(
    collection(
      firestore,
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.BOOKINGS,
    ),
    where(
      CUSTOMER_BOOKING_FIELD.CUSTOMER_ID,
      FIRESTORE_OPERATOR.EQUAL,
      customerId,
    ),
  );
