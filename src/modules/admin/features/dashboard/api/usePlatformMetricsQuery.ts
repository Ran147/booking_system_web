import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { DASHBOARD_QUERY } from "../constants/AdminDashboard.constants";
import type { PlatformMetrics } from "../models";
import { dashboardQueryKeys } from "./dashboardQueryKeys";
import { fetchPlatformMetrics } from "./fetchPlatformMetrics";

export const usePlatformMetricsQuery = (): UseQueryResult<PlatformMetrics> =>
  useQuery({
    queryFn: fetchPlatformMetrics,
    queryKey: dashboardQueryKeys.platformMetrics(),
    staleTime: DASHBOARD_QUERY.STALE_TIME_MS,
  });
