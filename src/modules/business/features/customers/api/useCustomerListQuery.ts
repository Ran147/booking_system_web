import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { CursorPage } from "@/types";
import { customerQueryKeys } from "./customerQueryKeys";
import { fetchCustomerListPage } from "./fetchCustomerListPage";
import type { CustomerListItem, CustomerListQueryParams } from "../models";

export const useCustomerListQuery = (
  queryParams: CustomerListQueryParams,
): UseQueryResult<CursorPage<CustomerListItem>> =>
  useQuery({
    placeholderData: keepPreviousData,
    queryFn: () => fetchCustomerListPage(queryParams),
    queryKey: customerQueryKeys.list(queryParams),
  });
