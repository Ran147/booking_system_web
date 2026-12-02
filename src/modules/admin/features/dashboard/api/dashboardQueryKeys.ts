import type { QueryKey } from "@tanstack/react-query";
import { FIRESTORE_COLLECTION } from "@/constants";
import type { GetSubscriptionAlertsPayload } from "../models";

const DASHBOARD_QUERY_SCOPE = Object.freeze({
  ALERTS: "subscription-alerts",
  METRICS: "platform-metrics",
} as const);

export const dashboardQueryKeys = Object.freeze({
  all: (): QueryKey =>
    [FIRESTORE_COLLECTION.BUSINESSES, DASHBOARD_QUERY_SCOPE.METRICS] as const,
  platformMetrics: (): QueryKey => [...dashboardQueryKeys.all()] as const,
  subscriptionAlerts: (params: GetSubscriptionAlertsPayload): QueryKey =>
    [
      FIRESTORE_COLLECTION.BUSINESSES,
      DASHBOARD_QUERY_SCOPE.ALERTS,
      params.urgencyFilter,
      params.offset,
      params.pageSize,
      params.windowDays,
    ] as const,
});
