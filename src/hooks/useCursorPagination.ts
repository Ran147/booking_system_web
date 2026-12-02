import { useState } from "react";
import type { PageCursor } from "@/shared/types";
import type { UseCursorPaginationReturn } from "./UseCursorPaginationReturn.interface";

export const useCursorPagination = (
  resetKeys: readonly unknown[],
  initialCursors: readonly PageCursor[] = [],
): UseCursorPaginationReturn => {
  const resetSignature = JSON.stringify(resetKeys);
  const [cursorStack, setCursorStack] = useState<PageCursor[]>(() => [
    ...initialCursors,
  ]);
  const [previousResetSignature, setPreviousResetSignature] =
    useState(resetSignature);

  if (previousResetSignature !== resetSignature) {
    setPreviousResetSignature(resetSignature);
    setCursorStack([]);
  }

  return {
    cursorStack,
    currentCursor: cursorStack.at(-1) ?? null,
    goToNextPage: (nextCursor: PageCursor): void => {
      setCursorStack((currentStack) => [...currentStack, nextCursor]);
    },
    goToPreviousPage: (): void => {
      setCursorStack((currentStack) => currentStack.slice(0, -1));
    },
    hasPreviousPage: cursorStack.length > 0,
    pageNumber: cursorStack.length + 1,
  };
};
