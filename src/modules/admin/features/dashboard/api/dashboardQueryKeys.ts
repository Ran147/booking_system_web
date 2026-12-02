import type { QueryKey } from "@tanstack/react-query";
import { FIRESTORE_COLLECTION } from "@/constants";

const DASHBOARD_QUERY_SCOPE = Object.freeze({
  METRICS: "platform-metrics",
} as const);

export const dashboardQueryKeys = Object.freeze({
  all: (): QueryKey =>
    [FIRESTORE_COLLECTION.BUSINESSES, DASHBOARD_QUERY_SCOPE.METRICS] as const,
  platformMetrics: (): QueryKey => [...dashboardQueryKeys.all()] as const,
});
