import type { QueryKey } from "@tanstack/react-query";
import { FIRESTORE_COLLECTION } from "@/constants";
import type {
  CustomerBookingsQueryParams,
  CustomerListQueryParams,
  CustomerNotesQueryParams,
} from "../models";

const CUSTOMER_QUERY_SCOPE = Object.freeze({
  BOOKINGS: "bookings",
  METRICS: "metrics",
  NOTES: "notes",
} as const);

export const customerQueryKeys = {
  all: (businessId: string): QueryKey =>
    [
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.CUSTOMERS,
    ] as const,
  bookings: ({
    businessId,
    customerId,
    pageCursor,
    pageSize,
  }: CustomerBookingsQueryParams): QueryKey =>
    [
      ...customerQueryKeys.detail(businessId, customerId),
      CUSTOMER_QUERY_SCOPE.BOOKINGS,
      pageCursor?.id ?? null,
      pageSize,
    ] as const,
  detail: (businessId: string, customerId: string): QueryKey =>
    [...customerQueryKeys.all(businessId), customerId] as const,
  list: ({
    businessId,
    filters,
    pageCursor,
    pageSize,
  }: CustomerListQueryParams): QueryKey =>
    [
      ...customerQueryKeys.all(businessId),
      filters,
      pageCursor?.id ?? null,
      pageSize,
    ] as const,
  metrics: (businessId: string, customerId: string): QueryKey =>
    [
      ...customerQueryKeys.detail(businessId, customerId),
      CUSTOMER_QUERY_SCOPE.METRICS,
    ] as const,
  // Every page of the customer's notes, to invalidate after saving one.
  notes: (businessId: string, customerId: string): QueryKey =>
    [
      ...customerQueryKeys.detail(businessId, customerId),
      CUSTOMER_QUERY_SCOPE.NOTES,
    ] as const,
  notesPage: ({
    businessId,
    customerId,
    pageCursor,
    pageSize,
  }: CustomerNotesQueryParams): QueryKey =>
    [
      ...customerQueryKeys.notes(businessId, customerId),
      pageCursor?.id ?? null,
      pageSize,
    ] as const,
};
