import type { Nullable, PageCursor } from "@/shared/types";

export interface UseCursorPaginationReturn {
  /** Optional history enables scoped flow restoration without changing existing callers. */
  readonly cursorStack?: readonly PageCursor[];
  currentCursor: Nullable<PageCursor>;
  goToNextPage: (nextCursor: PageCursor) => void;
  goToPreviousPage: () => void;
  hasPreviousPage: boolean;
  pageNumber: number;
}
