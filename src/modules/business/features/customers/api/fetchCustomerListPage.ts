import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  type QueryConstraint,
} from "firebase/firestore";
import {
  FIRESTORE_COLLECTION,
  FIRESTORE_OPERATOR,
  FIRESTORE_ORDER,
  FIRESTORE_QUERY,
} from "@/constants";
import { firestore } from "@/services/firebase";
import type { CursorPage } from "@/types";
import { mapCustomerListItem } from "./CustomerDocument.schema";
import { CUSTOMER_FIELD, CUSTOMER_SEARCH_FIELD } from "../constants";
import type {
  CustomerListItem,
  CustomerListQueryParams,
  CustomerSearch,
} from "../models";
import { resolveCustomerSearch } from "../utils";

// One query per search kind (spec KAN-89 §3.2). Email is an exact match and
// a phone matches one of the stored phone endings; neither orders the page.
const buildSearchConstraints = (search: CustomerSearch): QueryConstraint[] => {
  switch (search.field) {
    case CUSTOMER_SEARCH_FIELD.EMAIL:
      return [
        where(CUSTOMER_FIELD.EMAIL, FIRESTORE_OPERATOR.EQUAL, search.value),
      ];
    case CUSTOMER_SEARCH_FIELD.PHONE:
      return [
        where(
          CUSTOMER_FIELD.SEARCH_PHONES,
          FIRESTORE_OPERATOR.ARRAY_CONTAINS,
          search.value,
        ),
      ];
    case CUSTOMER_SEARCH_FIELD.NAME:
      return [
        where(
          CUSTOMER_FIELD.SEARCH_NAME,
          FIRESTORE_OPERATOR.GREATER_OR_EQUAL,
          search.value,
        ),
        where(
          CUSTOMER_FIELD.SEARCH_NAME,
          FIRESTORE_OPERATOR.LESS_OR_EQUAL,
          search.value + FIRESTORE_QUERY.PREFIX_UPPER_BOUND,
        ),
        orderBy(CUSTOMER_FIELD.SEARCH_NAME),
      ];
    default:
      // Newest first: records without searchName still show up (D3).
      return [orderBy(CUSTOMER_FIELD.CREATED_AT, FIRESTORE_ORDER.DESCENDING)];
  }
};

/**
 * One page of the business's customers, filtered on the server, with the
 * total of the same filtered query (`api-query-standards` §5). Never reads
 * the whole collection (D4).
 */
export const fetchCustomerListPage = async ({
  businessId,
  filters,
  pageCursor,
  pageSize,
}: CustomerListQueryParams): Promise<CursorPage<CustomerListItem>> => {
  const statusConstraints: QueryConstraint[] = filters.status
    ? [where(CUSTOMER_FIELD.STATUS, FIRESTORE_OPERATOR.EQUAL, filters.status)]
    : [];

  const filteredQuery = query(
    collection(
      firestore,
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.CUSTOMERS,
    ),
    ...statusConstraints,
    ...buildSearchConstraints(resolveCustomerSearch(filters.searchTerm)),
  );

  const pageQuery = pageCursor
    ? query(filteredQuery, startAfter(pageCursor), limit(pageSize))
    : query(filteredQuery, limit(pageSize));

  const [pageSnapshot, countSnapshot] = await Promise.all([
    getDocs(pageQuery),
    getCountFromServer(filteredQuery),
  ]);

  const hasMorePages = pageSnapshot.docs.length === pageSize;

  return {
    items: pageSnapshot.docs.map(mapCustomerListItem),
    nextCursor: hasMorePages ? (pageSnapshot.docs.at(-1) ?? null) : null,
    totalCount: countSnapshot.data().count,
  };
};
