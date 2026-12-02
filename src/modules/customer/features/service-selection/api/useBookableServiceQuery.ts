import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import type { Nullable } from "@/types";
import { fetchBookableService } from "./fetchBookableService";
import type { BookableService } from "../models/serviceSelection.model";
/** Resolve a preselected service outside the current page; continuation still revalidates. */
export const useBookableServiceQuery = (
  businessId: string,
  userId: string,
  serviceId: string,
  enabled: boolean,
): UseQueryResult<Nullable<BookableService>, Error> =>
  useQuery({
    enabled: enabled && Boolean(businessId && userId && serviceId),
    queryFn: () => fetchBookableService(businessId, serviceId),
    queryKey: ["booking", "selected-service", businessId, userId, serviceId],
  });
