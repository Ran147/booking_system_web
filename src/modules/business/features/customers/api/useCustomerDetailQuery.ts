import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { Nullable } from "@/types";
import { customerQueryKeys } from "./customerQueryKeys";
import { fetchCustomerDetail } from "./fetchCustomerDetail";
import type { CustomerDetail } from "../models";

export const useCustomerDetailQuery = (
  businessId: string,
  customerId: string,
): UseQueryResult<Nullable<CustomerDetail>> =>
  useQuery({
    queryFn: () => fetchCustomerDetail(businessId, customerId),
    queryKey: customerQueryKeys.detail(businessId, customerId),
  });
