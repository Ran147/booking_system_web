import {
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
} from "firebase/firestore";
import { FIRESTORE_ORDER } from "@/constants";
import type { CursorPage } from "@/types";
import { mapCustomerNoteItem } from "./CustomerNoteDocument.schema";
import { customerNotesCollection } from "./customerNotesCollection";
import { CUSTOMER_NOTE_FIELD } from "../constants";
import type { CustomerNoteItem, CustomerNotesQueryParams } from "../models";

/**
 * One page of the customer's notes, newest first (AC-KAN-92-01, spec D4).
 * The total is a count query: one read per 1000 notes, not one per note.
 */
export const fetchCustomerNotesPage = async ({
  businessId,
  customerId,
  pageCursor,
  pageSize,
}: CustomerNotesQueryParams): Promise<CursorPage<CustomerNoteItem>> => {
  const notesCollection = customerNotesCollection(businessId, customerId);
  const orderedQuery = query(
    notesCollection,
    orderBy(CUSTOMER_NOTE_FIELD.CREATED_AT, FIRESTORE_ORDER.DESCENDING),
  );
  const pageQuery = pageCursor
    ? query(orderedQuery, startAfter(pageCursor), limit(pageSize))
    : query(orderedQuery, limit(pageSize));

  const [pageSnapshot, countSnapshot] = await Promise.all([
    getDocs(pageQuery),
    getCountFromServer(notesCollection),
  ]);
  const hasMorePages = pageSnapshot.docs.length === pageSize;

  return {
    items: pageSnapshot.docs.map(mapCustomerNoteItem),
    nextCursor: hasMorePages ? (pageSnapshot.docs.at(-1) ?? null) : null,
    totalCount: countSnapshot.data().count,
  };
};
