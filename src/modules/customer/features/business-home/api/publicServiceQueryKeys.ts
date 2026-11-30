import type { Nullable, PageCursor } from "@/types";

export const publicServiceQueryKeys = {
  page: (
    businessId: string,
    pageCursor: Nullable<PageCursor>,
    pageSize: number,
  ) =>
    [
      "customer",
      "business",
      businessId,
      "services",
      pageCursor,
      pageSize,
    ] as const,
};
