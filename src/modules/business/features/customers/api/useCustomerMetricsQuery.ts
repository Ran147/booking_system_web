import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { customerQueryKeys } from "./customerQueryKeys";
import { fetchCustomerMetrics } from "./fetchCustomerMetrics";
import type { CustomerMetrics } from "../models";

export const useCustomerMetricsQuery = (
  businessId: string,
  customerId: string,
  isEnabled: boolean,
): UseQueryResult<CustomerMetrics> =>
  useQuery({
    enabled: isEnabled,
    queryFn: () => fetchCustomerMetrics(businessId, customerId),
    queryKey: customerQueryKeys.metrics(businessId, customerId),
  });
