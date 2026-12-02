import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import { DASHBOARD_QUERY } from "../constants/AdminDashboard.constants";
import type {
  GetSubscriptionAlertsPayload,
  SubscriptionAlertsPage,
} from "../models";
import { dashboardQueryKeys } from "./dashboardQueryKeys";
import { fetchSubscriptionAlerts } from "./fetchSubscriptionAlerts";

export const useSubscriptionAlertsQuery = (
  params: GetSubscriptionAlertsPayload,
): UseQueryResult<SubscriptionAlertsPage> =>
  useQuery({
    placeholderData: keepPreviousData,
    queryFn: () => fetchSubscriptionAlerts(params),
    queryKey: dashboardQueryKeys.subscriptionAlerts(params),
    staleTime: DASHBOARD_QUERY.STALE_TIME_MS,
  });
