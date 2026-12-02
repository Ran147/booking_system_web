import type { Nullable, PageCursor } from "@/types";

export const publicServiceQueryKeys = {
  all: (businessId: string) =>
    ["customer", "business", businessId, "services"] as const,
  detail: (businessId: string, serviceId: string) =>
    ["customer", "business", businessId, "service-detail", serviceId] as const,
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
