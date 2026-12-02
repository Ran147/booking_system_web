import {
  collection,
  getDocs,
  getCountFromServer,
  limit,
  orderBy,
  query,
  startAfter,
  where,
} from "firebase/firestore";
import { FIRESTORE_COLLECTION, FIRESTORE_OPERATOR } from "@/constants";
import { SERVICE_STATUS } from "@/domain";
import { firestore } from "@/services";
import type { Nullable, PageCursor } from "@/types";
import { bookableServiceDocumentSchema } from "./BookableServiceDocument.schema";
import type { BookableCatalog } from "../models/serviceSelection.model";

interface FetchBookableCatalogParameters {
  readonly businessId: string;
  readonly pageCursor: Nullable<PageCursor>;
  readonly pageSize: number;
}
export const fetchBookableCatalog = async ({
  businessId,
  pageCursor,
  pageSize,
}: FetchBookableCatalogParameters): Promise<BookableCatalog> => {
  const activeQuery = query(
    collection(
      firestore,
      FIRESTORE_COLLECTION.BUSINESSES,
      businessId,
      FIRESTORE_COLLECTION.SERVICES,
    ),
    where("status", FIRESTORE_OPERATOR.EQUAL, SERVICE_STATUS.ACTIVE),
    orderBy("name"),
  );
  const pageQuery = pageCursor
    ? query(activeQuery, startAfter(pageCursor), limit(pageSize + 1))
    : query(activeQuery, limit(pageSize + 1));
  const [snapshot, count] = await Promise.all([
    getDocs(pageQuery),
    getCountFromServer(activeQuery),
  ]);
  const visible = snapshot.docs.slice(0, pageSize);
  return {
    items: visible.flatMap((document) => {
      const result = bookableServiceDocumentSchema.safeParse(document.data());
      return result.success ? [{ id: document.id, ...result.data }] : [];
    }),
    nextCursor:
      snapshot.docs.length > pageSize ? (visible.at(-1) ?? null) : null,
    totalCount: count.data().count,
  };
};
