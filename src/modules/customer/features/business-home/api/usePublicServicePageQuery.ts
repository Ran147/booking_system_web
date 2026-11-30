import {
  keepPreviousData,
  useQuery,
  type UseQueryResult,
} from "@tanstack/react-query";
import type { CursorPage, Nullable, PageCursor } from "@/types";
import { fetchPublicServicePage } from "./fetchPublicServicePage";
import { publicServiceQueryKeys } from "./publicServiceQueryKeys";
import type { PublicService } from "../models";

export const usePublicServicePageQuery = (
  businessId: string,
  pageCursor: Nullable<PageCursor>,
  pageSize: number,
): UseQueryResult<CursorPage<PublicService>, Error> =>
  useQuery({
    enabled: Boolean(businessId),
    placeholderData: keepPreviousData,
    queryFn: () => fetchPublicServicePage({ businessId, pageCursor, pageSize }),
    queryKey: publicServiceQueryKeys.page(businessId, pageCursor, pageSize),
  });
