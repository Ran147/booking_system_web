import type { QueryKey } from "@tanstack/react-query";
import { FIRESTORE_COLLECTION } from "@/constants";
import type { CustomerListQueryParams } from "../models";

export const customerQueryKeys = {
  all: (businessId: string): QueryKey =>
    [
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.CUSTOMERS,
    ] as const,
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
};
