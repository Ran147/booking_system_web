import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { Nullable, PageCursor } from "@/types";
import { fetchBookableCatalog } from "./fetchBookableCatalog";
import type { BookableCatalog } from "../models/serviceSelection.model";

export const useBookableCatalogQuery = (
  businessId: string,
  pageCursor: Nullable<PageCursor>,
  pageSize: number,
): UseQueryResult<BookableCatalog, Error> =>
  useQuery({
    enabled: Boolean(businessId),
    placeholderData: keepPreviousData,
    queryFn: () => fetchBookableCatalog({ businessId, pageCursor, pageSize }),
    queryKey: ["booking", "services", businessId, pageCursor, pageSize],
  });
