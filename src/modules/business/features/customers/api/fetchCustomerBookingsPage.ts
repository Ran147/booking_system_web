import { getDocs, limit, orderBy, query, startAfter } from "firebase/firestore";
import { FIRESTORE_ORDER } from "@/constants";
import type { CursorPage } from "@/types";
import { mapCustomerBookingItem } from "./CustomerBookingDocument.schema";
import { customerBookingsQuery } from "./customerBookingsQuery";
import { CUSTOMER_BOOKING_FIELD } from "../constants";
import type {
  CustomerBookingItem,
  CustomerBookingsQueryParams,
} from "../models";

/**
 * One page of the customer's bookings, newest first, paginated on the server
 * (AC-KAN-90-06). The total comes from the metrics, which count every booking.
 */
export const fetchCustomerBookingsPage = async ({
  businessId,
  customerId,
  pageCursor,
  pageSize,
}: CustomerBookingsQueryParams): Promise<
  Omit<CursorPage<CustomerBookingItem>, "totalCount">
> => {
  const orderedQuery = query(
    customerBookingsQuery(businessId, customerId),
    orderBy(CUSTOMER_BOOKING_FIELD.STARTS_AT, FIRESTORE_ORDER.DESCENDING),
  );
  const pageQuery = pageCursor
    ? query(orderedQuery, startAfter(pageCursor), limit(pageSize))
    : query(orderedQuery, limit(pageSize));

  const pageSnapshot = await getDocs(pageQuery);
  const hasMorePages = pageSnapshot.docs.length === pageSize;

  return {
    items: pageSnapshot.docs.map(mapCustomerBookingItem),
    nextCursor: hasMorePages ? (pageSnapshot.docs.at(-1) ?? null) : null,
  };
};
