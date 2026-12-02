import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from "firebase/firestore";
import { FIRESTORE_COLLECTION, FIRESTORE_OPERATOR } from "@/constants";
import { SERVICE_STATUS } from "@/domain";
import { firestore } from "@/services";
import type { CursorPage, Nullable, PageCursor } from "@/types";
import { mapPublicService } from "./PublicServiceDocument.schema";
import type { PublicService } from "../models";

interface FetchPublicServicePageParameters {
  readonly businessId: string;
  readonly pageCursor: Nullable<PageCursor>;
  readonly pageSize: number;
}

export const fetchPublicServicePage = async ({
  businessId,
  pageCursor,
  pageSize,
}: FetchPublicServicePageParameters): Promise<CursorPage<PublicService>> => {
  const servicesReference = collection(
    firestore,
    FIRESTORE_COLLECTION.BUSINESSES,
    businessId,
    FIRESTORE_COLLECTION.SERVICES,
  );
  const activeServicesQuery = query(
    servicesReference,
    where("status", FIRESTORE_OPERATOR.EQUAL, SERVICE_STATUS.ACTIVE),
    orderBy("name"),
  );
  const servicePageQuery = pageCursor
    ? query(activeServicesQuery, startAfter(pageCursor), limit(pageSize + 1))
    : query(activeServicesQuery, limit(pageSize + 1));
  const [servicePage, serviceCount] = await Promise.all([
    getDocs(servicePageQuery),
    getCountFromServer(activeServicesQuery),
  ]);
  const visibleDocuments = servicePage.docs.slice(0, pageSize);
  const hasNextPage = servicePage.docs.length > pageSize;

  return {
    items: visibleDocuments.flatMap((document) => {
      const service = mapPublicService(document);
      return service ? [service] : [];
    }),
    nextCursor: hasNextPage ? (visibleDocuments.at(-1) ?? null) : null,
    totalCount: serviceCount.data().count,
  };
};
