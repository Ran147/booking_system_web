import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { CursorPage } from "@/types";
import { customerQueryKeys } from "./customerQueryKeys";
import { fetchCustomerNotesPage } from "./fetchCustomerNotesPage";
import type { CustomerNoteItem, CustomerNotesQueryParams } from "../models";

export const useCustomerNotesQuery = (
  queryParams: CustomerNotesQueryParams,
): UseQueryResult<CursorPage<CustomerNoteItem>> =>
  useQuery({
    placeholderData: keepPreviousData,
    queryFn: () => fetchCustomerNotesPage(queryParams),
    queryKey: customerQueryKeys.notesPage(queryParams),
  });
