import {
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type Query,
} from "firebase/firestore";
import { FIRESTORE_OPERATOR, FIRESTORE_ORDER } from "@/constants";
import { BOOKING_STATUS, type BookingStatus } from "@/domain";
import { mapCustomerBookingItem } from "./CustomerBookingDocument.schema";
import { customerBookingsQuery } from "./customerBookingsQuery";
import {
  CUSTOMER_BOOKING_FIELD,
  CUSTOMER_LAST_VISIT_STATUS,
} from "../constants";
import type { CustomerMetrics } from "../models";

const withStatus = (bookingsQuery: Query, status: BookingStatus): Query =>
  query(
    bookingsQuery,
    where(CUSTOMER_BOOKING_FIELD.STATUS, FIRESTORE_OPERATOR.EQUAL, status),
  );

const countBookings = async (bookingsQuery: Query): Promise<number> =>
  (await getCountFromServer(bookingsQuery)).data().count;

/**
 * The customer's key numbers over every booking in the business (AS-4,
 * AC-KAN-90-02): counted on the server, never by downloading the bookings
 * (spec KAN-90 D2).
 */
export const fetchCustomerMetrics = async (
  businessId: string,
  customerId: string,
): Promise<CustomerMetrics> => {
  const bookingsQuery = customerBookingsQuery(businessId, customerId);

  const [totalCount, cancelledCount, noShowCount, lastVisitSnapshot] =
    await Promise.all([
      countBookings(bookingsQuery),
      countBookings(withStatus(bookingsQuery, BOOKING_STATUS.CANCELLED)),
      countBookings(withStatus(bookingsQuery, BOOKING_STATUS.NO_SHOW)),
      getDocs(
        query(
          withStatus(bookingsQuery, CUSTOMER_LAST_VISIT_STATUS),
          orderBy(CUSTOMER_BOOKING_FIELD.STARTS_AT, FIRESTORE_ORDER.DESCENDING),
          limit(1),
        ),
      ),
    ]);

  const lastVisitDocument = lastVisitSnapshot.docs.at(0);

  return {
    cancelledCount,
    lastVisitAt: lastVisitDocument
      ? mapCustomerBookingItem(lastVisitDocument).startsAt
      : null,
    noShowCount,
    totalCount,
  };
};
