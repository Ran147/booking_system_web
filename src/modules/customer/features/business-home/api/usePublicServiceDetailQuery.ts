import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { Nullable } from "@/types";
import { fetchPublicServiceDetail } from "./fetchPublicServiceDetail";
import { publicServiceQueryKeys } from "./publicServiceQueryKeys";
import { PUBLIC_SERVICE_DETAIL } from "../constants";
import type { PublicServiceDetail } from "../models";

export const usePublicServiceDetailQuery = (
  businessId: string,
  serviceId: string,
): UseQueryResult<Nullable<PublicServiceDetail>, Error> =>
  useQuery({
    enabled: Boolean(businessId && serviceId),
    queryFn: () => fetchPublicServiceDetail(businessId, serviceId),
    queryKey: publicServiceQueryKeys.detail(businessId, serviceId),
    staleTime: PUBLIC_SERVICE_DETAIL.QUERY_STALE_TIME_MS,
  });
