import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { CursorPage } from "@/types";
import { customerQueryKeys } from "./customerQueryKeys";
import { fetchCustomerBookingsPage } from "./fetchCustomerBookingsPage";
import type {
  CustomerBookingItem,
  CustomerBookingsQueryParams,
} from "../models";

export const useCustomerBookingsQuery = (
  queryParams: CustomerBookingsQueryParams,
  isEnabled: boolean,
): UseQueryResult<Omit<CursorPage<CustomerBookingItem>, "totalCount">> =>
  useQuery({
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    queryFn: () => fetchCustomerBookingsPage(queryParams),
    queryKey: customerQueryKeys.bookings(queryParams),
  });
